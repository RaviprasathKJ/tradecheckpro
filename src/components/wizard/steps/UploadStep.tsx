import {
  Upload,
  Check,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Table2,
  X,
} from "lucide-react";
import { useWizardStore, FileType } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";
import { uploadFile } from "@/lib/api-client";
import { parseFile } from "@/lib/fileParser";

const SAMPLE_ROW_LIMIT = 500;

const FILE_FORMATS = [
  { id: "csv", label: "CSV", accept: ".csv", mimeTypes: ["text/csv"] },
  {
    id: "xlsx",
    label: "Excel",
    accept: ".xlsx,.xls",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ],
  },
  {
    id: "json",
    label: "JSON",
    accept: ".json",
    mimeTypes: ["application/json"],
  },
] as const;

export function UploadStep() {
  const { uploadData, setUploadData } = useWizardStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setUploadData({ error: null });

    try {
      const [response, parsedSample] = await Promise.all([
        uploadFile(file),
        parseFile(file)
          .then((result) => result.data.slice(0, SAMPLE_ROW_LIMIT))
          .catch(() => null),
      ]);

      setUploadData({
        fileName: file.name,
        uploadId: response.id,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        fileObj: file,
        fileType: response.fileType as FileType,
        parsedData: parsedSample,
        rowCount: response.rowCount,
        columnCount: response.columnCount,
        columns: response.columns,
        validated: true,
        error: null,
      });
    } catch (err) {
      setUploadData({
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        fileObj: null,
        fileType: null,
        parsedData: null,
        rowCount: null,
        columnCount: null,
        columns: null,
        validated: false,
        error: err instanceof Error ? err.message : "Failed to parse file",
      });
    } finally {
      setIsLoading(false);
    }

    // Reset input so same file can be selected again
    e.target.value = "";
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setUploadData({
      fileObj: null,
      fileName: null,
      uploadId: null,
      fileSize: null,
      fileType: null,
      parsedData: null,
      rowCount: null,
      columnCount: null,
      columns: null,
      validated: false,
      error: null,
    });
  };

  const getFileTypeLabel = (type: FileType): string => {
    switch (type) {
      case "csv":
        return "CSV";
      case "xlsx":
        return "Excel";
      case "json":
        return "JSON";
      default:
        return "Unknown";
    }
  };

  const allAcceptTypes = FILE_FORMATS.map((f) => f.accept).join(",");

  return (
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">
          Upload Your Data
        </h2>
        <p className="text-base text-muted-foreground mt-2">
          Import historical price data for backtesting analysis
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={allAcceptTypes}
        className="hidden"
        onChange={handleFileSelect}
      />

      <button
        onClick={triggerUpload}
        disabled={isLoading}
        className={cn(
          "w-full border-2 border-dashed rounded p-10 text-center cursor-pointer relative",
          uploadData.validated && !uploadData.error
            ? "border-foreground bg-muted/30"
            : uploadData.error
              ? "border-destructive bg-destructive/5"
              : "border-border hover:border-foreground hover:bg-muted/30",
          isLoading && "cursor-wait",
        )}
      >
        <div className="flex flex-col items-center gap-4">
          {isLoading ? (
            <>
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
              </div>
              <div>
                <p className="font-medium text-foreground text-lg">
                  Processing file...
                </p>
                <p className="text-base text-muted-foreground mt-1">
                  Parsing and validating data
                </p>
              </div>
            </>
          ) : uploadData.error ? (
            <>
              <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <p className="font-medium text-foreground text-lg">
                  {uploadData.fileName}
                </p>
                <p className="text-base text-destructive mt-1">
                  {uploadData.error}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Click to try another file
                </p>
              </div>
            </>
          ) : uploadData.validated ? (
            <>
              <div className="w-14 h-14 rounded-full bg-foreground flex items-center justify-center">
                <Check className="w-6 h-6 text-background" strokeWidth={2.5} />
              </div>
              <div>
                <p className="font-medium text-foreground text-lg">
                  {uploadData.fileName}
                </p>
                <p className="text-base text-muted-foreground">
                  {uploadData.fileSize} •{" "}
                  {getFileTypeLabel(uploadData.fileType)}
                </p>
              </div>
              <button
                onClick={clearFile}
                className="absolute top-4 right-4 p-2 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                title="Remove file"
              >
                <X className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <Upload className="w-6 h-6 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium text-foreground text-lg">
                  Drop your file here or click to browse
                </p>
                <p className="text-base text-muted-foreground mt-1">
                  Supports CSV, Excel, and JSON formats
                </p>
              </div>
            </>
          )}
        </div>
      </button>

      {/* Data Preview */}
      {uploadData.validated && uploadData.rowCount !== null && (
        <div className="rounded border border-border p-5 bg-muted/30">
          <div className="flex items-center gap-3 mb-4">
            <Table2 className="w-5 h-5 text-muted-foreground" />
            <span className="text-base font-medium text-foreground">
              Data Preview
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-base">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Rows</span>
              <span className="font-mono font-medium">
                {uploadData.rowCount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Columns</span>
              <span className="font-mono font-medium">
                {uploadData.columnCount}
              </span>
            </div>
          </div>
          {uploadData.columns && uploadData.columns.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground mb-2">
                Columns detected:
              </p>
              <div className="flex flex-wrap gap-2">
                {uploadData.columns.slice(0, 8).map((col) => (
                  <span
                    key={col}
                    className="px-2 py-1 bg-background border border-border rounded text-sm font-mono"
                  >
                    {col}
                  </span>
                ))}
                {uploadData.columns.length > 8 && (
                  <span className="px-2 py-1 text-sm text-muted-foreground">
                    +{uploadData.columns.length - 8} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Supported Formats */}
      <div>
        <p className="text-sm text-muted-foreground mb-3 font-medium uppercase tracking-wide">
          Supported Formats
        </p>
        <div className="flex gap-3">
          {FILE_FORMATS.map((format) => {
            const isActive = uploadData.fileType === format.id;
            return (
              <div
                key={format.id}
                className={cn(
                  "flex items-center gap-2 rounded border px-4 py-2.5 text-base",
                  isActive
                    ? "border-foreground bg-foreground text-background font-medium"
                    : "border-border text-foreground",
                )}
              >
                <FileSpreadsheet className="w-4 h-4" />
                {format.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
