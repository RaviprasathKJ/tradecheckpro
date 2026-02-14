import { useMemo } from "react";
import { Lightbulb, RefreshCcw, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useWizardStore } from "@/store/wizardStore";
import { requestStrategySuggestion } from "@/lib/api-client";

function sanitizeRows(rows: Record<string, unknown>[]): Array<Record<string, number | string>> {
  return rows.map((row) => {
    const sanitized: Record<string, number | string> = {};
    Object.entries(row).forEach(([key, value]) => {
      if (typeof value === "number" || typeof value === "string") {
        sanitized[key] = value;
      } else if (value instanceof Date) {
        sanitized[key] = value.toISOString();
      } else if (value !== null && value !== undefined) {
        sanitized[key] = String(value);
      } else {
        sanitized[key] = "";
      }
    });
    return sanitized;
  });
}

export function AIStrategyAssistant() {
  const {
    uploadData,
    strategyData,
    setStrategyData,
    runData,
    setRunData,
  } = useWizardStore();

  const canRequest = useMemo(() => {
    return (
      Array.isArray(uploadData.columns) &&
      uploadData.columns.length > 0 &&
      uploadData.rowCount &&
      uploadData.rowCount > 50 &&
      !runData.isSuggesting
    );
  }, [uploadData.columns, uploadData.rowCount, runData.isSuggesting]);

  const handleSuggest = async () => {
    if (!uploadData.columns || !uploadData.parsedData) {
      setRunData({ aiError: "Upload a dataset first" });
      return;
    }

    setRunData({ isSuggesting: true, aiError: null });

    try {
      const payload = {
        data: sanitizeRows(uploadData.parsedData).slice(0, 500),
        columns: uploadData.columns,
        description: strategyData.name || undefined,
      };

      const response = await requestStrategySuggestion(payload);

      setRunData({
        aiStrategy: {
          recommendation: response,
          lastUpdated: new Date().toISOString(),
        },
        isSuggesting: false,
      });
      setStrategyData({
        type: response.recommended_strategy,
        aiSuggestion: response,
      });
    } catch (error) {
      setRunData({
        aiError: error instanceof Error ? error.message : "Unable to fetch suggestion",
        isSuggesting: false,
      });
    }
  };

  const suggestion = runData.aiStrategy.recommendation;

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5 text-foreground" />
          AI Strategy Copilot
        </CardTitle>
        <CardDescription>
          Scan your uploaded sample to let the LangGraph assistant recommend a matching template.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleSuggest} disabled={!canRequest} className="gap-2">
            {runData.isSuggesting ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
            {runData.isSuggesting ? "Analyzing" : "Suggest Strategy"}
          </Button>
          {suggestion && (
            <Button variant="outline" onClick={() => setStrategyData({ type: suggestion.recommended_strategy })}>
              Apply Suggestion
            </Button>
          )}
        </div>

        {runData.aiError && (
          <p className="text-sm text-destructive">{runData.aiError}</p>
        )}

        {suggestion && (
          <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Recommended strategy</p>
                <p className="text-xl font-semibold capitalize flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  {suggestion.recommended_strategy.replace("-", " ")}
                </p>
              </div>
              <span className="text-sm font-mono bg-background border border-border rounded px-3 py-1">
                {(suggestion.confidence * 100).toFixed(0)}% confidence
              </span>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{suggestion.explanation}</p>
            {suggestion.alternative_strategies.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Alternatives</p>
                <div className="flex flex-wrap gap-2 text-sm">
                  {suggestion.alternative_strategies.map((item) => (
                    <span key={item} className="px-2 py-1 rounded border border-border capitalize">
                      {item.replace("-", " ")}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
