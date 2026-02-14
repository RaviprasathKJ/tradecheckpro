import path from "node:path";
import type { Express } from "express";
import { parse as parseCsv } from "csv-parse";
import { read, utils } from "xlsx";

const MIME_TYPE_MAP: Record<string, SupportedFileType> = {
  "text/csv": "csv",
  "application/csv": "csv",
  "application/vnd.ms-excel": "xlsx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/json": "json",
  "text/json": "json",
};

export const SUPPORTED_FILE_TYPES = ["csv", "xlsx", "json"] as const;

export type SupportedFileType = (typeof SUPPORTED_FILE_TYPES)[number];

export interface UploadMetadata {
  columns: string[];
  rowCount: number;
  columnCount: number;
  fileType: SupportedFileType;
}

export async function extractUploadMetadata(file: Express.Multer.File): Promise<UploadMetadata> {
  const fileType = detectFileType(file);

  let baseMetadata: Omit<UploadMetadata, "fileType">;
  switch (fileType) {
    case "csv":
      baseMetadata = await parseCsvFile(file.buffer);
      break;
    case "xlsx":
      baseMetadata = parseXlsx(file.buffer);
      break;
    case "json":
      baseMetadata = parseJson(file.buffer);
      break;
    default: {
      const exhaustiveCheck: never = fileType;
      throw new Error(`Unsupported file type: ${exhaustiveCheck}`);
    }
  }

  return {
    ...baseMetadata,
    fileType,
  };
}

function detectFileType(file: Express.Multer.File): SupportedFileType {
  const extension = path.extname(file.originalname || "").toLowerCase();
  if (extension === ".csv") return "csv";
  if (extension === ".xls" || extension === ".xlsx") return "xlsx";
  if (extension === ".json") return "json";

  const mapped = MIME_TYPE_MAP[file.mimetype];
  if (mapped) {
    return mapped;
  }

  throw new Error("Unsupported file type. Allowed formats: CSV, Excel, JSON");
}

function parseCsvFile(buffer: Buffer): Promise<Omit<UploadMetadata, "fileType">> {
  return new Promise((resolve, reject) => {
    const parser = parseCsv({
      skip_empty_lines: true,
      from_line: 1,
    });

    const rows: unknown[][] = [];

    parser.on("readable", () => {
      let record;
      while ((record = parser.read()) !== null) {
        rows.push(record);
      }
    });

    parser.on("error", (err) => {
      reject(new Error(`Failed to parse CSV: ${err.message}`));
    });

    parser.on("end", () => {
      if (!rows.length || !Array.isArray(rows[0])) {
        reject(new Error("CSV file must include a header row"));
        return;
      }

      const headerRow = rows[0];
      const columns = normalizeColumns(headerRow);
      const rowCount = Math.max(rows.length - 1, 0);

      resolve({
        columns,
        rowCount,
        columnCount: columns.length,
      });
    });

    parser.write(bufferToUtf8(buffer));
    parser.end();
  });
}

function parseXlsx(buffer: Buffer): Omit<UploadMetadata, "fileType"> {
  const workbook = read(buffer, { cellDates: false, cellNF: false });
  const [firstSheetName] = workbook.SheetNames;

  if (!firstSheetName) {
    throw new Error("Excel workbook has no sheets");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
  });

  if (!rows.length) {
    throw new Error("Excel sheet is empty");
  }

  const headerRow = rows[0] ?? [];
  const dataRows = rows.slice(1).filter((row) => Array.isArray(row) && !isRowEmpty(row));

  const columns = normalizeColumns(headerRow);

  return {
    columns,
    rowCount: dataRows.length,
    columnCount: columns.length,
  };
}

function parseJson(buffer: Buffer): Omit<UploadMetadata, "fileType"> {
  const text = bufferToUtf8(buffer).trim();
  if (!text) {
    return { columns: [], rowCount: 0, columnCount: 0 };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error("JSON file is not valid");
  }

  return summarizeJson(parsed);
}

function summarizeJson(data: unknown): Omit<UploadMetadata, "fileType"> {
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return { columns: [], rowCount: 0, columnCount: 0 };
    }

    const firstValue = data.find((item) => item != null);
    if (firstValue && typeof firstValue === "object" && !Array.isArray(firstValue)) {
      const columns = collectObjectColumns(data as Record<string, unknown>[]);
      return {
        columns,
        rowCount: data.length,
        columnCount: columns.length,
      };
    }

    if (firstValue && Array.isArray(firstValue)) {
      const columnCount = data.reduce((max, row) => (Array.isArray(row) ? Math.max(max, row.length) : max), 0);
      const columns = normalizeColumns(Array.from({ length: columnCount }, (_, idx) => `column_${idx + 1}`));
      return {
        columns,
        rowCount: data.length,
        columnCount,
      };
    }

    throw new Error("Unsupported JSON array structure");
  }

  if (data && typeof data === "object") {
    const values = Object.values(data as Record<string, unknown>);
    const nestedArray = values.find((value) => Array.isArray(value));
    if (nestedArray) {
      return summarizeJson(nestedArray);
    }

    const columns = normalizeColumns(Object.keys(data as Record<string, unknown>));
    return {
      columns,
      rowCount: 1,
      columnCount: columns.length,
    };
  }

  throw new Error("JSON root must be an object or array");
}

function collectObjectColumns(rows: Record<string, unknown>[]): string[] {
  const columnsSet = new Set<string>();
  rows.forEach((row) => {
    if (!row || typeof row !== "object") {
      return;
    }
    Object.keys(row).forEach((key) => {
      if (key) {
        columnsSet.add(key);
      }
    });
  });

  return normalizeColumns(Array.from(columnsSet));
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
    if (cell === null || cell === undefined) {
      return true;
    }
    if (typeof cell === "string") {
      return cell.trim().length === 0;
    }
    return false;
  });
}

function bufferToUtf8(buffer: Buffer): string {
  const text = buffer.toString("utf-8");
  if (text.charCodeAt(0) === 0xfeff) {
    return text.slice(1);
  }
  return text;
}

function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}
