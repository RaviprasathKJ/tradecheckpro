import fs from "node:fs";
import path from "node:path";
import { env } from "./env";

const STORAGE_ROOT = path.resolve(env.STORAGE_DIR);
const UPLOADS_DIR = path.join(STORAGE_ROOT, "uploads");
const REPORTS_DIR = path.join(STORAGE_ROOT, "reports");

export function ensureStorageDirs() {
  [STORAGE_ROOT, UPLOADS_DIR, REPORTS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export function getUploadPath(filename: string) {
  return path.join(UPLOADS_DIR, filename);
}

export function getReportPath(filename: string) {
  return path.join(REPORTS_DIR, filename);
}

export function saveBufferTo(filePath: string, buffer: Buffer) {
  fs.writeFileSync(filePath, buffer);
}
