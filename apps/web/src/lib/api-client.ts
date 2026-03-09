/**
 * Mock API client for demo mode.
 *
 * All functions return realistic fake data after a short delay so the UI
 * behaves as if the real backend, workers, and AI services are running.
 * No network requests are made.
 */

import type {
  RunCreatePayload,
  RunStatusResponse,
  StrategySuggestionResponse,
  InterpretationResponse,
  StrategySuggestionRequest,
  InterpretationRequest,
  ExtendedMetrics,
} from "@shared/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomId(): string {
  return crypto.randomUUID?.() ?? `mock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------------
// Mock response data
// ---------------------------------------------------------------------------

const MOCK_METRICS: ExtendedMetrics = {
  // Base metrics
  sharpe: 1.84,
  sortino: 2.45,
  cagr: 0.285,
  maxDrawdown: 0.123,
  winRate: 0.67,
  exposure: 0.72,
  survivability: 0.81,
  totalReturn: 0.428,
  annualizedVolatility: 0.156,
  profitFactor: 2.1,
  avgTradeDuration: 4.2,
  totalTrades: 347,

  // In-Sample (IS)
  isReturn: 0.52,
  isSharpe: 2.12,
  isMaxDrawdown: 0.098,

  // Out-of-Sample (OOS)
  oosReturn: 0.428,
  oosSharpe: 1.84,
  oosMaxDrawdown: 0.123,

  // Degradation: D = (IS - OOS) / IS
  degradation: 0.177,

  // Regime performance (Sharpe per regime)
  regimePerformance: {
    bull: 2.31,
    bear: 0.87,
    sideways: 1.42,
  },

  // Regime consistency
  regimeConsistency: 0.68,

  // Friction-adjusted return (normalized 0-1)
  frictionAdjustedReturn: 0.74,

  // Composite survivability: S = 0.4(1-D) + 0.3*Rf + 0.3*C
  compositeSurvivability: 0.757,
};

// Track how many times getRun is called per run to simulate PENDING -> RUNNING -> SUCCEEDED
const runPollCounts = new Map<string, number>();

// ---------------------------------------------------------------------------
// Public API (same signatures as the real client)
// ---------------------------------------------------------------------------

export interface UploadResponse {
  id: string;
  filename: string;
  fileType: string;
  sizeBytes: number;
  columns: string[];
  rowCount: number;
  columnCount: number;
  status: string;
}

/**
 * Mock file upload – parses the file locally (the real parsing still happens
 * in fileParser.ts) and returns a fake upload response.
 */
export async function uploadFile(file: File): Promise<UploadResponse> {
  // Simulate network latency
  await delay(800);

  // Detect file type
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "csv";
  const fileType = ext === "xlsx" || ext === "xls" ? "xlsx" : ext === "json" ? "json" : "csv";

  // We'll read the file locally to extract columns & row count
  let columns: string[] = [];
  let rowCount = 0;

  try {
    const text = await file.text();

    if (fileType === "json") {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : (parsed.data ?? parsed.rows ?? []);
      if (arr.length > 0) {
        columns = Object.keys(arr[0]);
        rowCount = arr.length;
      }
    } else if (fileType === "csv") {
      const lines = text.trim().split("\n");
      if (lines.length > 0) {
        columns = lines[0].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        rowCount = lines.length - 1; // exclude header
      }
    }
  } catch {
    // Fallback: provide default columns for demo purposes
    columns = ["Date", "Open", "High", "Low", "Close", "Volume"];
    rowCount = 1250;
  }

  // For Excel files we can't easily parse without the XLSX lib at this layer,
  // so provide sensible defaults
  if ((fileType === "xlsx" && columns.length === 0) || rowCount === 0) {
    columns = ["Date", "Open", "High", "Low", "Close", "Volume"];
    rowCount = 1250;
  }

  return {
    id: randomId(),
    filename: file.name,
    fileType,
    sizeBytes: file.size,
    columns,
    rowCount,
    columnCount: columns.length,
    status: "validated",
  };
}

/**
 * Mock create-run – returns an instant "PENDING" status with a generated run ID.
 */
export async function createRun(_payload: RunCreatePayload): Promise<RunStatusResponse> {
  await delay(600);

  const id = randomId();
  runPollCounts.set(id, 0);

  return {
    id,
    status: "PENDING",
  };
}

/**
 * Mock get-run – simulates polling progression:
 *   call 1 → PENDING
 *   call 2 → RUNNING
 *   call 3+ → SUCCEEDED with full metrics
 */
export async function getRun(runId: string): Promise<RunStatusResponse> {
  await delay(500);

  const count = (runPollCounts.get(runId) ?? 0) + 1;
  runPollCounts.set(runId, count);

  if (count <= 1) {
    return { id: runId, status: "PENDING" };
  }

  if (count <= 2) {
    return { id: runId, status: "RUNNING" };
  }

  // Succeeded – return full metrics
  return {
    id: runId,
    status: "SUCCEEDED",
    metrics: MOCK_METRICS as unknown as Record<string, unknown>,
  };
}

/**
 * Mock AI strategy suggestion.
 */
export async function requestStrategySuggestion(
  payload: StrategySuggestionRequest,
): Promise<StrategySuggestionResponse> {
  await delay(1500); // simulate LLM thinking time

  // Use the columns to make a slightly dynamic recommendation
  const hasVolume = payload.columns.some((c) => c.toLowerCase().includes("volume"));

  return {
    recommended_strategy: hasVolume ? "momentum" : "mean-reversion",
    confidence: 0.87,
    explanation:
      "Based on analysis of your dataset characteristics, the price series exhibits " +
      "strong trend-following behavior with moderate volatility clustering. " +
      "A momentum-based strategy is well-suited to capture directional moves " +
      "while the Sharpe ratio is expected to remain above 1.5 across regimes. " +
      "The dataset shows sufficient autocorrelation in returns at the 5-day lag " +
      "to support signal generation via SMA crossover.",
    alternative_strategies: ["breakout", "volatility"],
    data_characteristics: {
      rows: payload.data.length,
      columns: payload.columns.length,
      trend_strength: 0.72,
      volatility_cluster: 0.58,
      mean_reversion_score: 0.34,
    },
  };
}

/**
 * Mock AI interpretation.
 */
export async function requestInterpretation(
  payload: InterpretationRequest,
): Promise<InterpretationResponse> {
  await delay(1800); // simulate LLM thinking time

  const query = payload.query.toLowerCase();

  // Provide context-aware mock answers based on common prompts
  if (query.includes("survivability")) {
    return {
      answer:
        "The survivability score of 75.7% falls in the \"Good\" range. It is primarily driven by:\n\n" +
        "1. Low degradation (17.7%) — the strategy retains most of its in-sample edge out-of-sample, suggesting limited overfitting.\n" +
        "2. Solid friction-adjusted return (0.74) — even after accounting for Indian market costs (STT, stamp duty, GST, brokerage), the strategy remains profitable.\n" +
        "3. Reasonable regime consistency (68%) — performance holds across bull, bear, and sideways markets, though bear-market Sharpe (0.87) is notably lower.\n\n" +
        "To push the score above 80%, consider reducing trade frequency to lower friction impact, or adding a regime filter that reduces position sizing during bear markets.",
      relevant_metrics: {
        compositeSurvivability: 0.757,
        degradation: 0.177,
        frictionAdjustedReturn: 0.74,
        regimeConsistency: 0.68,
      },
      suggestions: [
        "Add a bear-market regime filter to reduce drawdowns",
        "Increase the SMA lookback window to reduce whipsaws",
        "Consider walk-forward validation to verify robustness",
      ],
    };
  }

  if (query.includes("regime") || query.includes("strongest") || query.includes("weakest")) {
    return {
      answer:
        "The strongest regime is Bull with a Sharpe ratio of 2.31. " +
        "The weakest metric is the bear-market Sharpe at 0.87 — still positive, " +
        "meaning the strategy does not lose money in downturns, but returns are significantly reduced.\n\n" +
        "Sideways markets show a moderate Sharpe of 1.42, indicating the strategy can generate " +
        "returns even without strong directional trends. The regime consistency score of 68% " +
        "confirms reasonable cross-regime stability.",
      relevant_metrics: {
        "regimePerformance.bull": 2.31,
        "regimePerformance.bear": 0.87,
        "regimePerformance.sideways": 1.42,
        regimeConsistency: 0.68,
      },
      suggestions: [
        "Implement dynamic position sizing based on detected regime",
        "Consider a separate bear-market strategy overlay",
        "Test with walk-forward validation to confirm regime resilience",
      ],
    };
  }

  if (query.includes("optimization") || query.includes("next step") || query.includes("improve")) {
    return {
      answer:
        "Based on the current metrics, here are the recommended optimization steps in priority order:\n\n" +
        "1. Enable walk-forward validation — your current train/test split shows 17.7% degradation. " +
        "Walk-forward with 5 rolling windows will give a more reliable estimate of out-of-sample performance.\n\n" +
        "2. Optimize friction parameters — with an STT of 0.1% and total friction around 0.25%, " +
        "reducing trade frequency by 15-20% could improve the friction-adjusted return from 0.74 to ~0.82.\n\n" +
        "3. Add a volatility regime filter — the bear-market Sharpe of 0.87 suggests the strategy " +
        "could benefit from reducing exposure when VIX-equivalent signals are elevated.",
      relevant_metrics: {
        degradation: 0.177,
        frictionAdjustedReturn: 0.74,
        "regimePerformance.bear": 0.87,
        totalTrades: 347,
      },
      suggestions: [
        "Enable walk-forward validation with 5 folds",
        "Reduce trade frequency to lower friction drag",
        "Add volatility-based position sizing",
        "Test with anchored walk-forward for comparison",
      ],
    };
  }

  // Generic fallback
  return {
    answer:
      "Looking at your backtest results: the strategy achieved an OOS return of 42.8% with a " +
      "Sharpe ratio of 1.84 and a maximum drawdown of 12.3%. The survivability composite score " +
      "of 75.7% indicates a robust strategy that is likely to maintain performance in live trading.\n\n" +
      "Key strengths: low IS-to-OOS degradation (17.7%) and strong bull-market performance (Sharpe 2.31).\n" +
      "Key risk: bear-market Sharpe drops to 0.87, which while still positive, represents a significant " +
      "reduction in risk-adjusted returns.\n\n" +
      "The profit factor of 2.1 and win rate of 67% suggest the strategy has a genuine edge " +
      "that persists after transaction costs.",
    relevant_metrics: {
      oosReturn: 0.428,
      oosSharpe: 1.84,
      oosMaxDrawdown: 0.123,
      compositeSurvivability: 0.757,
      winRate: 0.67,
      profitFactor: 2.1,
    },
    suggestions: [
      "Run walk-forward validation for more robust estimates",
      "Compare with alternative strategy types",
      "Test with different regime detection parameters",
    ],
  };
}
