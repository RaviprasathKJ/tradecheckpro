import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { getUploadPath, saveBufferTo } from "../storage.js";
import { logger } from "../logger.js";
import { extractUploadMetadata } from "../utils/file-metadata.js";

const upload = multer({ storage: multer.memoryStorage() });

const UploadResponse = z.object({
  id: z.string(),
  filename: z.string(),
  fileType: z.string(),
  sizeBytes: z.number(),
  columns: z.array(z.string()),
  rowCount: z.number(),
  columnCount: z.number(),
  status: z.string(),
});

export const uploadsRouter = Router();

uploadsRouter.post("/", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ message: "File is required" });
  }

  try {
    const metadata = await extractUploadMetadata(file);
    const storageFilename = `${Date.now()}-${file.originalname}`;
    const storagePath = getUploadPath(storageFilename);
    saveBufferTo(storagePath, file.buffer);

    const record = await prisma.upload.create({
      data: {
        filename: file.originalname,
        fileType: metadata.fileType,
        sizeBytes: file.size,
        columns: metadata.columns,
        rowCount: metadata.rowCount,
        columnCount: metadata.columnCount,
        storagePath,
        status: "PROCESSED",
      },
    });

    const payload = UploadResponse.parse({
      id: record.id,
      filename: record.filename,
      fileType: record.fileType,
      sizeBytes: record.sizeBytes,
      columns: record.columns,
      rowCount: record.rowCount,
      columnCount: record.columnCount,
      status: record.status,
    });

    logger.info({ uploadId: record.id }, "Upload stored");
    res.status(201).json(payload);
  } catch (error) {
    logger.warn({ err: error, fileName: file.originalname }, "Upload metadata extraction failed");
    res.status(400).json({
      message: error instanceof Error ? error.message : "Failed to process upload",
    });
  }
});

uploadsRouter.get("/:id", async (req, res) => {
  const { id } = req.params;
  const uploadRecord = await prisma.upload.findUnique({ where: { id } });

  if (!uploadRecord) {
    return res.status(404).json({ message: "Upload not found" });
  }

  res.json(UploadResponse.parse({
    id: uploadRecord.id,
    filename: uploadRecord.filename,
    fileType: uploadRecord.fileType,
    sizeBytes: uploadRecord.sizeBytes,
    columns: uploadRecord.columns,
    rowCount: uploadRecord.rowCount,
    columnCount: uploadRecord.columnCount,
    status: uploadRecord.status,
  }));
});
