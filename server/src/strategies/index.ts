import type { JsonRecord, ParsedDataset } from "../utils/dataset-loader.js";
import type { RegimeLabel } from "../utils/regime.js";

export interface SplitData {
  train: JsonRecord[];
  test: JsonRecord[];
}

export interface TradeRecord {
  entryIndex: number;
  exitIndex: number;
  pnl: number;
  holdingPeriod: number;
}

export interface EquityPoint {
  t: number;
  equity: number;
}

export interface StrategyResult {
  equityCurve: EquityPoint[];
  trades: TradeRecord[];
}

export interface StrategyConfig {
  type: string;
  name?: string;
  config?: JsonRecord;
}

/**
 * IStrategy interface per plans.md. Strategies implement generateSignals or simulate.
 */
export interface IStrategy {
  name: string;
  type: string;
  /**
   * Generate a signal array (+1 long, -1 short, 0 flat) for each row.
   */
  generateSignals(data: JsonRecord[], config: JsonRecord): number[];
  /**
   * Alternative: run full simulation returning equity curve and trades.
   */
  simulate(data: JsonRecord[], config: JsonRecord): StrategyResult;
}

/**
 * Abstract base providing default simulate() from generateSignals().
 */
abstract class BaseStrategy implements IStrategy {
  abstract name: string;
  abstract type: string;

  abstract generateSignals(data: JsonRecord[], config: JsonRecord): number[];

  simulate(data: JsonRecord[], config: JsonRecord): StrategyResult {
    const signals = this.generateSignals(data, config);
    const notional = Number(config.notional ?? 100_000);

    let equity = notional;
    const equityCurve: EquityPoint[] = [{ t: 0, equity }];
    const trades: TradeRecord[] = [];

    let position = 0; // current signal
    let entryIndex = 0;
    let entryEquity = equity;

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const prevRow = data[i - 1];
      const signal = signals[i] ?? 0;

      // Simple return based on price column if available
      const price = Number(row.close ?? row.price ?? row.Close ?? row.Price ?? 0);
      const prevPrice = Number(prevRow.close ?? prevRow.price ?? prevRow.Close ?? prevRow.Price ?? 0);

      let ret = 0;
      if (prevPrice !== 0 && position !== 0) {
        ret = ((price - prevPrice) / prevPrice) * position;
      }

      equity *= 1 + ret;
      equityCurve.push({ t: i, equity });

      // Track trades on signal change
      if (signal !== position) {
        if (position !== 0) {
          trades.push({
            entryIndex,
            exitIndex: i,
            pnl: equity - entryEquity,
            holdingPeriod: i - entryIndex,
          });
        }
        if (signal !== 0) {
          entryIndex = i;
          entryEquity = equity;
        }
        position = signal;
      }
    }

    // Close any open trade
    if (position !== 0) {
      trades.push({
        entryIndex,
        exitIndex: data.length - 1,
        pnl: equity - entryEquity,
        holdingPeriod: data.length - 1 - entryIndex,
      });
    }

    return { equityCurve, trades };
  }
}

/**
 * Moving Average Crossover strategy.
 * Long when short MA > long MA, else flat.
 */
class MovingAverageCrossStrategy extends BaseStrategy {
  name = "Moving Average Cross";
  type = "momentum";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const shortPeriod = Number(config.shortPeriod ?? 10);
    const longPeriod = Number(config.longPeriod ?? 30);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const signals: number[] = new Array(data.length).fill(0);

    for (let i = longPeriod; i < data.length; i++) {
      const shortMA = average(prices.slice(i - shortPeriod, i));
      const longMA = average(prices.slice(i - longPeriod, i));
      signals[i] = shortMA > longMA ? 1 : 0;
    }

    return signals;
  }
}

/**
 * RSI Threshold strategy.
 * Long when RSI < oversold, short when RSI > overbought.
 */
class RSIThresholdStrategy extends BaseStrategy {
  name = "RSI Threshold";
  type = "mean-reversion";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const period = Number(config.period ?? 14);
    const oversold = Number(config.oversold ?? 30);
    const overbought = Number(config.overbought ?? 70);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const rsiValues = computeRSI(prices, period);
    const signals: number[] = new Array(data.length).fill(0);

    for (let i = period; i < data.length; i++) {
      const rsi = rsiValues[i];
      if (rsi < oversold) {
        signals[i] = 1; // long
      } else if (rsi > overbought) {
        signals[i] = -1; // short
      } else {
        signals[i] = signals[i - 1]; // hold
      }
    }

    return signals;
  }
}

/**
 * Breakout strategy.
 * Long when price breaks above N-period high.
 */
class BreakoutStrategy extends BaseStrategy {
  name = "Breakout";
  type = "breakout";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const lookback = Number(config.lookback ?? 20);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const signals: number[] = new Array(data.length).fill(0);

    for (let i = lookback; i < data.length; i++) {
      const windowHigh = Math.max(...prices.slice(i - lookback, i));
      signals[i] = prices[i] > windowHigh ? 1 : 0;
    }

    return signals;
  }
}

/**
 * Volatility strategy.
 * Long when volatility spikes above threshold, else flat.
 */
class VolatilityStrategy extends BaseStrategy {
  name = "Volatility";
  type = "volatility";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const lookback = Number(config.lookback ?? 20);
    const threshold = Number(config.threshold ?? 1.5);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const returns = prices.map((p, i) => (i === 0 ? 0 : (p - prices[i - 1]) / prices[i - 1]));
    const signals: number[] = new Array(data.length).fill(0);

    for (let i = lookback; i < data.length; i++) {
      const windowReturns = returns.slice(i - lookback, i);
      const vol = stdDev(windowReturns);
      const avgVol = average(returns.slice(0, i).map(Math.abs));
      signals[i] = vol > avgVol * threshold ? 1 : 0;
    }

    return signals;
  }
}

// Strategy registry
const strategies: Record<string, IStrategy> = {
  momentum: new MovingAverageCrossStrategy(),
  "mean-reversion": new RSIThresholdStrategy(),
  breakout: new BreakoutStrategy(),
  volatility: new VolatilityStrategy(),
};

export function getStrategy(type: string): IStrategy {
  const strategy = strategies[type];
  if (!strategy) {
    // Fallback to momentum
    return strategies.momentum;
  }
  return strategy;
}

export function runStrategy(
  data: SplitData,
  strategyConfig: StrategyConfig | undefined,
): StrategyResult {
  const type = strategyConfig?.type ?? "momentum";
  const config = strategyConfig?.config ?? {};
  const strategy = getStrategy(type);

  // Run on test data
  return strategy.simulate(data.test, config);
}

/**
 * Extended strategy result including both IS and OOS results with regime tagging.
 * Per research paper requirements for proper survivability calculation.
 */
export interface ExtendedStrategyResult {
  // In-Sample results (training data)
  isEquityCurve: EquityPoint[];
  isTrades: TradeRecord[];
  
  // Out-of-Sample results (test data)
  oosEquityCurve: EquityPoint[];
  oosTrades: TradeRecord[];
  
  // Regime-tagged OOS equity curve for regime analysis
  regimeTaggedOOS: RegimeTaggedEquityPoint[];
}

/**
 * Equity point with regime label for regime-wise analysis.
 */
export interface RegimeTaggedEquityPoint extends EquityPoint {
  regime: RegimeLabel;
}

/**
 * Run strategy on both IS (train) and OOS (test) data.
 * Returns extended results for proper degradation and regime analysis.
 */
export function runStrategyExtended(
  data: SplitData,
  strategyConfig: StrategyConfig | undefined,
): ExtendedStrategyResult {
  const type = strategyConfig?.type ?? "momentum";
  const config = strategyConfig?.config ?? {};
  const strategy = getStrategy(type);

  // Run on training data (In-Sample)
  const isResult = strategy.simulate(data.train, config);
  
  // Run on test data (Out-of-Sample)
  const oosResult = strategy.simulate(data.test, config);
  
  // Create regime-tagged OOS equity curve
  // The test data should have __regime field from tagRegimes()
  const regimeTaggedOOS: RegimeTaggedEquityPoint[] = oosResult.equityCurve.map((point, idx) => {
    const testRow = data.test[point.t] ?? data.test[idx];
    const regime = (testRow?.__regime as RegimeLabel) ?? "sideways";
    return {
      ...point,
      regime,
    };
  });

  return {
    isEquityCurve: isResult.equityCurve,
    isTrades: isResult.trades,
    oosEquityCurve: oosResult.equityCurve,
    oosTrades: oosResult.trades,
    regimeTaggedOOS,
  };
}

// Utility functions
function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = average(values);
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function computeRSI(prices: number[], period: number): number[] {
  const rsi = new Array(prices.length).fill(50);
  if (prices.length < period + 1) return rsi;

  let avgGain = 0;
  let avgLoss = 0;

  // Initial averages
  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) avgGain += change;
    else avgLoss -= change;
  }
  avgGain /= period;
  avgLoss /= period;

  rsi[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  // Subsequent values
  for (let i = period + 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    rsi[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }

  return rsi;
}
