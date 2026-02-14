import { describe, it, expect } from "vitest";
import { applyFriction, computeMetrics, calculateMaxDrawdown, computeSurvivabilityMetric } from "../src/utils/metrics.js";
import type { EquityPoint, TradeRecord } from "../src/strategies/index.js";

describe("metrics", () => {
  describe("applyFriction", () => {
    const baseEquityCurve: EquityPoint[] = [
      { t: 0, equity: 100000 },
      { t: 1, equity: 101000 },
      { t: 2, equity: 100500 },
      { t: 3, equity: 102000 },
    ];

    it("should return unchanged curve when no friction", () => {
      const result = applyFriction(baseEquityCurve, undefined);
      expect(result).toEqual(baseEquityCurve);
    });

    it("should return unchanged curve when friction is zero", () => {
      const result = applyFriction(baseEquityCurve, { slippage: 0, commission: 0 });
      expect(result).toEqual(baseEquityCurve);
    });

    it("should reduce equity with slippage", () => {
      const result = applyFriction(baseEquityCurve, { slippage: 1, commission: 0 }); // 1%

      // First point unchanged
      expect(result[0].equity).toBe(100000);
      
      // Second point: delta = 1000, slippage = 1000 * 0.01 = 10
      expect(result[1].equity).toBeLessThan(101000);
    });

    it("should reduce equity with commission", () => {
      // Commission is now percentage-based (0.05% = 0.0005)
      const result = applyFriction(baseEquityCurve, { slippage: 0, commission: 0.05 });

      expect(result[0].equity).toBe(100000);
      // With percentage-based friction, equity should be reduced
      expect(result[1].equity).toBeLessThan(101000);
      expect(result[2].equity).toBeLessThan(100500);
    });
  });

  describe("computeMetrics", () => {
    // Create a simple profitable equity curve
    const profitableCurve: EquityPoint[] = Array.from({ length: 252 }, (_, i) => ({
      t: i,
      equity: 100000 * (1 + i * 0.001), // 0.1% daily growth
    }));

    const profitableTrades: TradeRecord[] = [
      { entryIndex: 0, exitIndex: 10, pnl: 500, holdingPeriod: 10 },
      { entryIndex: 15, exitIndex: 25, pnl: 300, holdingPeriod: 10 },
      { entryIndex: 30, exitIndex: 40, pnl: -200, holdingPeriod: 10 },
      { entryIndex: 45, exitIndex: 55, pnl: 400, holdingPeriod: 10 },
    ];

    it("should calculate positive Sharpe for profitable strategy", () => {
      const metrics = computeMetrics(profitableCurve, profitableTrades);

      expect(metrics.sharpe).toBeGreaterThan(0);
    });

    it("should calculate positive total return", () => {
      const metrics = computeMetrics(profitableCurve, profitableTrades);

      expect(metrics.totalReturn).toBeGreaterThan(0);
    });

    it("should calculate win rate correctly", () => {
      const metrics = computeMetrics(profitableCurve, profitableTrades);

      // 3 winners out of 4 trades = 75%
      expect(metrics.winRate).toBe(0.75);
    });

    it("should calculate total trades", () => {
      const metrics = computeMetrics(profitableCurve, profitableTrades);

      expect(metrics.totalTrades).toBe(4);
    });

    it("should calculate average trade duration", () => {
      const metrics = computeMetrics(profitableCurve, profitableTrades);

      // All trades have holdingPeriod of 10
      expect(metrics.avgTradeDuration).toBe(10);
    });

    it("should handle empty equity curve", () => {
      const metrics = computeMetrics([], []);

      expect(metrics.sharpe).toBe(0);
      expect(metrics.totalReturn).toBe(0);
      expect(metrics.survivability).toBe(1);
    });

    it("should handle single point equity curve", () => {
      const metrics = computeMetrics([{ t: 0, equity: 100000 }], []);

      expect(metrics.sharpe).toBe(0);
      expect(metrics.totalReturn).toBe(0);
    });
  });

  describe("calculateMaxDrawdown", () => {
    it("should return 0 for monotonically increasing equity", () => {
      const curve: EquityPoint[] = [
        { t: 0, equity: 100 },
        { t: 1, equity: 110 },
        { t: 2, equity: 120 },
      ];

      expect(calculateMaxDrawdown(curve)).toBe(0);
    });

    it("should calculate correct drawdown", () => {
      const curve: EquityPoint[] = [
        { t: 0, equity: 100 },
        { t: 1, equity: 120 }, // Peak
        { t: 2, equity: 90 }, // Drawdown of (90-120)/120 = -25%
        { t: 3, equity: 110 },
      ];

      expect(calculateMaxDrawdown(curve)).toBeCloseTo(-0.25, 2);
    });

    it("should find the maximum drawdown", () => {
      const curve: EquityPoint[] = [
        { t: 0, equity: 100 },
        { t: 1, equity: 110 }, // Peak 1
        { t: 2, equity: 100 }, // -9.09%
        { t: 3, equity: 130 }, // Peak 2
        { t: 4, equity: 91 }, // -30%
        { t: 5, equity: 120 },
      ];

      expect(calculateMaxDrawdown(curve)).toBeCloseTo(-0.3, 2);
    });
  });

  describe("computeSurvivabilityMetric", () => {
    it("should return 1 when equity never drops below threshold", () => {
      const curve: EquityPoint[] = Array.from({ length: 100 }, (_, i) => ({
        t: i,
        equity: 100000 + i * 100,
      }));

      expect(computeSurvivabilityMetric(curve)).toBe(1);
    });

    it("should return less than 1 when equity drops below threshold", () => {
      const curve: EquityPoint[] = [
        { t: 0, equity: 100000 },
        { t: 1, equity: 60000 },
        { t: 2, equity: 40000 }, // Below 50% threshold
        { t: 3, equity: 45000 }, // Below 50% threshold
        { t: 4, equity: 55000 },
      ];

      // 2 out of 5 points below threshold
      expect(computeSurvivabilityMetric(curve)).toBe(0.6);
    });

    it("should use custom threshold", () => {
      const curve: EquityPoint[] = [
        { t: 0, equity: 100000 },
        { t: 1, equity: 75000 }, // Above 70% threshold
        { t: 2, equity: 65000 }, // Below 70% threshold
        { t: 3, equity: 80000 },
      ];

      // With 70% threshold, 1 out of 4 below
      expect(computeSurvivabilityMetric(curve, 0.7)).toBe(0.75);
    });

    it("should handle empty curve", () => {
      expect(computeSurvivabilityMetric([])).toBe(1);
    });
  });
});
