import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useWizardStore } from "@/store/wizardStore";
import { requestInterpretation } from "@/lib/api-client";
import { Loader2, MessageSquare, History, Sparkles } from "lucide-react";

const QUICK_PROMPTS = [
  "Why did the survivability score change?",
  "Summarize the strongest regime and weakest metric.",
  "Suggest the next optimization step.",
];

function generateThreadId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `thread-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatMetricValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toString() : value.toFixed(3);
  }
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function AIInterpretationPanel() {
  const [question, setQuestion] = useState("");
  const {
    runData,
    setRunData,
    strategyData,
    splitData,
    regimeData,
    frictionData,
    appendAIThread,
    updateAIThread,
    setAIActiveThread,
  } = useWizardStore();

  const metrics = runData.metrics;

  const activeThread = useMemo(() => {
    if (!runData.aiThreads.length) return null;
    const explicit = runData.aiThreads.find((thread) => thread.id === runData.activeThreadId);
    return explicit ?? runData.aiThreads[runData.aiThreads.length - 1];
  }, [runData.aiThreads, runData.activeThreadId]);

  const isSubmitDisabled = !question.trim() || !metrics || runData.isInterpreting;

  const handleAsk = async (prompt?: string) => {
    const text = (prompt ?? question).trim();
    if (!text) return;

    if (!metrics) {
      setRunData({ aiError: "Run a backtest first" });
      return;
    }

    const threadId = generateThreadId();
    appendAIThread({
      id: threadId,
      prompt: text,
      response: null,
      createdAt: new Date().toISOString(),
    });
    setAIActiveThread(threadId);
    setRunData({ isInterpreting: true, aiError: null });
    if (!prompt) {
      setQuestion("");
    }

    try {
      const response = await requestInterpretation({
        metrics,
        query: text,
        context: {
          strategy: strategyData,
          split: splitData,
          regime: regimeData,
          friction: frictionData,
        },
      });

      updateAIThread(threadId, response);
      setRunData({
        isInterpreting: false,
        aiError: null,
        suggestions: response.suggestions ?? runData.suggestions,
      });
    } catch (error) {
      setRunData({
        isInterpreting: false,
        aiError: error instanceof Error ? error.message : "Unable to interpret metrics",
      });
    }
  };

  return (
    <Card className="border-foreground/20 bg-background/80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5" />
          AI Interpretation Lab
        </CardTitle>
        <CardDescription>
          Ask the LangGraph analyst to translate survivability metrics into plain guidance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!metrics ? (
          <p className="text-sm text-muted-foreground">
            Launch a backtest to unlock AI commentary on your run metrics.
          </p>
        ) : (
          <>
            <div className="space-y-3">
              <Textarea
                placeholder="e.g. Why is my OOS Sharpe lower than IS?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                className="min-h-[96px] text-base"
              />
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => handleAsk()} disabled={isSubmitDisabled} className="gap-2">
                  {runData.isInterpreting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                  {runData.isInterpreting ? "Analyzing" : "Ask the Analyst"}
                </Button>
                {QUICK_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuestion(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <History className="w-4 h-4" />
                  Conversation history
                </div>
                <div className="max-h-64 overflow-y-auto rounded border border-border/70 divide-y divide-border/60">
                  {runData.aiThreads.length === 0 && (
                    <p className="p-4 text-sm text-muted-foreground">No questions yet. Ask the analyst above.</p>
                  )}
                  {runData.aiThreads.map((thread) => {
                    const isActive = activeThread?.id === thread.id;
                    return (
                      <button
                        key={thread.id}
                        type="button"
                        onClick={() => setAIActiveThread(thread.id)}
                        className={cn(
                          "w-full text-left p-4 transition",
                          isActive ? "bg-foreground/5" : "hover:bg-muted/40",
                        )}
                      >
                        <p className="text-sm font-medium text-foreground line-clamp-2">{thread.prompt}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(thread.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded border border-border/70 p-4 min-h-[240px] bg-muted/20">
                  {!activeThread ? (
                    <p className="text-sm text-muted-foreground">Select a prompt to view AI feedback.</p>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">Prompt</p>
                        <p className="text-base text-foreground">{activeThread.prompt}</p>
                      </div>
                      {activeThread.response ? (
                        <>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">Analysis</p>
                            <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                              {activeThread.response.answer}
                            </p>
                          </div>
                          {activeThread.response.relevant_metrics && Object.keys(activeThread.response.relevant_metrics).length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs uppercase tracking-wide text-muted-foreground">Referenced metrics</p>
                              <div className="flex flex-wrap gap-2">
                                {Object.entries(activeThread.response.relevant_metrics).map(([key, value]) => (
                                  <Badge key={key} variant="secondary" className="text-xs font-mono">
                                    {key}: {formatMetricValue(value)}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          {activeThread.response.suggestions && activeThread.response.suggestions.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs uppercase tracking-wide text-muted-foreground">Next actions</p>
                              <ul className="list-disc list-inside text-sm text-foreground/90 space-y-1">
                                {activeThread.response.suggestions.map((suggestion) => (
                                  <li key={suggestion}>{suggestion}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating interpretation...
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {runData.aiError && (
                  <p className="text-sm text-destructive">{runData.aiError}</p>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
