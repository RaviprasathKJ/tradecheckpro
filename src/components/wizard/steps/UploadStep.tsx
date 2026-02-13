import { motion } from "framer-motion";
import { Upload, FileSpreadsheet, Check } from "lucide-react";
import { useWizardStore } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import { useRef } from "react";

export function UploadStep() {
  const { uploadData, setUploadData } = useWizardStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // only csv allowed
    if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
      alert("Only CSV files are supported for now.");
      return;
    }

    setUploadData({
      fileName: file.name,
      fileSize: (file.size / (1024 * 1024)).toFixed(2),
      fileObj: file,
    });
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Upload Your Data</h2>
        <p className="text-muted-foreground">
          Upload historical price data for backtesting (CSV only)
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileSelect}
      />

      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={triggerUpload}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-12 cursor-pointer transition-all duration-300",
          uploadData.fileName
            ? "border-success bg-success/5"
            : "border-border hover:border-primary hover:bg-primary/5",
        )}
      >
        <div className="flex flex-col items-center gap-4">
          {uploadData.fileName ? (
            <>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center"
              >
                <Check className="w-8 h-8 text-success" />
              </motion.div>
              <div className="text-center">
                <p className="font-medium text-foreground">
                  {uploadData.fileName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {uploadData.fileSize} MB
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-medium text-foreground">
                  Drop your CSV here or click to browse
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Supports: CSV only
                </p>
              </div>
            </>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-3 gap-4">
        {["CSV", "XLSX", "JSON"].map((format) => {
          const disabled = format !== "CSV";
          return (
            <motion.div
              key={format}
              whileHover={!disabled ? { y: -2 } : {}}
              className={cn(
                "rounded-lg p-4 text-center border",
                disabled
                  ? "bg-muted text-muted-foreground opacity-40 cursor-not-allowed"
                  : "bg-card border-border",
              )}
            >
              <FileSpreadsheet className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
              <span className="text-sm font-medium">{format}</span>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
