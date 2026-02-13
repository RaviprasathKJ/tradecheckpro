import * as XLSX from "xlsx";
import { FileType } from "@/store/wizardStore";

export interface ParseResult {
  data: Record<string, unknown>[];
  columns: string[];
  rowCount: number;
  columnCount: number;
}

/**
 * Detect file type from file extension and MIME type
 */
export function detectFileType(file: File): FileType {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "csv" || file.type === "text/csv") {
    return "csv";
  }

  if (
    extension === "xlsx" ||
    extension === "xls" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    file.type === "application/vnd.ms-excel"
  ) {
    return "xlsx";
  }

  if (extension === "json" || file.type === "application/json") {
    return "json";
  }

  return null;
}

/**
 * Parse CSV file content
 */
async function parseCSV(file: File): Promise<ParseResult> {
  const text = await file.text();
  const trimmed = text.trim();
  
  if (trimmed.length === 0) {
    throw new Error("CSV file is empty");
  }
  
  const lines = trimmed.split("\n");

  // Parse header row
  const columns = parseCSVLine(lines[0]);

  // Parse data rows
  const data: Record<string, unknown>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && values[0] === ""))
      continue;

    const row: Record<string, unknown> = {};
    columns.forEach((col, index) => {
      const value = values[index] ?? "";
      row[col] = parseValue(value);
    });
    data.push(row);
  }

  return {
    data,
    columns,
    rowCount: data.length,
    columnCount: columns.length,
  };
}

/**
 * Parse a single CSV line, handling quoted values
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

/**
 * Parse Excel file content
 */
async function parseExcel(file: File): Promise<ParseResult> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array" });

  // Get the first sheet
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("Excel file has no sheets");
  }

  const worksheet = workbook.Sheets[sheetName];

  // Convert to JSON with header row
  const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    worksheet,
    {
      defval: "",
    },
  );

  if (jsonData.length === 0) {
    throw new Error("Excel sheet is empty");
  }

  // Extract columns from first row
  const columns = Object.keys(jsonData[0]);

  return {
    data: jsonData,
    columns,
    rowCount: jsonData.length,
    columnCount: columns.length,
  };
}

/**
 * Parse JSON file content
 */
async function parseJSON(file: File): Promise<ParseResult> {
  const text = await file.text();
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON format");
  }

  // Handle array of objects
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      throw new Error("JSON array is empty");
    }

    const firstItem = parsed[0];
    if (typeof firstItem !== "object" || firstItem === null) {
      throw new Error("JSON array must contain objects");
    }

    const columns = Object.keys(firstItem);
    const data = parsed as Record<string, unknown>[];

    return {
      data,
      columns,
      rowCount: data.length,
      columnCount: columns.length,
    };
  }

  // Handle object with data array property
  if (typeof parsed === "object" && parsed !== null) {
    const obj = parsed as Record<string, unknown>;

    // Look for common data array property names
    const dataKey = ["data", "rows", "records", "items"].find((key) =>
      Array.isArray(obj[key]),
    );

    if (dataKey && Array.isArray(obj[dataKey])) {
      const dataArray = obj[dataKey] as Record<string, unknown>[];

      if (dataArray.length === 0) {
        throw new Error("JSON data array is empty");
      }

      const columns = Object.keys(dataArray[0]);

      return {
        data: dataArray,
        columns,
        rowCount: dataArray.length,
        columnCount: columns.length,
      };
    }
  }

  throw new Error("JSON must be an array of objects or contain a data array");
}

/**
 * Parse string value to appropriate type
 */
function parseValue(value: string): unknown {
  // Empty string
  if (value === "") return "";

  // Boolean
  if (value.toLowerCase() === "true") return true;
  if (value.toLowerCase() === "false") return false;

  // Number
  const num = Number(value);
  if (!isNaN(num) && value !== "") return num;

  // Date (ISO format)
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const date = new Date(value);
    if (!isNaN(date.getTime())) return date.toISOString();
  }

  // String
  return value;
}

/**
 * Main parse function - detects file type and parses accordingly
 */
export async function parseFile(
  file: File,
): Promise<ParseResult & { fileType: FileType }> {
  const fileType = detectFileType(file);

  if (!fileType) {
    throw new Error(
      "Unsupported file type. Please upload CSV, Excel, or JSON files.",
    );
  }

  let result: ParseResult;

  switch (fileType) {
    case "csv":
      result = await parseCSV(file);
      break;
    case "xlsx":
      result = await parseExcel(file);
      break;
    case "json":
      result = await parseJSON(file);
      break;
    default:
      throw new Error("Unsupported file type");
  }

  return {
    ...result,
    fileType,
  };
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
