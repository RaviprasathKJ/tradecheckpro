import { parseFile } from "@/lib/fileParser";
import { describe, it, expect } from "vitest";

describe("File Upload Tests", () => {
  it("should parse a valid CSV file", async () => {
    const csvContent = "name,age\nAlice,30\nBob,25";
    const file = new File([csvContent], "test.csv", { type: "text/csv" });
    const result = await parseFile(file);
    
    expect(result.fileType).toBe("csv");
    expect(result.rowCount).toBe(2);
    expect(result.columnCount).toBe(2);
    expect(result.columns).toEqual(["name", "age"]);
    expect(result.data).toEqual([
      { name: "Alice", age: 30 },
      { name: "Bob", age: 25 },
    ]);
  });

  it("should parse a valid JSON file", async () => {
    const jsonContent = JSON.stringify([
      { name: "Alice", age: 30 },
      { name: "Bob", age: 25 },
    ]);
    const file = new File([jsonContent], "test.json", {
      type: "application/json",
    });
    const result = await parseFile(file);
    
    expect(result.fileType).toBe("json");
    expect(result.rowCount).toBe(2);
    expect(result.columnCount).toBe(2);
    expect(result.columns).toEqual(["name", "age"]);
    expect(result.data).toEqual([
      { name: "Alice", age: 30 },
      { name: "Bob", age: 25 },
    ]);
  });

  it("should parse JSON with nested data property", async () => {
    const jsonContent = JSON.stringify({
      meta: { source: "test" },
      data: [
        { name: "Alice", age: 30 },
        { name: "Bob", age: 25 },
      ],
    });
    const file = new File([jsonContent], "test.json", {
      type: "application/json",
    });
    const result = await parseFile(file);
    
    expect(result.fileType).toBe("json");
    expect(result.rowCount).toBe(2);
    expect(result.data).toEqual([
      { name: "Alice", age: 30 },
      { name: "Bob", age: 25 },
    ]);
  });

  it("should handle unsupported file types", async () => {
    const txtContent = "Just some text";
    const file = new File([txtContent], "test.txt", { type: "text/plain" });
    await expect(parseFile(file)).rejects.toThrow("Unsupported file type");
  });

  it("should handle empty CSV files", async () => {
    const file = new File([""], "empty.csv", { type: "text/csv" });
    await expect(parseFile(file)).rejects.toThrow("CSV file is empty");
  });

  it("should handle empty JSON arrays", async () => {
    const file = new File(["[]"], "empty.json", { type: "application/json" });
    await expect(parseFile(file)).rejects.toThrow("JSON array is empty");
  });

  it("should handle CSV with quoted values", async () => {
    const csvContent = 'name,description\nAlice,"Hello, World"\nBob,"Test ""quoted"" value"';
    const file = new File([csvContent], "test.csv", { type: "text/csv" });
    const result = await parseFile(file);
    
    expect(result.data).toEqual([
      { name: "Alice", description: "Hello, World" },
      { name: "Bob", description: 'Test "quoted" value' },
    ]);
  });

  it("should parse numbers in CSV", async () => {
    const csvContent = "item,price,quantity\nApple,1.99,10\nBanana,0.50,25";
    const file = new File([csvContent], "test.csv", { type: "text/csv" });
    const result = await parseFile(file);
    
    expect(result.data).toEqual([
      { item: "Apple", price: 1.99, quantity: 10 },
      { item: "Banana", price: 0.50, quantity: 25 },
    ]);
  });
});
