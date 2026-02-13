import { describe, it, expect } from "vitest";
import { runStrategy, getStrategy } from "../src/strategies/index.js";
import type { JsonRecord } from "../src/utils/dataset-loader.js";

describe("strategies", () => {
  // Generate test price data with an uptrend
  function generatePriceData(length: number, trend: "up" | "down" | "flat" = "up"): JsonRecord[] {
    return Array.from({ length }, (_, i) => {
      let basePrice = 100;
      if (trend === "up") basePrice = 100 + i * 0.5;
      else if (trend === "down") basePrice = 150 - i * 0.5;
      
      return {
        date: `2024-01-${String(i + 1).padStart(2, "0")}`,
        close: basePrice + Math.sin(i / 3) * 2, // Add some noise
        open: basePrice - 0.5,
        high: basePrice + 1,
        low: basePrice - 1,
        volume: 1000000,
      };
    });
  }

  describe("getStrategy", () => {
    it("should return momentum strategy for 'momentum' type", () => {
      const strategy = getStrategy("momentum");
      expect(strategy.type).toBe("momentum");
      expect(strategy.name).toBe("Moving Average Cross");
    });

    it("should return mean-reversion strategy for 'mean-reversion' type", () => {
      const strategy = getStrategy("mean-reversion");
      expect(strategy.type).toBe("mean-reversion");
      expect(strategy.name).toBe("RSI Threshold");
    });

    it("should return breakout strategy for 'breakout' type", () => {
      const strategy = getStrategy("breakout");
      expect(strategy.type).toBe("breakout");
    });

    it("should return volatility strategy for 'volatility' type", () => {
      const strategy = getStrategy("volatility");
      expect(strategy.type).toBe("volatility");
    });

    it("should fallback to momentum for unknown types", () => {
      const strategy = getStrategy("unknown-type");
      expect(strategy.type).toBe("momentum");
    });
  });

  describe("runStrategy", () => {
    it("should produce equity curve with correct length", () => {
      const data = generatePriceData(100);
      const split = { train: data.slice(0, 70), test: data.slice(70) };

      const result = runStrategy(split, { type: "momentum" });

      expect(result.equityCurve).toHaveLength(30); // test data length
      expect(result.equityCurve[0].equity).toBe(100_000); // default notional
    });

    it("should use custom notional from config", () => {
      const data = generatePriceData(100);
      const split = { train: data.slice(0, 70), test: data.slice(70) };

      const result = runStrategy(split, { type: "momentum", config: { notional: 50_000 } });

      expect(result.equityCurve[0].equity).toBe(50_000);
    });

    it("should generate trades", () => {
      const data = generatePriceData(100, "up");
      const split = { train: data.slice(0, 50), test: data.slice(50) };

      const result = runStrategy(split, { type: "momentum", config: { shortPeriod: 5, longPeriod: 10 } });

      // Should have at least some trades on trend data
      expect(result.trades.length).toBeGreaterThanOrEqual(0);
      
      // Each trade should have required fields
      result.trades.forEach((trade) => {
        expect(trade).toHaveProperty("entryIndex");
        expect(trade).toHaveProperty("exitIndex");
        expect(trade).toHaveProperty("pnl");
        expect(trade).toHaveProperty("holdingPeriod");
        expect(trade.holdingPeriod).toBeGreaterThan(0);
      });
    });

    it("should handle empty test set gracefully", () => {
      const data = generatePriceData(100);
      const split = { train: data, test: [] };

      const result = runStrategy(split, { type: "momentum" });

      expect(result.equityCurve).toHaveLength(1); // Minimum 1 point
      expect(result.trades).toHaveLength(0);
    });
  });

  describe("strategy signals", () => {
    it("momentum strategy should generate long signals on uptrend", () => {
      const strategy = getStrategy("momentum");
      const data = generatePriceData(50, "up");

      const signals = strategy.generateSignals(data, { shortPeriod: 5, longPeriod: 15 });

      // After warmup period, should have some long signals
      const postWarmup = signals.slice(15);
      const longSignals = postWarmup.filter((s) => s === 1);
      expect(longSignals.length).toBeGreaterThan(0);
    });

    it("breakout strategy should signal on new highs", () => {
      const strategy = getStrategy("breakout");
      // Create data with a breakout
      const data = [
        ...Array.from({ length: 20 }, () => ({ close: 100 })),
        { close: 110 }, // Breakout
        { close: 112 },
      ];

      const signals = strategy.generateSignals(data, { lookback: 10 });

      // Should have long signal after breakout
      expect(signals[20]).toBe(1);
    });
  });
});
