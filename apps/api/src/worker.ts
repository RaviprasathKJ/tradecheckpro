import fs from "node:fs/promises";
import path from "node:path";
import { Worker, Job } from "bullmq";
import { Prisma } from "@prisma/client";
import { env } from "./env.js";
import { logger } from "./logger.js";
import { prisma } from "./prisma.js";
import { loadDataset, type JsonRecord } from "./utils/dataset-loader.js";
import { 
  splitDataset, 
  tagRegimes, 
  generateWalkForwardSplits,
  type RegimeConfig,
  type WalkForwardConfig,
  type WalkForwardFold,
  type SplitData,
} from "./utils/regime.js";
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

    // 2. Check if walk-forward validation is enabled
    const splitParams = params.split as JsonRecord | undefined;
    const trainRatio = Number(splitParams?.trainRatio ?? 70);
    const walkForwardEnabled = Boolean(splitParams?.walkForwardEnabled);
    const walkForwardFolds = Number(splitParams?.walkForwardFolds ?? 5);
    const anchoredWalkForward = Boolean(splitParams?.anchoredWalkForward);

    const strategyConfig = params.strategy as StrategyConfig | undefined;
    const regimeConfig = params.regime as RegimeConfig | undefined;
    const frictionConfig = params.friction as FrictionConfig | undefined;

    let extendedMetrics: ExtendedMetricsSummary;
    let equityCurve: EquityPoint[];
    let isEquityCurve: EquityPoint[];
    let oosEquityCurve: EquityPoint[];
    let trades: unknown[];
    let isTrades: unknown[];
    let datasetInfo: unknown;
    let walkForwardResults: WalkForwardFoldResult[] | undefined;

    if (walkForwardEnabled) {
      // Walk-forward validation mode
      logger.info({ 
        runId, 
        folds: walkForwardFolds, 
        anchored: anchoredWalkForward 
      }, "Running walk-forward validation");

      const walkForwardConfig: WalkForwardConfig = {
        enabled: true,
        folds: walkForwardFolds,
        anchored: anchoredWalkForward,
      };

      const wfResult = await runWalkForwardValidation(
        dataset.rows,
        trainRatio,
        walkForwardConfig,
        strategyConfig,
        regimeConfig,
        frictionConfig
      );

      extendedMetrics = wfResult.aggregatedMetrics;
      equityCurve = wfResult.combinedEquityCurve;
      isEquityCurve = wfResult.combinedISEquityCurve;
      oosEquityCurve = wfResult.combinedEquityCurve;
      trades = wfResult.allOOSTrades;
      isTrades = wfResult.allISTrades;
      walkForwardResults = wfResult.foldResults;

      datasetInfo = {
        totalRows: dataset.rows.length,
        trainRows: wfResult.foldResults.reduce((sum, f) => sum + f.trainRows, 0) / wfResult.foldResults.length,
        testRows: wfResult.foldResults.reduce((sum, f) => sum + f.testRows, 0),
        columns: dataset.columns,
        walkForward: {
          enabled: true,
          folds: walkForwardFolds,
          anchored: anchoredWalkForward,
          foldSummary: wfResult.foldResults.map(f => ({
            fold: f.foldIndex,
            trainRows: f.trainRows,
            testRows: f.testRows,
            degradation: f.metrics.degradation,
            survivability: f.metrics.compositeSurvivability,
          })),
        },
      };

      logger.info({ 
        runId, 
        folds: walkForwardResults.length,
        avgDegradation: extendedMetrics.degradation,
        avgSurvivability: extendedMetrics.compositeSurvivability,
      }, "Walk-forward validation completed");

    } else {
      // Standard single split mode
      const split = splitDataset(dataset.rows, trainRatio);
      logger.info({ runId, train: split.train.length, test: split.test.length }, "Dataset split into IS/OOS");

      // 3. Tag regimes on both train and test data
      const tagged = tagRegimes(split, regimeConfig);

      // 4. Run strategy simulation on BOTH IS and OOS data
      const extendedResult = runStrategyExtended(tagged, strategyConfig);
      logger.info({ 
        runId, 
        isTrades: extendedResult.isTrades.length,
        oosTrades: extendedResult.oosTrades.length,
      }, "Strategy simulated on IS and OOS");

      // 5. Compute extended metrics with survivability formula
      extendedMetrics = computeExtendedMetrics({
        isEquityCurve: extendedResult.isEquityCurve,
        isTrades: extendedResult.isTrades,
        oosEquityCurve: extendedResult.oosEquityCurve,
        oosTrades: extendedResult.oosTrades,
        regimeTaggedOOS: extendedResult.regimeTaggedOOS,
      }, frictionConfig);

      // 6. Apply friction to OOS equity curve for final display
      equityCurve = applyFriction(extendedResult.oosEquityCurve, frictionConfig);
      isEquityCurve = extendedResult.isEquityCurve;
      oosEquityCurve = equityCurve;
      trades = extendedResult.oosTrades;
      isTrades = extendedResult.isTrades;

      datasetInfo = {
        totalRows: dataset.rows.length,
        trainRows: split.train.length,
        testRows: split.test.length,
        columns: dataset.columns,
      };

      logger.info({ 
        runId, 
        degradation: extendedMetrics.degradation,
        regimeConsistency: extendedMetrics.regimeConsistency,
        compositeSurvivability: extendedMetrics.compositeSurvivability,
      }, "Extended metrics computed with survivability formula");
    }

    // 7. Persist report with extended metrics
    const reportPath = await persistReport(run.id, {
      runId: run.id,
      params,
      metrics: extendedMetrics,
      equityCurve,
      isEquityCurve,
      oosEquityCurve,
      trades,
      isTrades,
      datasetInfo,
      walkForwardResults,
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

/**
 * Result from a single walk-forward fold.
 */
interface WalkForwardFoldResult {
  foldIndex: number;
  trainRows: number;
  testRows: number;
  metrics: ExtendedMetricsSummary;
  isEquityCurve: EquityPoint[];
  oosEquityCurve: EquityPoint[];
  isTrades: unknown[];
  oosTrades: unknown[];
}

/**
 * Aggregated result from walk-forward validation.
 */
interface WalkForwardAggregatedResult {
  foldResults: WalkForwardFoldResult[];
  aggregatedMetrics: ExtendedMetricsSummary;
  combinedEquityCurve: EquityPoint[];
  combinedISEquityCurve: EquityPoint[];
  allOOSTrades: unknown[];
  allISTrades: unknown[];
}

/**
 * Run walk-forward validation per research paper Section IV.C.
 * Executes strategy across multiple rolling/anchored folds and aggregates results.
 */
async function runWalkForwardValidation(
  rows: JsonRecord[],
  trainRatio: number,
  config: WalkForwardConfig,
  strategyConfig: StrategyConfig | undefined,
  regimeConfig: RegimeConfig | undefined,
  frictionConfig: FrictionConfig | undefined
): Promise<WalkForwardAggregatedResult> {
  
  // Generate walk-forward splits
  const folds = generateWalkForwardSplits(rows, trainRatio, config);
  
  if (folds.length === 0) {
    throw new Error("Walk-forward validation failed: no valid folds generated");
  }

  const foldResults: WalkForwardFoldResult[] = [];

  // Process each fold
  for (const fold of folds) {
    // Tag regimes for this fold
    const tagged = tagRegimes({ train: fold.train, test: fold.test }, regimeConfig);
    
    // Run strategy on this fold
    const extendedResult = runStrategyExtended(tagged, strategyConfig);
    
    // Compute metrics for this fold
    const metrics = computeExtendedMetrics({
      isEquityCurve: extendedResult.isEquityCurve,
      isTrades: extendedResult.isTrades,
      oosEquityCurve: extendedResult.oosEquityCurve,
      oosTrades: extendedResult.oosTrades,
      regimeTaggedOOS: extendedResult.regimeTaggedOOS,
    }, frictionConfig);
    
    // Apply friction to OOS curve
    const frictionAdjustedOOS = applyFriction(extendedResult.oosEquityCurve, frictionConfig);

    foldResults.push({
      foldIndex: fold.foldIndex,
      trainRows: fold.train.length,
      testRows: fold.test.length,
      metrics,
      isEquityCurve: extendedResult.isEquityCurve,
      oosEquityCurve: frictionAdjustedOOS,
      isTrades: extendedResult.isTrades,
      oosTrades: extendedResult.oosTrades,
    });
  }

  // Aggregate metrics across folds (average)
  const aggregatedMetrics = aggregateFoldMetrics(foldResults);

  // Combine equity curves (concatenate OOS curves for visualization)
  const combinedEquityCurve = combineEquityCurves(foldResults.map(f => f.oosEquityCurve));
  const combinedISEquityCurve = combineEquityCurves(foldResults.map(f => f.isEquityCurve));

  // Collect all trades
  const allOOSTrades = foldResults.flatMap(f => f.oosTrades);
  const allISTrades = foldResults.flatMap(f => f.isTrades);

  return {
    foldResults,
    aggregatedMetrics,
    combinedEquityCurve,
    combinedISEquityCurve,
    allOOSTrades,
    allISTrades,
  };
}

/**
 * Aggregate metrics across walk-forward folds.
 * Uses averaging for most metrics, with special handling for some.
 */
function aggregateFoldMetrics(foldResults: WalkForwardFoldResult[]): ExtendedMetricsSummary {
  const n = foldResults.length;
  
  const avg = (fn: (m: ExtendedMetricsSummary) => number) => 
    foldResults.reduce((sum, f) => sum + fn(f.metrics), 0) / n;

  const avgRegime = (regime: 'bull' | 'bear' | 'sideways') =>
    foldResults.reduce((sum, f) => sum + f.metrics.regimePerformance[regime], 0) / n;

  return {
    // Base metrics (averaged)
    sharpe: avg(m => m.sharpe),
    sortino: avg(m => m.sortino),
    cagr: avg(m => m.cagr),
    maxDrawdown: Math.max(...foldResults.map(f => f.metrics.maxDrawdown)), // Use worst case
    winRate: avg(m => m.winRate),
    exposure: avg(m => m.exposure),
    survivability: avg(m => m.survivability),
    totalReturn: avg(m => m.totalReturn),
    annualizedVolatility: avg(m => m.annualizedVolatility),
    profitFactor: avg(m => m.profitFactor),
    avgTradeDuration: avg(m => m.avgTradeDuration),
    totalTrades: foldResults.reduce((sum, f) => sum + f.metrics.totalTrades, 0),

    // IS metrics (averaged)
    isReturn: avg(m => m.isReturn),
    isSharpe: avg(m => m.isSharpe),
    isMaxDrawdown: Math.max(...foldResults.map(f => f.metrics.isMaxDrawdown)),

    // OOS metrics (averaged)
    oosReturn: avg(m => m.oosReturn),
    oosSharpe: avg(m => m.oosSharpe),
    oosMaxDrawdown: Math.max(...foldResults.map(f => f.metrics.oosMaxDrawdown)),

    // Degradation (averaged - key metric for walk-forward)
    degradation: avg(m => m.degradation),

    // Regime performance (averaged)
    regimePerformance: {
      bull: avgRegime('bull'),
      bear: avgRegime('bear'),
      sideways: avgRegime('sideways'),
    },

    // Regime consistency (averaged)
    regimeConsistency: avg(m => m.regimeConsistency),

    // Friction-adjusted return (averaged)
    frictionAdjustedReturn: avg(m => m.frictionAdjustedReturn),

    // Composite survivability (averaged)
    compositeSurvivability: avg(m => m.compositeSurvivability),
  };
}

/**
 * Combine multiple equity curves into one continuous curve.
 * Adjusts starting values so curves connect properly.
 */
function combineEquityCurves(curves: EquityPoint[][]): EquityPoint[] {
  if (curves.length === 0) return [];
  if (curves.length === 1) return curves[0];

  const combined: EquityPoint[] = [];
  let cumulativeReturn = 1;
  let timeOffset = 0;

  for (const curve of curves) {
    if (curve.length === 0) continue;

    // Get the return multiplier for this curve
    const startEquity = curve[0]?.equity ?? 1;
    const endEquity = curve[curve.length - 1]?.equity ?? 1;
    const curveReturn = endEquity / startEquity;

    // Add adjusted points
    for (const point of curve) {
      const adjustedEquity = cumulativeReturn * (point.equity / startEquity);
      combined.push({
        t: timeOffset + point.t,
        equity: adjustedEquity,
      });
    }

    // Update offset and cumulative return for next curve
    timeOffset = combined.length > 0 ? combined[combined.length - 1].t + 1 : 0;
    cumulativeReturn *= curveReturn;
  }

  return combined;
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
