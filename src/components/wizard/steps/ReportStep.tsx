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
} from "lucide-react";
import { PlaceholderChart } from "../PlaceholderChart";
import { useWizardStore } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import type { ExtendedMetrics } from "@shared/types";
import { AIInterpretationPanel } from "@/components/ai/AIInterpretationPanel";

function formatPercent(value: number | undefined, decimals: number = 1): string {
  if (value === undefined || value === null) return 'N/A';
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatNumber(value: number | undefined, decimals: number = 2): string {
  if (value === undefined || value === null) return 'N/A';
  return value.toFixed(decimals);
}

function getSurvivabilityLabel(score: number): { label: string; color: string } {
  const scorePercent = score * 100;
  if (scorePercent >= 80) return { label: 'Excellent', color: 'text-green-600' };
  if (scorePercent >= 60) return { label: 'Good', color: 'text-blue-600' };
  if (scorePercent >= 40) return { label: 'Fair', color: 'text-yellow-600' };
  return { label: 'Poor', color: 'text-red-600' };
}

function getDegradationLabel(degradation: number): { label: string; color: string } {
  const degradationPercent = degradation * 100;
  if (degradationPercent <= 15) return { label: 'Low', color: 'text-green-600' };
  if (degradationPercent <= 30) return { label: 'Moderate', color: 'text-yellow-600' };
  if (degradationPercent <= 50) return { label: 'High', color: 'text-orange-600' };
  return { label: 'Severe', color: 'text-red-600' };
}

export function ReportStep() {
  const { strategyData, splitData, regimeData, frictionData, runData } = useWizardStore();

  const metrics = runData.metrics as unknown as ExtendedMetrics | null;
  
  // Check if we have real data or should show placeholders
  const hasData = metrics !== null;
  
  // Primary metrics cards
  const primaryMetrics = hasData ? [
    { 
      label: 'OOS Return', 
      value: formatPercent(metrics.oosReturn), 
      icon: TrendingUp, 
      positive: metrics.oosReturn > 0,
      negative: metrics.oosReturn < 0,
    },
    { 
      label: 'Sharpe Ratio', 
      value: formatNumber(metrics.oosSharpe), 
      icon: Target,
    },
    { 
      label: 'Max Drawdown', 
      value: formatPercent(metrics.oosMaxDrawdown), 
      icon: Activity, 
      negative: true,
    },
    { 
      label: 'Survivability', 
      value: `${(metrics.compositeSurvivability * 100).toFixed(0)}`, 
      icon: Shield,
      positive: metrics.compositeSurvivability >= 0.6,
    },
  ] : [
    { label: 'Total Return', value: '+42.8%', icon: TrendingUp, positive: true },
    { label: 'Sharpe Ratio', value: '1.84', icon: Target },
    { label: 'Max Drawdown', value: '-12.3%', icon: Activity, negative: true },
    { label: 'Win Rate', value: '67%', icon: Shield },
  ];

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

  const survivabilityInfo = hasData ? getSurvivabilityLabel(metrics.compositeSurvivability) : null;
  const degradationInfo = hasData ? getDegradationLabel(metrics.degradation) : null;

  return (
    <div className="space-y-6 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Backtest Report</h2>
        <p className="text-base text-muted-foreground mt-2">
          Survivability analysis for {strategyData.name || 'your strategy'}
        </p>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 gap-4">
        {primaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={cn(
                'rounded border p-4',
                metric.positive ? 'border-foreground bg-foreground' : 'border-border'
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn(
                  'w-4 h-4',
                  metric.positive ? 'text-background' : 'text-muted-foreground'
                )} />
                <span className={cn(
                  'text-sm',
                  metric.positive ? 'text-background/70' : 'text-muted-foreground'
                )}>
                  {metric.label}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <p className={cn(
                  'text-2xl font-semibold font-mono',
                  metric.positive ? 'text-background' : 
                  metric.negative ? 'text-destructive' : 'text-foreground'
                )}>
                  {metric.value}
                </p>
                {metric.positive && <ArrowUpRight className="w-5 h-5 text-background" />}
                {metric.negative && <ArrowDownRight className="w-5 h-5 text-destructive" />}
              </div>
            </div>
          );
        })}
      </div>

      {/* Survivability Analysis Section - NEW */}
      {hasData && (
        <div className="rounded border border-border p-5">
          <h4 className="font-medium text-foreground mb-4 flex items-center gap-2 text-base">
            <Shield className="w-5 h-5 text-muted-foreground" />
            Survivability Analysis
            <span className={cn('ml-auto font-semibold', survivabilityInfo?.color)}>
              {survivabilityInfo?.label} ({(metrics.compositeSurvivability * 100).toFixed(0)}/100)
            </span>
          </h4>
          <p className="text-sm text-muted-foreground mb-4">
            Formula: S = 0.4(1-D) + 0.3(Rf) + 0.3(C) where D=Degradation, Rf=Friction-adjusted Return, C=Regime Consistency
          </p>
          <div className="grid grid-cols-3 gap-4">
            {/* Degradation */}
            <div className="rounded bg-muted/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingDown className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Degradation (D)</span>
              </div>
              <p className={cn('text-xl font-semibold font-mono', degradationInfo?.color)}>
                {formatPercent(metrics.degradation)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                IS-to-OOS performance loss
              </p>
            </div>
            
            {/* Friction-Adjusted Return */}
            <div className="rounded bg-muted/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Scale className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Friction Return (Rf)</span>
              </div>
              <p className="text-xl font-semibold font-mono text-foreground">
                {formatPercent(metrics.frictionAdjustedReturn - 0.5)} 
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Normalized: {formatNumber(metrics.frictionAdjustedReturn)}
              </p>
            </div>
            
            {/* Regime Consistency */}
            <div className="rounded bg-muted/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Consistency (C)</span>
              </div>
              <p className={cn(
                'text-xl font-semibold font-mono',
                metrics.regimeConsistency >= 0.6 ? 'text-green-600' : 
                metrics.regimeConsistency >= 0.3 ? 'text-yellow-600' : 'text-red-600'
              )}>
                {formatPercent(metrics.regimeConsistency)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Cross-regime stability
              </p>
            </div>
          </div>
        </div>
      )}

      {/* IS vs OOS Comparison - NEW */}
      {hasData && isOosComparison.length > 0 && (
        <div className="rounded border border-border p-5">
          <h4 className="font-medium text-foreground mb-4 flex items-center gap-2 text-base">
            <AlertTriangle className="w-5 h-5 text-muted-foreground" />
            In-Sample vs Out-of-Sample Comparison
          </h4>
          <div className="overflow-hidden rounded border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">Metric</th>
                  <th className="px-4 py-2 text-right font-medium text-muted-foreground">In-Sample (Train)</th>
                  <th className="px-4 py-2 text-right font-medium text-muted-foreground">Out-of-Sample (Test)</th>
                </tr>
              </thead>
              <tbody>
                {isOosComparison.map((row, idx) => (
                  <tr key={idx} className="border-t border-border">
                    <td className="px-4 py-2 text-muted-foreground">{row[0]}</td>
                    <td className="px-4 py-2 text-right font-mono">{row[1]}</td>
                    <td className="px-4 py-2 text-right font-mono">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {metrics.degradation > 0.3 && (
            <div className="mt-3 p-3 rounded bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                High degradation detected ({formatPercent(metrics.degradation)}). 
                Strategy may be overfit to training data.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Regime-wise Performance */}
      {hasData && regimePerformance.length > 0 && (
        <div className="rounded border border-border p-5">
          <h4 className="font-medium text-foreground mb-4 flex items-center gap-2 text-base">
            <BarChart3 className="w-5 h-5 text-muted-foreground" />
            Regime-wise Sharpe Ratios
          </h4>
          <div className="grid grid-cols-3 gap-4">
            {regimePerformance.map(([regime, sharpe]) => {
              const sharpeNum = parseFloat(sharpe);
              const isPositive = !isNaN(sharpeNum) && sharpeNum > 0;
              const isNegative = !isNaN(sharpeNum) && sharpeNum < 0;
              return (
                <div key={regime} className="text-center p-3 rounded bg-muted/50">
                  <p className="text-sm text-muted-foreground capitalize mb-1">{regime}</p>
                  <p className={cn(
                    'text-xl font-semibold font-mono',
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

      <PlaceholderChart title="Equity Curve" type="area" height={160} />

      <AIInterpretationPanel />

      {/* Configuration Summary */}
      <div className="rounded border border-border p-5">
        <h4 className="font-medium text-foreground mb-4 flex items-center gap-2 text-base">
          <Shield className="w-5 h-5 text-muted-foreground" />
          Configuration Summary
        </h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-base">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Split (IS/OOS)</span>
            <span className="font-mono">{splitData.trainRatio}/{splitData.testRatio}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Regime</span>
            <span className="capitalize">{regimeData.regime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Friction</span>
            <span className="font-mono">{(frictionData.slippage + frictionData.commission).toFixed(2)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Survivability Score</span>
            {hasData ? (
              <span className={cn('font-semibold', survivabilityInfo?.color)}>
                {(metrics.compositeSurvivability * 100).toFixed(0)}/100
              </span>
            ) : (
              <span className="font-semibold text-success">87/100</span>
            )}
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      {hasData && (
        <div className="rounded border border-border p-5">
          <h4 className="font-medium text-foreground mb-4 text-base">Additional Metrics</h4>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Win Rate</span>
              <span className="font-mono">{formatPercent(metrics.winRate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Profit Factor</span>
              <span className="font-mono">{formatNumber(metrics.profitFactor)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Trades</span>
              <span className="font-mono">{metrics.totalTrades}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sortino</span>
              <span className="font-mono">{formatNumber(metrics.sortino)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">CAGR</span>
              <span className="font-mono">{formatPercent(metrics.cagr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Avg Trade Duration</span>
              <span className="font-mono">{formatNumber(metrics.avgTradeDuration, 1)} bars</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
