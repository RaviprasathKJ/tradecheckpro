import type { JsonRecord } from "./dataset-loader.js";
import { calculateLogReturns, calculateRollingVolatility, calculateSMA } from "./indicators.js";

export interface SplitData {
  train: JsonRecord[];
  test: JsonRecord[];
}

/**
 * Walk-forward split configuration per research paper Section IV.C.
 */
export interface WalkForwardConfig {
  enabled: boolean;
  folds: number;        // Number of rolling windows
  anchored: boolean;    // If true, training window grows; if false, fixed size rolling
}

/**
 * Single fold in walk-forward validation.
 */
export interface WalkForwardFold {
  foldIndex: number;
  train: JsonRecord[];
  test: JsonRecord[];
}

/**
 * Split dataset into train/test by ratio.
 */
export function splitDataset(rows: JsonRecord[], trainRatio: number): SplitData {
  const ratio = Math.min(Math.max(trainRatio, 0), 100) / 100;
  const trainSize = Math.floor(rows.length * ratio);
  return {
    train: rows.slice(0, trainSize),
    test: rows.slice(trainSize),
  };
}

/**
 * Generate walk-forward validation splits per research paper Section IV.C.
 * 
 * Rolling window: Fixed-size training window moves forward with each fold.
 * Anchored window: Training window starts from beginning and expands.
 * 
 * @param rows - Full dataset
 * @param trainRatio - Base train/test ratio (used for window sizing)
 * @param config - Walk-forward configuration
 * @returns Array of train/test folds
 */
export function generateWalkForwardSplits(
  rows: JsonRecord[], 
  trainRatio: number,
  config: WalkForwardConfig
): WalkForwardFold[] {
  const folds: WalkForwardFold[] = [];
  const numFolds = config.folds;
  const totalRows = rows.length;
  
  // Calculate test window size (each fold gets roughly equal test portion)
  const testPortion = (100 - trainRatio) / 100;
  const totalTestRows = Math.floor(totalRows * testPortion);
  const testWindowSize = Math.floor(totalTestRows / numFolds);
  
  // Minimum training rows needed
  const minTrainRows = Math.floor(totalRows * (trainRatio / 100) * 0.5);
  
  if (config.anchored) {
    // Anchored walk-forward: training window starts from index 0 and grows
    // Test window slides forward
    const baseTrainSize = Math.floor(totalRows * (trainRatio / 100) / numFolds);
    
    for (let i = 0; i < numFolds; i++) {
      // Training: from start to expanding boundary
      const trainEnd = Math.min(
        minTrainRows + (i + 1) * baseTrainSize,
        totalRows - testWindowSize
      );
      
      // Test: immediately after training
      const testStart = trainEnd;
      const testEnd = Math.min(testStart + testWindowSize, totalRows);
      
      if (trainEnd > 0 && testEnd > testStart) {
        folds.push({
          foldIndex: i,
          train: rows.slice(0, trainEnd),
          test: rows.slice(testStart, testEnd),
        });
      }
    }
  } else {
    // Rolling walk-forward: fixed-size training window slides forward
    const trainWindowSize = Math.floor(totalRows * (trainRatio / 100));
    const stepSize = Math.floor((totalRows - trainWindowSize) / numFolds);
    
    for (let i = 0; i < numFolds; i++) {
      const trainStart = i * stepSize;
      const trainEnd = trainStart + trainWindowSize;
      const testStart = trainEnd;
      const testEnd = Math.min(testStart + testWindowSize, totalRows);
      
      if (trainEnd <= totalRows && testEnd > testStart) {
        folds.push({
          foldIndex: i,
          train: rows.slice(trainStart, trainEnd),
          test: rows.slice(testStart, testEnd),
        });
      }
    }
  }
  
  return folds;
}

export type RegimeLabel = "bull" | "bear" | "sideways";

export interface RegimeConfig {
  regime?: string;
  method?: "rolling" | "volatility" | "trend" | "log-returns";
  lookback?: number;
  threshold?: number;
}

/**
 * Tag each row with a regime label based on configurable method.
 * Also adds log-returns and other indicators to rows for analysis.
 */
export function tagRegimes(split: SplitData, regimeConfig: RegimeConfig | undefined): SplitData {
  const method = regimeConfig?.method ?? "rolling";
  const lookback = Number(regimeConfig?.lookback ?? 20);
  const threshold = Number(regimeConfig?.threshold ?? 0);

  const tagRows = (rows: JsonRecord[]): JsonRecord[] => {
    const prices = rows.map((row) => Number(row.close ?? row.price ?? row.Close ?? row.Price ?? 0));
    const regimes = detectRegimes(prices, method, lookback, threshold);
    
    // Add log-returns to each row for analysis (per research paper Section V.A)
    const logReturns = calculateLogReturns(prices);
    
    return rows.map((row, idx) => ({ 
      ...row, 
      __regime: regimes[idx],
      __logReturn: logReturns[idx],
    }));
  };

  return {
    train: tagRows(split.train),
    test: tagRows(split.test),
  };
}

/**
 * Regime detection per plans.md and research paper:
 * - rolling: rolling return threshold
 * - volatility: high/low vol regimes  
 * - trend: trend-following regime (price vs SMA)
 * - log-returns: use log-returns for regime detection (per research paper)
 */
function detectRegimes(
  prices: number[],
  method: string,
  lookback: number,
  threshold: number,
): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");

  if (prices.length < lookback + 1) {
    return regimes;
  }

  switch (method) {
    case "volatility":
      return detectVolatilityRegimes(prices, lookback, threshold);
    case "trend":
      return detectTrendRegimes(prices, lookback);
    case "log-returns":
      return detectLogReturnRegimes(prices, lookback, threshold);
    case "rolling":
    default:
      return detectRollingReturnRegimes(prices, lookback, threshold);
  }
}

/**
 * Rolling return regime: bull if rolling return > threshold, bear if < -threshold.
 */
function detectRollingReturnRegimes(
  prices: number[],
  lookback: number,
  threshold: number,
): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");
  const actualThreshold = threshold || 0.02; // Default 2%

  for (let i = lookback; i < prices.length; i++) {
    const pastPrice = prices[i - lookback];
    const currentPrice = prices[i];
    if (pastPrice === 0) continue;

    const rollingReturn = (currentPrice - pastPrice) / pastPrice;

    if (rollingReturn > actualThreshold) {
      regimes[i] = "bull";
    } else if (rollingReturn < -actualThreshold) {
      regimes[i] = "bear";
    } else {
      regimes[i] = "sideways";
    }
  }

  return regimes;
}

/**
 * Log-returns based regime detection per research paper formula: rt = ln(Pt/Pt-1).
 * Uses cumulative log-returns over lookback period.
 */
function detectLogReturnRegimes(
  prices: number[],
  lookback: number,
  threshold: number,
): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");
  const actualThreshold = threshold || 0.02; // Default 2%
  
  // Calculate log-returns using utility function
  const logReturns = calculateLogReturns(prices);

  for (let i = lookback; i < prices.length; i++) {
    // Sum log-returns over lookback period (equivalent to ln(P_t / P_{t-lookback}))
    const cumulativeLogReturn = logReturns
      .slice(i - lookback + 1, i + 1)
      .reduce((sum, r) => sum + r, 0);

    if (cumulativeLogReturn > actualThreshold) {
      regimes[i] = "bull";
    } else if (cumulativeLogReturn < -actualThreshold) {
      regimes[i] = "bear";
    } else {
      regimes[i] = "sideways";
    }
  }

  return regimes;
}

/**
 * Volatility regime: classify based on rolling volatility vs average.
 * Uses rolling volatility from indicators utility.
 */
function detectVolatilityRegimes(
  prices: number[],
  lookback: number,
  threshold: number,
): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");
  const actualThreshold = threshold || 1.5;

  // Use the rolling volatility utility
  const vols = calculateRollingVolatility(prices, lookback);

  // Calculate average volatility (excluding NaN warmup period)
  const validVols = vols.filter(v => !isNaN(v));
  const avgVol = validVols.length > 0 
    ? validVols.reduce((a, b) => a + b, 0) / validVols.length 
    : 0;

  for (let i = lookback; i < prices.length; i++) {
    const vol = vols[i];
    if (isNaN(vol)) continue;
    
    if (vol > avgVol * actualThreshold) {
      // High vol = bear market typically
      regimes[i] = "bear";
    } else if (vol < avgVol / actualThreshold) {
      // Low vol = bull market typically
      regimes[i] = "bull";
    } else {
      regimes[i] = "sideways";
    }
  }

  return regimes;
}

/**
 * Trend regime: bull if price > SMA, bear if price < SMA.
 * Uses SMA from indicators utility.
 */
function detectTrendRegimes(prices: number[], lookback: number): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");
  
  // Use SMA from indicators utility
  const sma = calculateSMA(prices, lookback);

  for (let i = lookback; i < prices.length; i++) {
    const current = prices[i];
    const smaValue = sma[i];
    
    if (isNaN(smaValue)) continue;

    if (current > smaValue * 1.02) {
      regimes[i] = "bull";
    } else if (current < smaValue * 0.98) {
      regimes[i] = "bear";
    } else {
      regimes[i] = "sideways";
    }
  }

  return regimes;
}
