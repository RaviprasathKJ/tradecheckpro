import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { createReadStream } from "node:fs";
import { parse as parseCsv } from "csv-parse";
import { read, utils } from "xlsx";

export type JsonRecord = Record<string, unknown>;

export interface ParsedDataset {
  rows: JsonRecord[];
  columns: string[];
}

/**
 * Load a dataset from disk supporting JSON, CSV (streaming), and XLSX.
 * For large CSVs this streams rows incrementally to avoid loading the full file into memory.
 */
export async function loadDataset(
  storagePath: string,
  fileType: string | null,
): Promise<ParsedDataset> {
  const ext = (fileType ?? path.extname(storagePath).slice(1)).toLowerCase();

  switch (ext) {
    case "json":
      return loadJsonDataset(storagePath);
    case "csv":
      return loadCsvDataset(storagePath);
    case "xlsx":
    case "xls":
      return loadXlsxDataset(storagePath);
    default:
      throw new Error(`Unsupported file type for worker pipeline: ${ext}`);
  }
}

async function loadJsonDataset(storagePath: string): Promise<ParsedDataset> {
  const content = await fsp.readFile(storagePath, "utf-8");
  const parsed = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error("JSON uploads must be arrays of objects");
  }

  const rows = parsed as JsonRecord[];
  const columns = rows.length ? Object.keys(rows[0]) : [];

  return { rows, columns };
}

/**
 * Stream-parse a CSV file. Reads row by row without buffering the entire file.
 */
function loadCsvDataset(storagePath: string): Promise<ParsedDataset> {
  return new Promise((resolve, reject) => {
    const rows: JsonRecord[] = [];
    let columns: string[] = [];

    const stream = createReadStream(storagePath, { encoding: "utf-8" });

    const parser = parseCsv({
      columns: true, // Use first row as header; parser emits objects
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });

    stream.pipe(parser);

    parser.on("readable", () => {
      let record: JsonRecord | null;
      while ((record = parser.read()) !== null) {
        if (columns.length === 0) {
          columns = Object.keys(record);
        }
        rows.push(record);
      }
    });

    parser.on("error", (err) => {
      reject(new Error(`Failed to parse CSV: ${err.message}`));
    });

    parser.on("end", () => {
      resolve({ rows, columns });
    });
  });
}

/**
 * Load an Excel workbook from disk. xlsx lib requires full buffer, but we
 * only keep parsed rows in memory once converted.
 */
async function loadXlsxDataset(storagePath: string): Promise<ParsedDataset> {
  const buffer = await fsp.readFile(storagePath);
  const workbook = read(buffer, { cellDates: true, cellNF: false });

  const [firstSheetName] = workbook.SheetNames;
  if (!firstSheetName) {
    throw new Error("Excel workbook has no sheets");
  }

  const sheet = workbook.Sheets[firstSheetName];
  // sheet_to_json with header:1 returns array-of-arrays; we want objects
  const rawRows = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
  });

  if (rawRows.length < 1) {
    return { rows: [], columns: [] };
  }

  const headerRow = rawRows[0] as unknown[];
  const columns = normalizeColumns(headerRow);

  const rows: JsonRecord[] = [];
  for (let i = 1; i < rawRows.length; i++) {
    const rowArray = rawRows[i] as unknown[];
    if (isRowEmpty(rowArray)) continue;

    const record: JsonRecord = {};
    for (let c = 0; c < columns.length; c++) {
      record[columns[c]] = rowArray[c] ?? null;
    }
    rows.push(record);
  }

  return { rows, columns };
}

function normalizeColumns(values: unknown[]): string[] {
  const seen = new Set<string>();
  return values.map((value, index) => {
    const raw = stringifyValue(value).trim();
    const baseName = raw.length > 0 ? raw : `column_${index + 1}`;
    if (!seen.has(baseName)) {
      seen.add(baseName);
      return baseName;
    }
    let suffix = 2;
    let candidate = `${baseName}_${suffix}`;
    while (seen.has(candidate)) {
      suffix += 1;
      candidate = `${baseName}_${suffix}`;
    }
    seen.add(candidate);
    return candidate;
  });
}

function isRowEmpty(row: unknown[]): boolean {
  return row.every((cell) => {
    if (cell === null || cell === undefined) return true;
    if (typeof cell === "string") return cell.trim().length === 0;
    return false;
  });
}

function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}
