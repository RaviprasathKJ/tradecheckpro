import { describe, it, expect } from "vitest";
import { splitDataset, tagRegimes } from "../src/utils/regime.js";
import type { JsonRecord } from "../src/utils/dataset-loader.js";

describe("regime", () => {
  describe("splitDataset", () => {
    const testData: JsonRecord[] = Array.from({ length: 100 }, (_, i) => ({
      index: i,
      close: 100 + i,
    }));

    it("should split 70/30 by default", () => {
      const result = splitDataset(testData, 70);

      expect(result.train).toHaveLength(70);
      expect(result.test).toHaveLength(30);
    });

    it("should handle 50/50 split", () => {
      const result = splitDataset(testData, 50);

      expect(result.train).toHaveLength(50);
      expect(result.test).toHaveLength(50);
    });

    it("should handle edge case of 0% train", () => {
      const result = splitDataset(testData, 0);

      expect(result.train).toHaveLength(0);
      expect(result.test).toHaveLength(100);
    });

    it("should handle edge case of 100% train", () => {
      const result = splitDataset(testData, 100);

      expect(result.train).toHaveLength(100);
      expect(result.test).toHaveLength(0);
    });

    it("should clamp invalid ratios", () => {
      const resultNegative = splitDataset(testData, -10);
      expect(resultNegative.train).toHaveLength(0);

      const resultOver = splitDataset(testData, 150);
      expect(resultOver.train).toHaveLength(100);
    });
  });

  describe("tagRegimes", () => {
    it("should add __regime field to all rows", () => {
      const data: JsonRecord[] = Array.from({ length: 50 }, (_, i) => ({
        close: 100 + Math.sin(i / 5) * 10,
      }));
      const split = { train: data.slice(0, 30), test: data.slice(30) };

      const result = tagRegimes(split, { regime: "default" });

      expect(result.train.every((row) => "__regime" in row)).toBe(true);
      expect(result.test.every((row) => "__regime" in row)).toBe(true);
    });

    it("should detect bull regime on uptrend", () => {
      // Create strong uptrend data
      const data: JsonRecord[] = Array.from({ length: 50 }, (_, i) => ({
        close: 100 + i * 2, // Consistent uptrend
      }));
      const split = { train: data.slice(0, 30), test: data.slice(30) };

      const result = tagRegimes(split, { method: "rolling", lookback: 10, threshold: 0.02 });

      // After lookback period, should detect bull regime
      const testRegimes = result.test.map((row) => row.__regime);
      expect(testRegimes.filter((r) => r === "bull").length).toBeGreaterThan(0);
    });

    it("should detect bear regime on downtrend", () => {
      // Create strong downtrend data
      const data: JsonRecord[] = Array.from({ length: 50 }, (_, i) => ({
        close: 200 - i * 2, // Consistent downtrend
      }));
      const split = { train: data.slice(0, 30), test: data.slice(30) };

      const result = tagRegimes(split, { method: "rolling", lookback: 10, threshold: 0.02 });

      const testRegimes = result.test.map((row) => row.__regime);
      expect(testRegimes.filter((r) => r === "bear").length).toBeGreaterThan(0);
    });

    it("should use trend method when specified", () => {
      const data: JsonRecord[] = Array.from({ length: 50 }, (_, i) => ({
        close: 100 + i, // Uptrend
      }));
      const split = { train: data.slice(0, 30), test: data.slice(30) };

      const result = tagRegimes(split, { method: "trend", lookback: 10 });

      expect(result.train.every((row) => ["bull", "bear", "sideways"].includes(row.__regime as string))).toBe(true);
    });
  });
});
