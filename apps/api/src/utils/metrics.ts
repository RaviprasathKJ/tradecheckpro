import type { EquityPoint, TradeRecord } from "../strategies/index.js";
import type { RegimeLabel } from "./regime.js";

export interface MetricsSummary {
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
}

/**
 * Extended metrics including IS/OOS comparison per research paper.
 * Implements the survivability formula: S = w1(1-D) + w2*Rf + w3*C
 */
export interface ExtendedMetricsSummary extends MetricsSummary {
  // In-Sample metrics
  isReturn: number;
  isSharpe: number;
  isMaxDrawdown: number;
  
  // Out-of-Sample metrics
  oosReturn: number;
  oosSharpe: number;
  oosMaxDrawdown: number;
  
  // Degradation metric: D = (RIS - ROOS) / RIS
  degradation: number;
  
  // Regime-wise performance (Sharpe ratios per regime)
  regimePerformance: {
    bull: number;
    bear: number;
    sideways: number;
  };
  
  // Regime consistency metric (C)
  regimeConsistency: number;
  
  // Friction-adjusted return (Rf) - normalized to 0-1 scale
  frictionAdjustedReturn: number;
  
  // Composite survivability score per paper formula
  // S = w1(1-D) + w2*Rf + w3*C
  compositeSurvivability: number;
}

/**
 * Survivability formula weights (degradation-focused as per user choice)
 * w1 = 0.4 (degradation weight - emphasized)
 * w2 = 0.3 (friction-adjusted return weight)
 * w3 = 0.3 (regime consistency weight)
 */
export const SURVIVABILITY_WEIGHTS = {
  w1: 0.4, // Weight for (1-D) - degradation component
  w2: 0.3, // Weight for Rf - friction-adjusted return
  w3: 0.3, // Weight for C - regime consistency
} as const;

/**
 * Friction configuration per research paper Table I.
 * Includes Indian market specific friction components.
 */
export interface FrictionConfig {
  // Generic frictions
  slippage?: number;      // Percentage
  commission?: number;    // Percentage (brokerage)
  
  // Indian market specific frictions
  stt?: number;           // Securities Transaction Tax
  stampDuty?: number;     // Stamp Duty
  gst?: number;           // GST on brokerage (as percentage of brokerage)
  exchangeFees?: number;  // NSE/BSE transaction charges
}

/**
 * Calculate total friction per trade based on all components.
 * Per research paper Table I - Indian market frictions.
 * 
 * Formula: Total = Slippage + Brokerage + STT + Stamp Duty + (GST% * Brokerage) + Exchange Fees
 */
export function calculateTotalFriction(friction: FrictionConfig | undefined): number {
  if (!friction) return 0;
  
  const slippage = Number(friction.slippage ?? 0);
  const commission = Number(friction.commission ?? 0);
  const stt = Number(friction.stt ?? 0);
  const stampDuty = Number(friction.stampDuty ?? 0);
  const gstRate = Number(friction.gst ?? 0); // GST is percentage of brokerage
  const exchangeFees = Number(friction.exchangeFees ?? 0);
  
  // GST is calculated on brokerage
  const gstAmount = (gstRate / 100) * commission;
  
  return slippage + commission + stt + stampDuty + gstAmount + exchangeFees;
}

/**
 * Apply all friction components to equity curve.
 * Per research paper Table I - includes slippage, brokerage, STT, stamp duty, GST, exchange fees.
 */
export function applyFriction(
  equityCurve: EquityPoint[],
  friction: FrictionConfig | undefined,
): EquityPoint[] {
  const totalFriction = calculateTotalFriction(friction) / 100; // Convert from % to decimal
  const slippage = Number(friction?.slippage ?? 0) / 100;

  if (totalFriction === 0) {
    return equityCurve;
  }

  return equityCurve.map((point, idx) => {
    if (idx === 0) return point;
    const prev = equityCurve[idx - 1];
    const delta = point.equity - prev.equity;
    
    // Slippage affects the price spread (proportional to trade size)
    // Other frictions are flat costs per trade
    const slippageCost = Math.abs(delta) * slippage;
    const fixedFrictionCost = prev.equity * (totalFriction - slippage);
    
    // Only apply fixed friction on position changes (simplified)
    const frictionCost = slippageCost + (delta !== 0 ? fixedFrictionCost * 0.01 : 0);
    
    return {
      t: point.t,
      equity: point.equity - frictionCost,
    };
  });
}

/**
 * Compute comprehensive backtest metrics per plans.md.
 */
export function computeMetrics(
  equityCurve: EquityPoint[],
  trades: TradeRecord[],
): MetricsSummary {
  if (equityCurve.length < 2) {
    return {
      sharpe: 0,
      sortino: 0,
      cagr: 0,
      maxDrawdown: 0,
      winRate: 0,
      exposure: 0,
      survivability: 1,
      totalReturn: 0,
      annualizedVolatility: 0,
      profitFactor: 0,
      avgTradeDuration: 0,
      totalTrades: 0,
    };
  }

  const returns = calculateReturns(equityCurve);
  const totalReturn = calculateTotalReturn(equityCurve);
  const years = equityCurve.length / 252; // Assume daily data

  // Volatility metrics
  const avgReturn = mean(returns);
  const volatility = stdDev(returns);
  const annualizedVolatility = volatility * Math.sqrt(252);

  // Downside deviation (for Sortino)
  const downsideReturns = returns.filter((r) => r < 0);
  const downsideDeviation = downsideReturns.length > 0 ? stdDev(downsideReturns) : 0;

  // Risk-adjusted returns (annualized)
  const riskFreeRate = 0; // Assume 0 for simplicity
  const excessReturn = avgReturn - riskFreeRate / 252;
  const sharpe = volatility > 0 ? (excessReturn / volatility) * Math.sqrt(252) : 0;
  const sortino = downsideDeviation > 0 ? (excessReturn / downsideDeviation) * Math.sqrt(252) : 0;

  // CAGR
  const cagr = years > 0 ? Math.pow(1 + totalReturn, 1 / years) - 1 : 0;

  // Drawdown
  const maxDrawdown = calculateMaxDrawdown(equityCurve);

  // Trade metrics
  const winningTrades = trades.filter((t) => t.pnl > 0);
  const losingTrades = trades.filter((t) => t.pnl < 0);
  const winRate = trades.length > 0 ? winningTrades.length / trades.length : 0;

  const grossProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

  const totalHoldingPeriod = trades.reduce((sum, t) => sum + t.holdingPeriod, 0);
  const avgTradeDuration = trades.length > 0 ? totalHoldingPeriod / trades.length : 0;

  // Exposure (fraction of time in market)
  const exposure = equityCurve.length > 0 ? totalHoldingPeriod / equityCurve.length : 0;

  // Survivability metric per plans.md
  // Measures how often equity stays above threshold (e.g., 50% of starting equity)
  const survivability = computeSurvivabilityMetric(equityCurve);

  return {
    sharpe,
    sortino,
    cagr,
    maxDrawdown,
    winRate,
    exposure: Math.min(exposure, 1), // Cap at 100%
    survivability,
    totalReturn,
    annualizedVolatility,
    profitFactor: isFinite(profitFactor) ? profitFactor : 0,
    avgTradeDuration,
    totalTrades: trades.length,
  };
}

function calculateReturns(equityCurve: EquityPoint[]): number[] {
  return equityCurve.slice(1).map((point, idx) => {
    const prev = equityCurve[idx];
    return prev.equity !== 0 ? (point.equity - prev.equity) / prev.equity : 0;
  });
}

function calculateTotalReturn(equityCurve: EquityPoint[]): number {
  const first = equityCurve[0]?.equity ?? 0;
  const last = equityCurve.at(-1)?.equity ?? 0;
  return first !== 0 ? (last - first) / first : 0;
}

export function calculateMaxDrawdown(equityCurve: EquityPoint[]): number {
  let peak = equityCurve[0]?.equity ?? 0;
  let maxDrawdown = 0;

  for (const point of equityCurve) {
    if (point.equity > peak) {
      peak = point.equity;
    }
    const drawdown = peak !== 0 ? (point.equity - peak) / peak : 0;
    if (drawdown < maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return maxDrawdown;
}

/**
 * Survivability metric: fraction of time equity stays above threshold.
 * Default threshold is 50% of starting equity (margin call level).
 */
export function computeSurvivabilityMetric(
  equityCurve: EquityPoint[],
  thresholdRatio: number = 0.5,
): number {
  if (equityCurve.length === 0) return 1;

  const startingEquity = equityCurve[0]?.equity ?? 0;
  const threshold = startingEquity * thresholdRatio;
  const breaches = equityCurve.filter((point) => point.equity < threshold).length;

  return 1 - breaches / equityCurve.length;
}

/**
 * Calculate IS-OOS degradation metric per research paper.
 * D = (RIS - ROOS) / RIS
 * 
 * Higher degradation indicates overfitting (strategy performs much better 
 * in-sample than out-of-sample).
 * 
 * Returns value between 0 and 1:
 * - 0 means no degradation (OOS performs same or better than IS)
 * - 1 means complete degradation (OOS return is 0 or negative when IS was positive)
 */
export function calculateDegradation(isReturn: number, oosReturn: number): number {
  // Handle edge cases
  if (isReturn <= 0) {
    // If IS return is 0 or negative, degradation doesn't make sense in traditional way
    // Return 0 if OOS is better or equal, 1 if OOS is worse
    return oosReturn >= isReturn ? 0 : 1;
  }
  
  const degradation = (isReturn - oosReturn) / isReturn;
  
  // Clamp to [0, 1] range
  // If OOS > IS (negative degradation), that's good - return 0
  // If degradation > 1, cap at 1
  return Math.max(0, Math.min(1, degradation));
}

/**
 * Calculate Sharpe ratio for a specific segment of data.
 * Used for regime-wise performance analysis.
 */
export function calculateSharpeForReturns(returns: number[]): number {
  if (returns.length < 2) return 0;
  
  const avgReturn = mean(returns);
  const volatility = stdDev(returns);
  
  if (volatility === 0) return 0;
  
  // Annualized Sharpe ratio
  return (avgReturn / volatility) * Math.sqrt(252);
}

/**
 * Calculate regime-wise performance (Sharpe ratios per regime).
 * Per research paper Table IV.
 */
export interface RegimeTaggedEquityPoint extends EquityPoint {
  regime: RegimeLabel;
}

export function calculateRegimePerformance(
  equityCurve: RegimeTaggedEquityPoint[],
): { bull: number; bear: number; sideways: number } {
  if (equityCurve.length < 2) {
    return { bull: 0, bear: 0, sideways: 0 };
  }
  
  // Group returns by regime
  const regimeReturns: Record<RegimeLabel, number[]> = {
    bull: [],
    bear: [],
    sideways: [],
  };
  
  for (let i = 1; i < equityCurve.length; i++) {
    const current = equityCurve[i];
    const prev = equityCurve[i - 1];
    
    if (prev.equity !== 0) {
      const ret = (current.equity - prev.equity) / prev.equity;
      regimeReturns[current.regime].push(ret);
    }
  }
  
  return {
    bull: calculateSharpeForReturns(regimeReturns.bull),
    bear: calculateSharpeForReturns(regimeReturns.bear),
    sideways: calculateSharpeForReturns(regimeReturns.sideways),
  };
}

/**
 * Calculate regime consistency metric (C) per research paper.
 * Measures how consistently the strategy performs across different market regimes.
 * 
 * A strategy that only works in bull markets but fails in bear/sideways 
 * will have low consistency.
 * 
 * Returns value between 0 and 1:
 * - 1 means perfect consistency (performs well in all regimes)
 * - 0 means no consistency (fails in most regimes)
 */
export function calculateRegimeConsistency(
  regimePerformance: { bull: number; bear: number; sideways: number },
): number {
  const sharpes = [
    regimePerformance.bull,
    regimePerformance.bear,
    regimePerformance.sideways,
  ];
  
  // Count regimes with positive Sharpe (profitable regimes)
  const positiveRegimes = sharpes.filter((s) => s > 0).length;
  
  // Base consistency from proportion of profitable regimes
  const profitabilityScore = positiveRegimes / 3;
  
  // Penalize high variance in performance across regimes
  // If performance is very different across regimes, consistency is lower
  const avgSharpe = mean(sharpes);
  const sharpeVariance = sharpes.reduce((sum, s) => sum + (s - avgSharpe) ** 2, 0) / 3;
  const sharpeStdDev = Math.sqrt(sharpeVariance);
  
  // Normalize variance penalty (higher std dev = lower consistency)
  // Using sigmoid-like function to map std dev to penalty
  const variancePenalty = sharpeStdDev > 0 ? 1 / (1 + sharpeStdDev) : 1;
  
  // Combine profitability score with variance penalty
  const consistency = profitabilityScore * variancePenalty;
  
  return Math.max(0, Math.min(1, consistency));
}

/**
 * Normalize friction-adjusted return to 0-1 scale for survivability formula.
 * Uses a sigmoid-like transformation to handle negative returns.
 * 
 * Positive returns map to (0.5, 1]
 * Negative returns map to [0, 0.5)
 * Zero return maps to 0.5
 */
export function normalizeFrictionReturn(frictionAdjustedReturn: number): number {
  // Use a scaled sigmoid transformation
  // Map returns to [0, 1] where 0.5 is breakeven
  // Typical annual returns are -50% to +100%, so scale accordingly
  const scaleFactor = 2; // Adjust sensitivity
  const normalized = 1 / (1 + Math.exp(-scaleFactor * frictionAdjustedReturn));
  return normalized;
}

/**
 * Calculate composite survivability score per research paper formula.
 * S = w1(1-D) + w2*Rf + w3*C
 * 
 * Where:
 * - D = Degradation (IS→OOS), higher is worse
 * - Rf = Friction-adjusted return (normalized to 0-1)
 * - C = Regime consistency (0-1)
 * - w1, w2, w3 = Weighting factors (w1=0.4, w2=0.3, w3=0.3)
 * 
 * Returns score between 0 and 1 (scaled to 0-100 for display).
 */
export function calculateCompositeSurvivability(
  degradation: number,
  frictionAdjustedReturn: number,
  regimeConsistency: number,
  weights = SURVIVABILITY_WEIGHTS,
): number {
  // Normalize friction return to 0-1 scale
  const normalizedRf = normalizeFrictionReturn(frictionAdjustedReturn);
  
  // Apply formula: S = w1(1-D) + w2*Rf + w3*C
  const score = 
    weights.w1 * (1 - degradation) +
    weights.w2 * normalizedRf +
    weights.w3 * regimeConsistency;
  
  // Ensure score is in [0, 1] range
  return Math.max(0, Math.min(1, score));
}

/**
 * Compute extended metrics including IS/OOS analysis and survivability formula.
 * This is the main function for Phase 1 implementation.
 */
export interface ISandOOSResults {
  isEquityCurve: EquityPoint[];
  isTrades: TradeRecord[];
  oosEquityCurve: EquityPoint[];
  oosTrades: TradeRecord[];
  regimeTaggedOOS: RegimeTaggedEquityPoint[];
}

export function computeExtendedMetrics(
  results: ISandOOSResults,
  frictionConfig: FrictionConfig | undefined,
): ExtendedMetricsSummary {
  // Compute IS metrics (on training data - before friction for comparison)
  const isMetrics = computeMetrics(results.isEquityCurve, results.isTrades);
  
  // Compute OOS metrics (on test data - before friction for comparison)
  const oosMetricsBeforeFriction = computeMetrics(results.oosEquityCurve, results.oosTrades);
  
  // Apply friction to OOS for final metrics
  const oosEquityCurveWithFriction = applyFriction(results.oosEquityCurve, frictionConfig);
  const oosMetrics = computeMetrics(oosEquityCurveWithFriction, results.oosTrades);
  
  // Calculate degradation: D = (RIS - ROOS) / RIS
  const degradation = calculateDegradation(isMetrics.totalReturn, oosMetricsBeforeFriction.totalReturn);
  
  // Calculate regime-wise performance
  const regimePerformance = calculateRegimePerformance(results.regimeTaggedOOS);
  
  // Calculate regime consistency
  const regimeConsistency = calculateRegimeConsistency(regimePerformance);
  
  // Friction-adjusted return (from OOS with friction)
  const frictionAdjustedReturn = oosMetrics.totalReturn;
  
  // Calculate composite survivability score
  const compositeSurvivability = calculateCompositeSurvivability(
    degradation,
    frictionAdjustedReturn,
    regimeConsistency,
  );
  
  // Return extended metrics (use OOS as primary metrics since that's deployment-relevant)
  return {
    // Base metrics from OOS (with friction applied)
    ...oosMetrics,
    
    // Override survivability with composite score (scaled to 0-1)
    survivability: compositeSurvivability,
    
    // IS-specific metrics
    isReturn: isMetrics.totalReturn,
    isSharpe: isMetrics.sharpe,
    isMaxDrawdown: isMetrics.maxDrawdown,
    
    // OOS-specific metrics
    oosReturn: oosMetrics.totalReturn,
    oosSharpe: oosMetrics.sharpe,
    oosMaxDrawdown: oosMetrics.maxDrawdown,
    
    // Degradation
    degradation,
    
    // Regime analysis
    regimePerformance,
    regimeConsistency,
    
    // Friction-adjusted return (normalized)
    frictionAdjustedReturn: normalizeFrictionReturn(frictionAdjustedReturn),
    
    // Composite survivability (0-1 scale, multiply by 100 for percentage)
    compositeSurvivability,
  };
}

// Utility functions
function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}
