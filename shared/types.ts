export interface StrategyInput {
  id?: string;
  name: string;
  type: string;  // 'momentum' | 'mean-reversion' | 'breakout' | 'volatility' | 'random-forest'
  config: Record<string, unknown>;
}

/**
 * Split configuration with optional walk-forward validation settings.
 * Per research paper Section IV.C - Walk-forward technique.
 */
export interface SplitInput {
  trainRatio: number;
  testRatio: number;
  
  // Walk-forward validation settings
  walkForwardEnabled?: boolean;
  walkForwardFolds?: number;      // Number of rolling windows (default: 5)
  anchoredWalkForward?: boolean;  // If true, training window grows; if false, rolling window
}

export interface RegimeInput {
  regime: string;
}

/**
 * Friction configuration per research paper Table I.
 * Indian market friction components:
 * - Brokerage (Fixed/Variable)
 * - STT (Securities Transaction Tax - Turnover Tax)
 * - Stamp Duty (Transaction Tax)
 * - GST (Goods & Services Tax on brokerage)
 * - Exchange Fees (NSE/BSE transaction charges)
 * - Slippage (Price spread during execution)
 */
export interface FrictionInput {
  // Generic frictions
  slippage: number;      // Percentage - price spread during execution
  commission: number;    // Percentage - brokerage fee
  
  // Indian market specific frictions (per research paper Table I)
  stt?: number;           // Securities Transaction Tax (0.1% for delivery, 0.025% for intraday)
  stampDuty?: number;     // Stamp Duty (varies by state, ~0.003% to 0.015%)
  gst?: number;           // GST on brokerage (18% of brokerage)
  exchangeFees?: number;  // NSE/BSE transaction charges (~0.00325%)
}

export interface RunCreatePayload {
  uploadId: string;
  strategy: StrategyInput;
  split: SplitInput;
  regime: RegimeInput;
  friction: FrictionInput;
}

/**
 * Regime-wise performance metrics (Sharpe ratios per market regime).
 * Per research paper Table IV.
 */
export interface RegimePerformance {
  bull: number;
  bear: number;
  sideways: number;
}

/**
 * Extended metrics including IS/OOS comparison and survivability analysis.
 * Implements the research paper's survivability formula: S = w1(1-D) + w2*Rf + w3*C
 */
export interface ExtendedMetrics {
  // Base metrics
  sharpe: number;
  sortino: number;
  cagr: number;
  maxDrawdown: number;
  winRate: number;
  exposure: number;
  survivability: number;
  totalReturn: number;
  annualizedVolatility: number;
  profitFactor: number;
  avgTradeDuration: number;
  totalTrades: number;
  
  // In-Sample (IS) metrics - training data performance
  isReturn: number;
  isSharpe: number;
  isMaxDrawdown: number;
  
  // Out-of-Sample (OOS) metrics - test data performance
  oosReturn: number;
  oosSharpe: number;
  oosMaxDrawdown: number;
  
  // Degradation metric: D = (RIS - ROOS) / RIS
  // Higher values indicate overfitting
  degradation: number;
  
  // Regime-wise Sharpe ratios
  regimePerformance: RegimePerformance;
  
  // Regime consistency metric (C): how stable performance is across regimes
  regimeConsistency: number;
  
  // Friction-adjusted return normalized to 0-1 scale
  frictionAdjustedReturn: number;
  
  // Composite survivability score per paper formula
  // S = w1(1-D) + w2*Rf + w3*C where w1=0.4, w2=0.3, w3=0.3
  compositeSurvivability: number;
}

export interface RunStatusResponse {
  id: string;
  status: string;
  error?: string;
  metrics?: ExtendedMetrics | Record<string, unknown>;
}

export interface StrategySuggestionRequest {
  data: Array<Record<string, number | string>>;
  columns: string[];
  description?: string;
}

export interface StrategySuggestionResponse {
  recommended_strategy: "momentum" | "mean-reversion" | "breakout" | "volatility";
  confidence: number;
  explanation: string;
  alternative_strategies: string[];
  data_characteristics: Record<string, unknown>;
}

export interface InterpretationRequest {
  metrics: ExtendedMetrics | Record<string, unknown>;
  query: string;
  context?: Record<string, unknown>;
}

export interface InterpretationResponse {
  answer: string;
  relevant_metrics: Record<string, unknown>;
  suggestions: string[];
}

export interface AIStrategySummary {
  recommendation: StrategySuggestionResponse | null;
  lastUpdated: string | null;
}

export interface AIInterpretationThread {
  id: string;
  prompt: string;
  response: InterpretationResponse | null;
  createdAt: string;
}
