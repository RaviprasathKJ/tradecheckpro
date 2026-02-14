/**
 * Technical Indicators Utility Module
 * Per research paper Section V.A - Data Preprocessing
 * 
 * Technical features: SMA, EMA, RSI, rolling volatility, log-returns
 */

/**
 * Calculate Simple Moving Average (SMA).
 * @param prices - Array of price values
 * @param period - Lookback period
 * @returns Array of SMA values (NaN for periods with insufficient data)
 */
export function calculateSMA(prices: number[], period: number): number[] {
  const sma: number[] = new Array(prices.length).fill(NaN);
  
  for (let i = period - 1; i < prices.length; i++) {
    const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    sma[i] = sum / period;
  }
  
  return sma;
}

/**
 * Calculate Exponential Moving Average (EMA).
 * Per research paper Section V.A.
 * 
 * Formula: EMA_t = Price_t * k + EMA_(t-1) * (1 - k)
 * where k = 2 / (period + 1)
 * 
 * @param prices - Array of price values
 * @param period - Lookback period for smoothing factor
 * @returns Array of EMA values
 */
export function calculateEMA(prices: number[], period: number): number[] {
  if (prices.length === 0) return [];
  
  const ema: number[] = new Array(prices.length).fill(NaN);
  const k = 2 / (period + 1); // Smoothing factor
  
  // Initialize EMA with first price
  ema[0] = prices[0];
  
  // Calculate EMA for remaining prices
  for (let i = 1; i < prices.length; i++) {
    ema[i] = prices[i] * k + ema[i - 1] * (1 - k);
  }
  
  // Mark initial warmup period as NaN for consistency with other indicators
  for (let i = 0; i < Math.min(period - 1, prices.length); i++) {
    ema[i] = NaN;
  }
  
  return ema;
}

/**
 * Calculate Log-Returns per research paper formula.
 * 
 * Formula: r_t = ln(P_t / P_(t-1))
 * 
 * Log-returns are preferred in quantitative finance because:
 * - They are time-additive (sum of log returns = log return over period)
 * - They are symmetric for gains and losses
 * - They approximate percentage returns for small changes
 * 
 * @param prices - Array of price values
 * @returns Array of log-returns (first element is 0)
 */
export function calculateLogReturns(prices: number[]): number[] {
  if (prices.length === 0) return [];
  
  const logReturns: number[] = new Array(prices.length).fill(0);
  
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0 && prices[i] > 0) {
      logReturns[i] = Math.log(prices[i] / prices[i - 1]);
    }
  }
  
  return logReturns;
}

/**
 * Calculate simple percentage returns.
 * Formula: r_t = (P_t - P_(t-1)) / P_(t-1)
 * 
 * @param prices - Array of price values
 * @returns Array of percentage returns (first element is 0)
 */
export function calculateReturns(prices: number[]): number[] {
  if (prices.length === 0) return [];
  
  const returns: number[] = new Array(prices.length).fill(0);
  
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] !== 0) {
      returns[i] = (prices[i] - prices[i - 1]) / prices[i - 1];
    }
  }
  
  return returns;
}

/**
 * Calculate Relative Strength Index (RSI).
 * @param prices - Array of price values
 * @param period - Lookback period (default: 14)
 * @returns Array of RSI values (0-100 scale)
 */
export function calculateRSI(prices: number[], period: number = 14): number[] {
  const rsi: number[] = new Array(prices.length).fill(50);
  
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

  // Subsequent values using smoothed averages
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

/**
 * Calculate Rolling Volatility (annualized standard deviation of returns).
 * @param prices - Array of price values
 * @param period - Lookback period
 * @returns Array of annualized volatility values
 */
export function calculateRollingVolatility(prices: number[], period: number): number[] {
  const returns = calculateReturns(prices);
  const volatility: number[] = new Array(prices.length).fill(NaN);
  
  for (let i = period; i < prices.length; i++) {
    const windowReturns = returns.slice(i - period, i);
    const std = standardDeviation(windowReturns);
    volatility[i] = std * Math.sqrt(252); // Annualize (assuming daily data)
  }
  
  return volatility;
}

/**
 * Calculate standard deviation of an array.
 */
export function standardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Calculate mean of an array.
 */
export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Calculate all technical indicators for a price series.
 * Per research paper Section V.A - Data Preprocessing.
 * 
 * @param prices - Array of price values
 * @param config - Configuration for indicator periods
 * @returns Object containing all calculated indicators
 */
export interface IndicatorConfig {
  smaPeriod?: number;
  emaPeriod?: number;
  rsiPeriod?: number;
  volatilityPeriod?: number;
}

export interface TechnicalIndicators {
  prices: number[];
  sma: number[];
  ema: number[];
  rsi: number[];
  logReturns: number[];
  returns: number[];
  rollingVolatility: number[];
}

export function calculateAllIndicators(
  prices: number[], 
  config: IndicatorConfig = {}
): TechnicalIndicators {
  const {
    smaPeriod = 20,
    emaPeriod = 20,
    rsiPeriod = 14,
    volatilityPeriod = 20,
  } = config;
  
  return {
    prices,
    sma: calculateSMA(prices, smaPeriod),
    ema: calculateEMA(prices, emaPeriod),
    rsi: calculateRSI(prices, rsiPeriod),
    logReturns: calculateLogReturns(prices),
    returns: calculateReturns(prices),
    rollingVolatility: calculateRollingVolatility(prices, volatilityPeriod),
  };
}
