import fs from "node:fs/promises";
import path from "node:path";
import { Worker, Job } from "bullmq";
import { Prisma } from "@prisma/client";
import { env } from "./env.js";
import { logger } from "./logger.js";
import { prisma } from "./prisma.js";
import { loadDataset, type JsonRecord } from "./utils/dataset-loader.js";
import { splitDataset, tagRegimes, type RegimeConfig } from "./utils/regime.js";
import { runStrategy, runStrategyExtended, type StrategyConfig, type EquityPoint } from "./strategies/index.js";
import { 
  applyFriction, 
  computeMetrics, 
  computeExtendedMetrics,
  type FrictionConfig,
  type ExtendedMetricsSummary,
} from "./utils/metrics.js";

const QUEUE_NAME = "backtests";

interface BacktestJobPayload {
  runId: string;
}

const worker = new Worker<BacktestJobPayload>(QUEUE_NAME, processBacktestJob, {
  connection: { url: env.REDIS_URL },
});

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "Job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "Job failed");
});

async function processBacktestJob(job: Job<BacktestJobPayload>) {
  const { runId } = job.data;
  logger.info({ jobId: job.id, runId }, "Processing backtest job");

  await prisma.run.update({
    where: { id: runId },
    data: { status: "RUNNING", error: null },
  });

  const run = await prisma.run.findUnique({
    where: { id: runId },
    include: { upload: true, strategy: true },
  });

  if (!run) {
    throw new Error(`Run ${runId} not found`);
  }

  try {
    const params = run.params as JsonRecord;

    // 1. Load dataset from storage (JSON, CSV, or XLSX)
    const dataset = await loadDataset(run.upload.storagePath, run.upload.fileType);
    logger.info({ runId, rows: dataset.rows.length, columns: dataset.columns.length }, "Dataset loaded");

    // 2. Split into train/test (IS/OOS)
    const splitParams = params.split as JsonRecord | undefined;
    const trainRatio = Number(splitParams?.trainRatio ?? 70);
    const split = splitDataset(dataset.rows, trainRatio);
    logger.info({ runId, train: split.train.length, test: split.test.length }, "Dataset split into IS/OOS");

    // 3. Tag regimes on both train and test data
    const regimeConfig = params.regime as RegimeConfig | undefined;
    const tagged = tagRegimes(split, regimeConfig);

    // 4. Run strategy simulation on BOTH IS and OOS data
    const strategyConfig = params.strategy as StrategyConfig | undefined;
    const extendedResult = runStrategyExtended(tagged, strategyConfig);
    logger.info({ 
      runId, 
      isTrades: extendedResult.isTrades.length,
      oosTrades: extendedResult.oosTrades.length,
    }, "Strategy simulated on IS and OOS");

    // 5. Compute extended metrics with survivability formula
    // S = w1(1-D) + w2*Rf + w3*C
    const frictionConfig = params.friction as FrictionConfig | undefined;
    const extendedMetrics = computeExtendedMetrics({
      isEquityCurve: extendedResult.isEquityCurve,
      isTrades: extendedResult.isTrades,
      oosEquityCurve: extendedResult.oosEquityCurve,
      oosTrades: extendedResult.oosTrades,
      regimeTaggedOOS: extendedResult.regimeTaggedOOS,
    }, frictionConfig);
    
    logger.info({ 
      runId, 
      degradation: extendedMetrics.degradation,
      regimeConsistency: extendedMetrics.regimeConsistency,
      compositeSurvivability: extendedMetrics.compositeSurvivability,
    }, "Extended metrics computed with survivability formula");

    // 6. Apply friction to OOS equity curve for final display
    const equityCurve = applyFriction(extendedResult.oosEquityCurve, frictionConfig);

    // 7. Persist report with extended metrics
    const reportPath = await persistReport(run.id, {
      runId: run.id,
      params,
      metrics: extendedMetrics,
      equityCurve,
      // Include both IS and OOS equity curves for visualization
      isEquityCurve: extendedResult.isEquityCurve,
      oosEquityCurve: equityCurve,
      trades: extendedResult.oosTrades,
      isTrades: extendedResult.isTrades,
      datasetInfo: {
        totalRows: dataset.rows.length,
        trainRows: split.train.length,
        testRows: split.test.length,
        columns: dataset.columns,
      },
      // Survivability analysis breakdown
      survivabilityAnalysis: {
        degradation: extendedMetrics.degradation,
        regimeConsistency: extendedMetrics.regimeConsistency,
        frictionAdjustedReturn: extendedMetrics.frictionAdjustedReturn,
        compositeSurvivability: extendedMetrics.compositeSurvivability,
        regimePerformance: extendedMetrics.regimePerformance,
        isReturn: extendedMetrics.isReturn,
        oosReturn: extendedMetrics.oosReturn,
      },
      timestamp: new Date().toISOString(),
    });

    // 8. Update run with results
    await prisma.run.update({
      where: { id: run.id },
      data: {
        status: "SUCCEEDED",
        metrics: extendedMetrics as unknown as Prisma.JsonObject,
        equityCurve: equityCurve as unknown as Prisma.JsonArray,
        reportPath,
      },
    });

    logger.info({ runId, reportPath }, "Backtest completed successfully with extended survivability metrics");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown worker error";
    logger.error({ runId: run.id, err: error }, "Backtest worker failed");

    await prisma.run.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        error: message,
      },
    });

    throw error;
  }
}

async function persistReport(runId: string, report: unknown): Promise<string> {
  const fileName = `${runId}.json`;
  const storageRoot = path.resolve(env.STORAGE_DIR, "reports");
  await fs.mkdir(storageRoot, { recursive: true });
  const filePath = path.join(storageRoot, fileName);
  await fs.writeFile(filePath, JSON.stringify(report, null, 2), "utf-8");
  return filePath;
}

// Export for testing
export { processBacktestJob };
