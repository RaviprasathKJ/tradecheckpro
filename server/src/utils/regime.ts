import type { JsonRecord } from "./dataset-loader.js";

export interface SplitData {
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

export type RegimeLabel = "bull" | "bear" | "sideways";

export interface RegimeConfig {
  regime?: string;
  method?: "rolling" | "volatility" | "trend";
  lookback?: number;
  threshold?: number;
}

/**
 * Tag each row with a regime label based on configurable method.
 */
export function tagRegimes(split: SplitData, regimeConfig: RegimeConfig | undefined): SplitData {
  const method = regimeConfig?.method ?? "rolling";
  const lookback = Number(regimeConfig?.lookback ?? 20);
  const threshold = Number(regimeConfig?.threshold ?? 0);

  const tagRows = (rows: JsonRecord[]): JsonRecord[] => {
    const prices = rows.map((row) => Number(row.close ?? row.price ?? row.Close ?? row.Price ?? 0));
    const regimes = detectRegimes(prices, method, lookback, threshold);
    return rows.map((row, idx) => ({ ...row, __regime: regimes[idx] }));
  };

  return {
    train: tagRows(split.train),
    test: tagRows(split.test),
  };
}

/**
 * Regime detection per plans.md:
 * - rolling: rolling return threshold
 * - volatility: high/low vol regimes
 * - trend: trend-following regime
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
 * Volatility regime: classify based on rolling volatility vs average.
 */
function detectVolatilityRegimes(
  prices: number[],
  lookback: number,
  threshold: number,
): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");
  const actualThreshold = threshold || 1.5;

  // Calculate returns
  const returns = prices.map((p, i) => (i === 0 ? 0 : (p - prices[i - 1]) / prices[i - 1]));

  // Calculate rolling volatility
  const vols: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < lookback) {
      vols.push(0);
      continue;
    }
    const window = returns.slice(i - lookback, i);
    const mean = window.reduce((a, b) => a + b, 0) / lookback;
    const variance = window.reduce((a, r) => a + (r - mean) ** 2, 0) / lookback;
    vols.push(Math.sqrt(variance));
  }

  // Average volatility (excluding warmup)
  const validVols = vols.slice(lookback);
  const avgVol = validVols.reduce((a, b) => a + b, 0) / Math.max(validVols.length, 1);

  for (let i = lookback; i < prices.length; i++) {
    if (vols[i] > avgVol * actualThreshold) {
      // High vol = bear market typically
      regimes[i] = "bear";
    } else if (vols[i] < avgVol / actualThreshold) {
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
 */
function detectTrendRegimes(prices: number[], lookback: number): RegimeLabel[] {
  const regimes: RegimeLabel[] = new Array(prices.length).fill("sideways");

  for (let i = lookback; i < prices.length; i++) {
    const sma = prices.slice(i - lookback, i).reduce((a, b) => a + b, 0) / lookback;
    const current = prices[i];

    if (current > sma * 1.02) {
      regimes[i] = "bull";
    } else if (current < sma * 0.98) {
      regimes[i] = "bear";
    } else {
      regimes[i] = "sideways";
    }
  }

  return regimes;
}
