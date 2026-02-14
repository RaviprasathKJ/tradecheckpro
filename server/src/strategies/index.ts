import type { JsonRecord, ParsedDataset } from "../utils/dataset-loader.js";
import type { RegimeLabel } from "../utils/regime.js";
import { calculateEMA, calculateLogReturns, calculateRSI as calcRSI, calculateRollingVolatility } from "../utils/indicators.js";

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
 * EMA Crossover Strategy - per research paper Section V.A.
 * Long when short EMA > long EMA, else flat.
 * 
 * Uses Exponential Moving Average which gives more weight to recent prices,
 * making it more responsive to price changes than SMA.
 */
class EMACrossoverStrategy extends BaseStrategy {
  name = "EMA Crossover";
  type = "ema-crossover";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const shortPeriod = Number(config.shortPeriod ?? 12);
    const longPeriod = Number(config.longPeriod ?? 26);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const signals: number[] = new Array(data.length).fill(0);

    // Calculate EMAs using the indicators utility
    const shortEMA = calculateEMA(prices, shortPeriod);
    const longEMA = calculateEMA(prices, longPeriod);

    for (let i = longPeriod; i < data.length; i++) {
      const shortVal = shortEMA[i];
      const longVal = longEMA[i];
      
      if (!isNaN(shortVal) && !isNaN(longVal)) {
        signals[i] = shortVal > longVal ? 1 : 0;
      }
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

/**
 * Random Forest Strategy - ML-based strategy per research paper Section IV.B and V.B.
 * 
 * Uses a simplified decision tree ensemble approach to predict directional returns.
 * Features: SMA, EMA, RSI, rolling volatility, log-returns (per paper Section V.A).
 * 
 * This is a TypeScript implementation since we're in Node.js backend.
 * For production, consider using Python with sklearn via a microservice.
 */
class RandomForestStrategy extends BaseStrategy {
  name = "Random Forest";
  type = "random-forest";

  generateSignals(data: JsonRecord[], config: JsonRecord): number[] {
    const trainSplit = Number(config.trainSplit ?? 0.7);
    const nTrees = Number(config.nTrees ?? 10);
    const maxDepth = Number(config.maxDepth ?? 5);
    const minSamplesLeaf = Number(config.minSamplesLeaf ?? 5);
    const lookback = Number(config.lookback ?? 20);
    const priceKey = String(config.priceColumn ?? "close");

    const prices = data.map((row) => Number(row[priceKey] ?? row.Close ?? row.price ?? 0));
    const signals: number[] = new Array(data.length).fill(0);
    
    if (data.length < lookback * 2) {
      return signals;
    }

    // Calculate features per research paper Section V.A
    const features = this.calculateFeatures(prices, lookback);
    const labels = this.calculateLabels(prices, lookback);
    
    // Train on first portion of data
    const trainEnd = Math.floor(features.length * trainSplit);
    const trainFeatures = features.slice(0, trainEnd);
    const trainLabels = labels.slice(0, trainEnd);
    
    // Build forest of decision trees
    const forest = this.buildForest(trainFeatures, trainLabels, nTrees, maxDepth, minSamplesLeaf);
    
    // Generate predictions for all data points
    for (let i = lookback; i < data.length; i++) {
      const featureIdx = i - lookback;
      if (featureIdx >= 0 && featureIdx < features.length) {
        const prediction = this.predictForest(forest, features[featureIdx]);
        signals[i] = prediction > 0.5 ? 1 : prediction < -0.5 ? -1 : 0;
      }
    }

    return signals;
  }

  /**
   * Calculate features per research paper Section V.A:
   * - SMA (Simple Moving Average)
   * - EMA (Exponential Moving Average)  
   * - RSI (Relative Strength Index)
   * - Rolling volatility
   * - Log-returns: rt = ln(Pt/Pt-1)
   */
  private calculateFeatures(prices: number[], lookback: number): number[][] {
    const features: number[][] = [];
    
    for (let i = lookback; i < prices.length; i++) {
      const windowPrices = prices.slice(i - lookback, i);
      const currentPrice = prices[i];
      
      // SMA
      const sma = average(windowPrices);
      const smaRatio = currentPrice / sma - 1;
      
      // EMA (exponential moving average) - per research paper
      const ema = this.calculateEMA(windowPrices);
      const emaRatio = currentPrice / ema - 1;
      
      // RSI
      const rsi = this.calculateRSI(windowPrices) / 100; // Normalize to 0-1
      
      // Rolling volatility
      const returns = windowPrices.map((p, idx) => 
        idx === 0 ? 0 : (p - windowPrices[idx - 1]) / windowPrices[idx - 1]
      );
      const volatility = stdDev(returns) * Math.sqrt(252); // Annualized
      
      // Log-returns per research paper formula: rt = ln(Pt/Pt-1)
      const logReturn = i > 0 ? Math.log(currentPrice / prices[i - 1]) : 0;
      
      // Momentum (price change over lookback)
      const momentum = (currentPrice - windowPrices[0]) / windowPrices[0];
      
      features.push([smaRatio, emaRatio, rsi, volatility, logReturn, momentum]);
    }
    
    return features;
  }

  /**
   * Calculate EMA (Exponential Moving Average) per research paper Section V.A.
   */
  private calculateEMA(prices: number[]): number {
    if (prices.length === 0) return 0;
    const k = 2 / (prices.length + 1);
    let ema = prices[0];
    for (let i = 1; i < prices.length; i++) {
      ema = prices[i] * k + ema * (1 - k);
    }
    return ema;
  }

  /**
   * Calculate RSI for the window.
   */
  private calculateRSI(prices: number[]): number {
    if (prices.length < 2) return 50;
    
    let gains = 0;
    let losses = 0;
    
    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }
    
    const avgGain = gains / (prices.length - 1);
    const avgLoss = losses / (prices.length - 1);
    
    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  /**
   * Calculate labels: 1 if next period return is positive, -1 if negative, 0 if flat.
   */
  private calculateLabels(prices: number[], lookback: number): number[] {
    const labels: number[] = [];
    
    for (let i = lookback; i < prices.length; i++) {
      if (i + 1 < prices.length) {
        const futureReturn = (prices[i + 1] - prices[i]) / prices[i];
        labels.push(futureReturn > 0.001 ? 1 : futureReturn < -0.001 ? -1 : 0);
      } else {
        labels.push(0);
      }
    }
    
    return labels;
  }

  /**
   * Build a forest of decision trees (simplified Random Forest).
   */
  private buildForest(
    features: number[][],
    labels: number[],
    nTrees: number,
    maxDepth: number,
    minSamplesLeaf: number,
  ): DecisionTree[] {
    const forest: DecisionTree[] = [];
    
    for (let t = 0; t < nTrees; t++) {
      // Bootstrap sample (sampling with replacement)
      const sampleIndices = this.bootstrapSample(features.length);
      const sampleFeatures = sampleIndices.map(i => features[i]);
      const sampleLabels = sampleIndices.map(i => labels[i]);
      
      // Build tree on bootstrap sample
      const tree = this.buildTree(sampleFeatures, sampleLabels, maxDepth, minSamplesLeaf);
      forest.push(tree);
    }
    
    return forest;
  }

  /**
   * Bootstrap sampling with replacement.
   */
  private bootstrapSample(n: number): number[] {
    const indices: number[] = [];
    for (let i = 0; i < n; i++) {
      indices.push(Math.floor(Math.random() * n));
    }
    return indices;
  }

  /**
   * Build a single decision tree (CART-like algorithm).
   */
  private buildTree(
    features: number[][],
    labels: number[],
    maxDepth: number,
    minSamplesLeaf: number,
    depth: number = 0,
  ): DecisionTree {
    // Base case: max depth or min samples reached
    if (depth >= maxDepth || features.length <= minSamplesLeaf) {
      return {
        isLeaf: true,
        prediction: average(labels),
      };
    }

    // Find best split
    const bestSplit = this.findBestSplit(features, labels, minSamplesLeaf);
    
    if (!bestSplit) {
      return {
        isLeaf: true,
        prediction: average(labels),
      };
    }

    // Split data
    const leftIndices: number[] = [];
    const rightIndices: number[] = [];
    
    for (let i = 0; i < features.length; i++) {
      if (features[i][bestSplit.featureIndex] <= bestSplit.threshold) {
        leftIndices.push(i);
      } else {
        rightIndices.push(i);
      }
    }

    // Check if split is valid
    if (leftIndices.length < minSamplesLeaf || rightIndices.length < minSamplesLeaf) {
      return {
        isLeaf: true,
        prediction: average(labels),
      };
    }

    // Recursively build children
    const leftFeatures = leftIndices.map(i => features[i]);
    const leftLabels = leftIndices.map(i => labels[i]);
    const rightFeatures = rightIndices.map(i => features[i]);
    const rightLabels = rightIndices.map(i => labels[i]);

    return {
      isLeaf: false,
      featureIndex: bestSplit.featureIndex,
      threshold: bestSplit.threshold,
      left: this.buildTree(leftFeatures, leftLabels, maxDepth, minSamplesLeaf, depth + 1),
      right: this.buildTree(rightFeatures, rightLabels, maxDepth, minSamplesLeaf, depth + 1),
    };
  }

  /**
   * Find the best split point using variance reduction.
   */
  private findBestSplit(
    features: number[][],
    labels: number[],
    minSamplesLeaf: number,
  ): { featureIndex: number; threshold: number } | null {
    if (features.length === 0 || features[0].length === 0) return null;

    let bestGain = -Infinity;
    let bestFeatureIndex = 0;
    let bestThreshold = 0;

    const parentVariance = this.variance(labels);
    const nFeatures = features[0].length;
    
    // Random feature selection (like Random Forest)
    const featuresToTry = Math.ceil(Math.sqrt(nFeatures));
    const selectedFeatures = this.selectRandomFeatures(nFeatures, featuresToTry);

    for (const featureIndex of selectedFeatures) {
      // Get unique values for this feature
      const values = features.map(f => f[featureIndex]).sort((a, b) => a - b);
      const uniqueValues = [...new Set(values)];

      // Try different thresholds
      for (let i = 0; i < uniqueValues.length - 1; i++) {
        const threshold = (uniqueValues[i] + uniqueValues[i + 1]) / 2;

        // Split labels
        const leftLabels: number[] = [];
        const rightLabels: number[] = [];

        for (let j = 0; j < features.length; j++) {
          if (features[j][featureIndex] <= threshold) {
            leftLabels.push(labels[j]);
          } else {
            rightLabels.push(labels[j]);
          }
        }

        if (leftLabels.length < minSamplesLeaf || rightLabels.length < minSamplesLeaf) {
          continue;
        }

        // Calculate information gain (variance reduction)
        const leftVariance = this.variance(leftLabels);
        const rightVariance = this.variance(rightLabels);
        const weightedVariance = 
          (leftLabels.length * leftVariance + rightLabels.length * rightVariance) / labels.length;
        const gain = parentVariance - weightedVariance;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeatureIndex = featureIndex;
          bestThreshold = threshold;
        }
      }
    }

    if (bestGain <= 0) return null;

    return { featureIndex: bestFeatureIndex, threshold: bestThreshold };
  }

  /**
   * Select random features (for Random Forest diversity).
   */
  private selectRandomFeatures(nFeatures: number, count: number): number[] {
    const indices = Array.from({ length: nFeatures }, (_, i) => i);
    const selected: number[] = [];
    
    for (let i = 0; i < Math.min(count, nFeatures); i++) {
      const randomIndex = Math.floor(Math.random() * indices.length);
      selected.push(indices[randomIndex]);
      indices.splice(randomIndex, 1);
    }
    
    return selected;
  }

  /**
   * Calculate variance of values.
   */
  private variance(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = average(values);
    return values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  }

  /**
   * Make prediction using the forest (average of tree predictions).
   */
  private predictForest(forest: DecisionTree[], features: number[]): number {
    const predictions = forest.map(tree => this.predictTree(tree, features));
    return average(predictions);
  }

  /**
   * Make prediction using a single tree.
   */
  private predictTree(tree: DecisionTree, features: number[]): number {
    if (tree.isLeaf) {
      return tree.prediction ?? 0;
    }

    if (features[tree.featureIndex!] <= tree.threshold!) {
      return this.predictTree(tree.left!, features);
    } else {
      return this.predictTree(tree.right!, features);
    }
  }
}

/**
 * Decision tree node structure for Random Forest.
 */
interface DecisionTree {
  isLeaf: boolean;
  prediction?: number;
  featureIndex?: number;
  threshold?: number;
  left?: DecisionTree;
  right?: DecisionTree;
}

// Strategy registry
const strategies: Record<string, IStrategy> = {
  momentum: new MovingAverageCrossStrategy(),
  "ema-crossover": new EMACrossoverStrategy(),
  "mean-reversion": new RSIThresholdStrategy(),
  breakout: new BreakoutStrategy(),
  volatility: new VolatilityStrategy(),
  "random-forest": new RandomForestStrategy(),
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
