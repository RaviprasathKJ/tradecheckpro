import { useState } from "react";
import {
  TrendingUp,
  Target,
  Activity,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  BarChart3,
  TrendingDown,
  Scale,
  Loader2,
  ChartLine,
  Settings2,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { PlaceholderChart } from "../PlaceholderChart";
import { useWizardStore } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import type { ExtendedMetrics } from "@shared/types";
import { AIInterpretationPanel } from "@/components/ai/AIInterpretationPanel";
import { getRun } from "@/lib/api-client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function formatPercent(value: number | undefined, decimals: number = 1): string {
  if (value === undefined || value === null) return 'N/A';
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatNumber(value: number | undefined, decimals: number = 2): string {
  if (value === undefined || value === null) return 'N/A';
  return value.toFixed(decimals);
}

function getSurvivabilityLabel(score: number): { label: string; color: string; bg: string } {
  const scorePercent = score * 100;
  if (scorePercent >= 80) return { label: 'Excellent', color: 'text-green-600', bg: 'bg-green-500/10' };
  if (scorePercent >= 60) return { label: 'Good', color: 'text-blue-600', bg: 'bg-blue-500/10' };
  if (scorePercent >= 40) return { label: 'Fair', color: 'text-yellow-600', bg: 'bg-yellow-500/10' };
  return { label: 'Poor', color: 'text-red-600', bg: 'bg-red-500/10' };
}

function getDegradationLabel(degradation: number): { label: string; color: string } {
  const degradationPercent = degradation * 100;
  if (degradationPercent <= 15) return { label: 'Low', color: 'text-green-600' };
  if (degradationPercent <= 30) return { label: 'Moderate', color: 'text-yellow-600' };
  if (degradationPercent <= 50) return { label: 'High', color: 'text-orange-600' };
  return { label: 'Severe', color: 'text-red-600' };
}

export function ReportStep() {
  const [activeTab, setActiveTab] = useState("overview");
  const { strategyData, splitData, regimeData, frictionData, runData, setRunData } = useWizardStore();

  const runStatusQuery = useQuery({
    queryKey: ["run-status", runData.runId],
    queryFn: async () => {
      if (!runData.runId) {
        throw new Error("Run not started");
      }
      return getRun(runData.runId);
    },
    enabled: Boolean(runData.runId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status || status === "PENDING" || status === "RUNNING") {
        return 2500;
      }
      return false;
    },
  });

  useEffect(() => {
    if (runStatusQuery.data) {
      setRunData({
        status: runStatusQuery.data.status,
        error: runStatusQuery.data.error ?? null,
        metrics: (runStatusQuery.data.metrics as Record<string, unknown>) ?? null,
      });
    }
  }, [runStatusQuery.data, setRunData]);

  const metrics = runData.metrics as unknown as ExtendedMetrics | null;
  const isAwaitingResults = Boolean(runData.runId) && !metrics && (!runData.status || runData.status === "PENDING" || runData.status === "RUNNING");
  const hasError = Boolean(runData.error || runStatusQuery.error);
  const hasData = metrics !== null;
  
  const survivabilityInfo = hasData ? getSurvivabilityLabel(metrics.compositeSurvivability) : null;
  const degradationInfo = hasData ? getDegradationLabel(metrics.degradation) : null;

  // IS vs OOS comparison data
  const isOosComparison = hasData ? [
    ['Return', formatPercent(metrics.isReturn), formatPercent(metrics.oosReturn)],
    ['Sharpe', formatNumber(metrics.isSharpe), formatNumber(metrics.oosSharpe)],
    ['Max DD', formatPercent(metrics.isMaxDrawdown), formatPercent(metrics.oosMaxDrawdown)],
  ] : [];

  // Regime performance data
  const regimePerformance = hasData && metrics.regimePerformance ? [
    ['Bull', formatNumber(metrics.regimePerformance.bull)],
    ['Bear', formatNumber(metrics.regimePerformance.bear)],
    ['Sideways', formatNumber(metrics.regimePerformance.sideways)],
  ] : [];

  return (
    <div className="space-y-6 flex-1">
      {/* Header with status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            {strategyData.name || "Strategy"} Report
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Split {splitData.trainRatio}/{splitData.testRatio} · {regimeData.regime} regime · {(frictionData.slippage + frictionData.commission).toFixed(2)}% friction
          </p>
        </div>
        {Boolean(runData.runId) && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-muted/50 border border-border/60">
            {isAwaitingResults && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
            <span className="text-sm text-muted-foreground">Run:</span>
            <code className="text-xs font-mono">{runData.runId?.slice(0, 8)}...</code>
            <span className={cn(
              "text-sm font-medium capitalize",
              runData.status === "SUCCEEDED" && "text-green-600",
              runData.status === "FAILED" && "text-red-600",
            )}>
              {runData.status ?? "pending"}
            </span>
          </div>
        )}
      </div>

      {/* Error state */}
      {hasError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {runData.error ?? (runStatusQuery.error instanceof Error ? runStatusQuery.error.message : "Unable to load run results")}
        </div>
      )}

      {/* Loading state */}
      {isAwaitingResults && !hasError && (
        <div className="rounded-xl border border-border p-6 bg-gradient-to-r from-muted/40 to-muted/10 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Processing backtest... Results will appear automatically.</span>
        </div>
      )}

      {/* Hero Survivability Score */}
      {hasData && (
        <div className={cn(
          "rounded-2xl border p-6",
          survivabilityInfo?.bg,
          "border-border/60"
        )}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-20 h-20 rounded-2xl flex items-center justify-center",
                metrics.compositeSurvivability >= 0.6 ? "bg-green-500/20" : 
                metrics.compositeSurvivability >= 0.4 ? "bg-yellow-500/20" : "bg-red-500/20"
              )}>
                <span className={cn(
                  "text-4xl font-bold font-mono",
                  survivabilityInfo?.color
                )}>
                  {(metrics.compositeSurvivability * 100).toFixed(0)}
                </span>
              </div>
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wide">Survivability Score</p>
                <p className={cn("text-2xl font-semibold", survivabilityInfo?.color)}>
                  {survivabilityInfo?.label}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  S = 0.4(1-D) + 0.3(Rf) + 0.3(C)
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 md:gap-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Degradation</p>
                <p className={cn("text-xl font-semibold font-mono", degradationInfo?.color)}>
                  {formatPercent(metrics.degradation)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Friction Return</p>
                <p className="text-xl font-semibold font-mono text-foreground">
                  {formatNumber(metrics.frictionAdjustedReturn)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Consistency</p>
                <p className={cn(
                  "text-xl font-semibold font-mono",
                  metrics.regimeConsistency >= 0.6 ? 'text-green-600' : 
                  metrics.regimeConsistency >= 0.3 ? 'text-yellow-600' : 'text-red-600'
                )}>
                  {formatPercent(metrics.regimeConsistency)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Primary Metrics Grid */}
      {hasData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label="OOS Return"
            value={formatPercent(metrics.oosReturn)}
            icon={TrendingUp}
            positive={metrics.oosReturn > 0}
            negative={metrics.oosReturn < 0}
          />
          <MetricCard
            label="Sharpe Ratio"
            value={formatNumber(metrics.oosSharpe)}
            icon={Target}
          />
          <MetricCard
            label="Max Drawdown"
            value={formatPercent(metrics.oosMaxDrawdown)}
            icon={Activity}
            negative
          />
          <MetricCard
            label="Win Rate"
            value={formatPercent(metrics.winRate)}
            icon={Shield}
            positive={metrics.winRate > 0.5}
          />
        </div>
      )}

      {/* Placeholder metrics when no data */}
      {!hasData && !isAwaitingResults && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Total Return" value="+42.8%" icon={TrendingUp} positive />
          <MetricCard label="Sharpe Ratio" value="1.84" icon={Target} />
          <MetricCard label="Max Drawdown" value="-12.3%" icon={Activity} negative />
          <MetricCard label="Win Rate" value="67%" icon={Shield} />
        </div>
      )}

      {/* Tabbed Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
          <TabsTrigger 
            value="overview" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-6 py-3"
          >
            <ChartLine className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger 
            value="details" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-6 py-3"
          >
            <Settings2 className="w-4 h-4 mr-2" />
            Details
          </TabsTrigger>
          <TabsTrigger 
            value="ai" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-6 py-3"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            AI Assistant
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-6 space-y-6">
          {/* Equity Curve */}
          <PlaceholderChart title="Equity Curve" type="area" height={300} />

          {/* IS vs OOS Comparison */}
          {hasData && isOosComparison.length > 0 && (
            <div className="rounded-xl border border-border p-5 bg-card/50">
              <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-muted-foreground" />
                In-Sample vs Out-of-Sample
              </h4>
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Metric</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">In-Sample</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Out-of-Sample</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isOosComparison.map((row, idx) => (
                      <tr key={idx} className="border-t border-border">
                        <td className="px-4 py-3 text-muted-foreground">{row[0]}</td>
                        <td className="px-4 py-3 text-right font-mono">{row[1]}</td>
                        <td className="px-4 py-3 text-right font-mono">{row[2]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {metrics.degradation > 0.3 && (
                <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <p className="text-sm text-destructive flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    High degradation ({formatPercent(metrics.degradation)}) indicates potential overfitting.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Regime Performance */}
          {hasData && regimePerformance.length > 0 && (
            <div className="rounded-xl border border-border p-5 bg-card/50">
              <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-muted-foreground" />
                Regime-wise Sharpe Ratios
              </h4>
              <div className="grid grid-cols-3 gap-4">
                {regimePerformance.map(([regime, sharpe]) => {
                  const sharpeNum = parseFloat(sharpe);
                  const isPositive = !isNaN(sharpeNum) && sharpeNum > 0;
                  const isNegative = !isNaN(sharpeNum) && sharpeNum < 0;
                  return (
                    <div key={regime} className="text-center p-4 rounded-lg bg-muted/30 border border-border/50">
                      <p className="text-sm text-muted-foreground capitalize mb-2">{regime}</p>
                      <p className={cn(
                        'text-2xl font-semibold font-mono',
                        isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-foreground'
                      )}>
                        {sharpe}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Details Tab */}
        <TabsContent value="details" className="mt-6 space-y-6">
          {/* Survivability Breakdown */}
          {hasData && (
            <div className="rounded-xl border border-border p-5 bg-card/50">
              <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-muted-foreground" />
                Survivability Breakdown
              </h4>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Degradation (D)</span>
                  </div>
                  <p className={cn('text-2xl font-semibold font-mono', degradationInfo?.color)}>
                    {formatPercent(metrics.degradation)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Performance loss from IS to OOS. Lower is better.
                  </p>
                </div>
                
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Scale className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Friction Return (Rf)</span>
                  </div>
                  <p className="text-2xl font-semibold font-mono text-foreground">
                    {formatNumber(metrics.frictionAdjustedReturn)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Returns after transaction costs. Normalized 0-1.
                  </p>
                </div>
                
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Consistency (C)</span>
                  </div>
                  <p className={cn(
                    'text-2xl font-semibold font-mono',
                    metrics.regimeConsistency >= 0.6 ? 'text-green-600' : 
                    metrics.regimeConsistency >= 0.3 ? 'text-yellow-600' : 'text-red-600'
                  )}>
                    {formatPercent(metrics.regimeConsistency)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Cross-regime stability. Higher means robust.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Additional Metrics */}
          {hasData && (
            <div className="rounded-xl border border-border p-5 bg-card/50">
              <h4 className="font-medium text-foreground mb-4">Additional Metrics</h4>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">Profit Factor</span>
                  <span className="font-mono font-medium">{formatNumber(metrics.profitFactor)}</span>
                </div>
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">Total Trades</span>
                  <span className="font-mono font-medium">{metrics.totalTrades}</span>
                </div>
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">Sortino Ratio</span>
                  <span className="font-mono font-medium">{formatNumber(metrics.sortino)}</span>
                </div>
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">CAGR</span>
                  <span className="font-mono font-medium">{formatPercent(metrics.cagr)}</span>
                </div>
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">Avg Trade Duration</span>
                  <span className="font-mono font-medium">{formatNumber(metrics.avgTradeDuration, 1)} bars</span>
                </div>
                <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                  <span className="text-muted-foreground">IS Return</span>
                  <span className="font-mono font-medium">{formatPercent(metrics.isReturn)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Configuration */}
          <div className="rounded-xl border border-border p-5 bg-card/50">
            <h4 className="font-medium text-foreground mb-4 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-muted-foreground" />
              Run Configuration
            </h4>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Train/Test Split</span>
                <span className="font-mono font-medium">{splitData.trainRatio}/{splitData.testRatio}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Regime</span>
                <span className="font-medium capitalize">{regimeData.regime}</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Slippage</span>
                <span className="font-mono font-medium">{frictionData.slippage.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Commission</span>
                <span className="font-mono font-medium">{frictionData.commission.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* AI Assistant Tab */}
        <TabsContent value="ai" className="mt-6">
          <AIInterpretationPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Extracted MetricCard component for cleaner code
function MetricCard({ 
  label, 
  value, 
  icon: Icon, 
  positive, 
  negative 
}: { 
  label: string; 
  value: string; 
  icon: React.ComponentType<{ className?: string }>; 
  positive?: boolean; 
  negative?: boolean; 
}) {
  return (
    <div className={cn(
      "rounded-xl border p-4 transition-colors",
      positive ? "border-green-500/50 bg-green-500/5" : 
      negative ? "border-red-500/50 bg-red-500/5" : 
      "border-border bg-card/50"
    )}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={cn(
          "w-4 h-4",
          positive ? "text-green-600" : negative ? "text-red-500" : "text-muted-foreground"
        )} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-center gap-1">
        <p className={cn(
          "text-xl font-semibold font-mono",
          positive ? "text-green-600" : negative ? "text-red-500" : "text-foreground"
        )}>
          {value}
        </p>
        {positive && <ArrowUpRight className="w-4 h-4 text-green-600" />}
        {negative && <ArrowDownRight className="w-4 h-4 text-red-500" />}
      </div>
    </div>
  );
}
