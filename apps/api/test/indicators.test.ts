import { describe, it, expect } from "vitest";
import {
  calculateSMA,
  calculateEMA,
  calculateLogReturns,
  calculateReturns,
  calculateRSI,
  calculateRollingVolatility,
  calculateAllIndicators,
} from "../src/utils/indicators.js";

describe("indicators", () => {
  describe("calculateSMA", () => {
    it("should calculate simple moving average correctly", () => {
      const prices = [10, 11, 12, 13, 14, 15];
      const sma = calculateSMA(prices, 3);
      
      expect(sma[0]).toBeNaN();
      expect(sma[1]).toBeNaN();
      expect(sma[2]).toBeCloseTo(11, 5); // (10+11+12)/3
      expect(sma[3]).toBeCloseTo(12, 5); // (11+12+13)/3
      expect(sma[4]).toBeCloseTo(13, 5); // (12+13+14)/3
    });

    it("should handle empty array", () => {
      const sma = calculateSMA([], 3);
      expect(sma).toEqual([]);
    });
  });

  describe("calculateEMA", () => {
    it("should calculate exponential moving average correctly", () => {
      const prices = [10, 11, 12, 13, 14, 15];
      const ema = calculateEMA(prices, 3);
      
      // EMA should weight recent prices more heavily
      expect(ema[5]).toBeGreaterThan(ema[4]);
      // EMA should be defined for all points after warmup
      expect(ema[3]).not.toBeNaN();
    });

    it("should respond faster to price changes than SMA", () => {
      // After a price spike, EMA should be higher than SMA
      const prices = [10, 10, 10, 10, 20, 20]; // sudden jump
      const ema = calculateEMA(prices, 3);
      const sma = calculateSMA(prices, 3);
      
      // At the spike point, EMA should react faster
      expect(ema[4]).toBeGreaterThan(sma[4]);
    });

    it("should handle empty array", () => {
      const ema = calculateEMA([], 3);
      expect(ema).toEqual([]);
    });
  });

  describe("calculateLogReturns", () => {
    it("should calculate log returns using ln(Pt/Pt-1) formula", () => {
      const prices = [100, 110, 105, 120];
      const logReturns = calculateLogReturns(prices);
      
      expect(logReturns[0]).toBe(0); // First return is 0
      expect(logReturns[1]).toBeCloseTo(Math.log(110/100), 10);
      expect(logReturns[2]).toBeCloseTo(Math.log(105/110), 10);
      expect(logReturns[3]).toBeCloseTo(Math.log(120/105), 10);
    });

    it("should be time-additive", () => {
      // Log returns property: sum of log returns = total log return
      const prices = [100, 110, 120];
      const logReturns = calculateLogReturns(prices);
      
      const sumLogReturns = logReturns.slice(1).reduce((a, b) => a + b, 0);
      const totalLogReturn = Math.log(120/100);
      
      expect(sumLogReturns).toBeCloseTo(totalLogReturn, 10);
    });

    it("should handle empty array", () => {
      const logReturns = calculateLogReturns([]);
      expect(logReturns).toEqual([]);
    });
  });

  describe("calculateReturns", () => {
    it("should calculate percentage returns", () => {
      const prices = [100, 110, 105];
      const returns = calculateReturns(prices);
      
      expect(returns[0]).toBe(0);
      expect(returns[1]).toBeCloseTo(0.10, 10); // 10% gain
      expect(returns[2]).toBeCloseTo(-0.0454545, 5); // ~4.5% loss
    });
  });

  describe("calculateRSI", () => {
    it("should return 50 for insufficient data", () => {
      const prices = [100, 101, 102];
      const rsi = calculateRSI(prices, 14);
      
      expect(rsi[0]).toBe(50);
      expect(rsi[1]).toBe(50);
    });

    it("should return high RSI for uptrending prices", () => {
      // Create steadily increasing prices
      const prices = Array.from({ length: 20 }, (_, i) => 100 + i);
      const rsi = calculateRSI(prices, 14);
      
      expect(rsi[19]).toBeGreaterThan(70); // Overbought territory
    });

    it("should return low RSI for downtrending prices", () => {
      // Create steadily decreasing prices
      const prices = Array.from({ length: 20 }, (_, i) => 100 - i);
      const rsi = calculateRSI(prices, 14);
      
      expect(rsi[19]).toBeLessThan(30); // Oversold territory
    });
  });

  describe("calculateRollingVolatility", () => {
    it("should calculate annualized rolling volatility", () => {
      const prices = [100, 102, 98, 103, 97, 105, 95, 108];
      const vol = calculateRollingVolatility(prices, 3);
      
      // First few values should be NaN
      expect(vol[0]).toBeNaN();
      expect(vol[1]).toBeNaN();
      expect(vol[2]).toBeNaN();
      
      // Later values should be valid positive numbers
      expect(vol[5]).toBeGreaterThan(0);
    });

    it("should be higher for more volatile series", () => {
      const stablePrices = [100, 100.5, 100, 100.5, 100, 100.5];
      const volatilePrices = [100, 110, 90, 120, 80, 130];
      
      const stableVol = calculateRollingVolatility(stablePrices, 3);
      const volatileVol = calculateRollingVolatility(volatilePrices, 3);
      
      expect(volatileVol[5]).toBeGreaterThan(stableVol[5]);
    });
  });

  describe("calculateAllIndicators", () => {
    it("should calculate all indicators at once", () => {
      const prices = Array.from({ length: 30 }, (_, i) => 100 + Math.sin(i) * 10);
      const indicators = calculateAllIndicators(prices, {
        smaPeriod: 5,
        emaPeriod: 5,
        rsiPeriod: 14,
        volatilityPeriod: 10,
      });
      
      expect(indicators.prices).toEqual(prices);
      expect(indicators.sma.length).toBe(prices.length);
      expect(indicators.ema.length).toBe(prices.length);
      expect(indicators.rsi.length).toBe(prices.length);
      expect(indicators.logReturns.length).toBe(prices.length);
      expect(indicators.returns.length).toBe(prices.length);
      expect(indicators.rollingVolatility.length).toBe(prices.length);
    });
  });
});
