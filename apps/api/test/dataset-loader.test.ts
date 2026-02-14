import { describe, it, expect, beforeEach } from "vitest";
import { loadDataset } from "../src/utils/dataset-loader.js";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { utils, write } from "xlsx";

describe("dataset-loader", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "dataset-loader-test-"));
  });

  describe("loadDataset - JSON", () => {
    it("should load a JSON array of objects", async () => {
      const data = [
        { date: "2024-01-01", close: 100, volume: 1000 },
        { date: "2024-01-02", close: 102, volume: 1100 },
        { date: "2024-01-03", close: 101, volume: 900 },
      ];
      const filePath = path.join(tempDir, "test.json");
      await fs.writeFile(filePath, JSON.stringify(data));

      const result = await loadDataset(filePath, "json");

      expect(result.rows).toHaveLength(3);
      expect(result.columns).toEqual(["date", "close", "volume"]);
      expect(result.rows[0]).toEqual({ date: "2024-01-01", close: 100, volume: 1000 });
    });

    it("should throw for non-array JSON", async () => {
      const data = { key: "value" };
      const filePath = path.join(tempDir, "test.json");
      await fs.writeFile(filePath, JSON.stringify(data));

      await expect(loadDataset(filePath, "json")).rejects.toThrow("JSON uploads must be arrays of objects");
    });

    it("should handle empty JSON array", async () => {
      const filePath = path.join(tempDir, "test.json");
      await fs.writeFile(filePath, "[]");

      const result = await loadDataset(filePath, "json");

      expect(result.rows).toHaveLength(0);
      expect(result.columns).toEqual([]);
    });
  });

  describe("loadDataset - CSV", () => {
    it("should stream parse a CSV file", async () => {
      const csv = `date,close,volume
2024-01-01,100,1000
2024-01-02,102,1100
2024-01-03,101,900`;
      const filePath = path.join(tempDir, "test.csv");
      await fs.writeFile(filePath, csv);

      const result = await loadDataset(filePath, "csv");

      expect(result.rows).toHaveLength(3);
      expect(result.columns).toEqual(["date", "close", "volume"]);
      expect(result.rows[0]).toEqual({ date: "2024-01-01", close: "100", volume: "1000" });
    });

    it("should handle CSV with quoted fields", async () => {
      const csv = `name,description,value
"Test Item","A ""quoted"" description",100
"Another","Simple description",200`;
      const filePath = path.join(tempDir, "test.csv");
      await fs.writeFile(filePath, csv);

      const result = await loadDataset(filePath, "csv");

      expect(result.rows).toHaveLength(2);
      expect(result.rows[0].name).toBe("Test Item");
      expect(result.rows[0].description).toBe('A "quoted" description');
    });

    it("should detect file type from extension", async () => {
      const csv = `col1,col2\na,b`;
      const filePath = path.join(tempDir, "test.csv");
      await fs.writeFile(filePath, csv);

      // Pass null for fileType to test extension detection
      const result = await loadDataset(filePath, null);

      expect(result.columns).toEqual(["col1", "col2"]);
    });

    it("should handle large CSV files efficiently", async () => {
      // Create a larger CSV
      const header = "date,open,high,low,close,volume";
      const rows = Array.from({ length: 1000 }, (_, i) => 
        `2024-01-${String((i % 28) + 1).padStart(2, "0")},100,105,95,102,${1000000 + i}`
      );
      const csv = [header, ...rows].join("\n");
      const filePath = path.join(tempDir, "large.csv");
      await fs.writeFile(filePath, csv);

      const result = await loadDataset(filePath, "csv");

      expect(result.rows).toHaveLength(1000);
      expect(result.columns).toEqual(["date", "open", "high", "low", "close", "volume"]);
    });
  });

  describe("loadDataset - XLSX", () => {
    it("should load an Excel file", async () => {
      // Create a test Excel file
      const data = [
        ["date", "close", "volume"],
        ["2024-01-01", 100, 1000],
        ["2024-01-02", 102, 1100],
        ["2024-01-03", 101, 900],
      ];
      const ws = utils.aoa_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Sheet1");
      
      const filePath = path.join(tempDir, "test.xlsx");
      const buffer = write(wb, { type: "buffer", bookType: "xlsx" });
      await fs.writeFile(filePath, buffer);

      const result = await loadDataset(filePath, "xlsx");

      expect(result.rows).toHaveLength(3);
      expect(result.columns).toEqual(["date", "close", "volume"]);
      expect(result.rows[0].close).toBe(100);
    });

    it("should handle Excel with multiple sheets (uses first)", async () => {
      const ws1 = utils.aoa_to_sheet([["col1"], ["val1"]]);
      const ws2 = utils.aoa_to_sheet([["col2"], ["val2"]]);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws1, "First");
      utils.book_append_sheet(wb, ws2, "Second");
      
      const filePath = path.join(tempDir, "multi.xlsx");
      const buffer = write(wb, { type: "buffer", bookType: "xlsx" });
      await fs.writeFile(filePath, buffer);

      const result = await loadDataset(filePath, "xlsx");

      expect(result.columns).toEqual(["col1"]);
    });

    it("should handle empty Excel file", async () => {
      const ws = utils.aoa_to_sheet([]);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Empty");
      
      const filePath = path.join(tempDir, "empty.xlsx");
      const buffer = write(wb, { type: "buffer", bookType: "xlsx" });
      await fs.writeFile(filePath, buffer);

      const result = await loadDataset(filePath, "xlsx");

      expect(result.rows).toHaveLength(0);
      expect(result.columns).toEqual([]);
    });
  });

  describe("loadDataset - unsupported types", () => {
    it("should throw for unsupported file types", async () => {
      const filePath = path.join(tempDir, "test.txt");
      await fs.writeFile(filePath, "some text");

      await expect(loadDataset(filePath, "txt")).rejects.toThrow("Unsupported file type");
    });
  });
});
