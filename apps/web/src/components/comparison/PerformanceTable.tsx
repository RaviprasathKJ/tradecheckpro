import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PerformanceMetric {
  label: string;
  strategyA: number | string;
  strategyB: number | string;
  unit?: string;
  higherIsBetter?: boolean;
}

interface PerformanceTableProps {
  metrics: PerformanceMetric[];
  strategyAName: string;
  strategyBName: string;
}

export function PerformanceTable({
  metrics,
  strategyAName,
  strategyBName,
}: PerformanceTableProps) {
  const compareValues = (
    a: number | string,
    b: number | string,
    higherIsBetter: boolean = true
  ): 'a' | 'b' | 'equal' => {
    if (typeof a === 'string' || typeof b === 'string') return 'equal';
    if (a === b) return 'equal';
    if (higherIsBetter) return a > b ? 'a' : 'b';
    return a < b ? 'a' : 'b';
  };

  const formatValue = (value: number | string, unit?: string): string => {
    if (typeof value === 'string') return value;
    const formatted = value >= 0 ? `+${value}` : `${value}`;
    return unit ? `${formatted}${unit}` : formatted;
  };

  return (
    <div className="rounded border border-border overflow-hidden bg-card">
      {/* Header */}
      <div className="grid grid-cols-3 bg-muted/50 border-b border-border">
        <div className="p-4 text-sm font-medium text-muted-foreground uppercase tracking-wide">Metric</div>
        <div className="p-4 text-sm font-medium text-center flex items-center justify-center gap-2 uppercase tracking-wide">
          <div className="w-2.5 h-2.5 rounded-full bg-foreground" />
          {strategyAName}
        </div>
        <div className="p-4 text-sm font-medium text-center flex items-center justify-center gap-2 uppercase tracking-wide">
          <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground" />
          {strategyBName}
        </div>
      </div>

      {/* Rows */}
      {metrics.map((metric, index) => {
        const winner = compareValues(metric.strategyA, metric.strategyB, metric.higherIsBetter);

        return (
          <div
            key={metric.label}
            className={cn(
              'grid grid-cols-3 border-b border-border last:border-b-0',
              index % 2 === 1 && 'bg-muted/30'
            )}
          >
            <div className="p-4 text-base text-muted-foreground">{metric.label}</div>
            <div
              className={cn(
                'p-4 text-base font-mono text-center flex items-center justify-center gap-2',
                winner === 'a' && 'text-foreground font-medium',
                winner === 'b' && 'text-muted-foreground'
              )}
            >
              {formatValue(metric.strategyA, metric.unit)}
              {winner === 'a' && <TrendingUp className="w-4 h-4" />}
            </div>
            <div
              className={cn(
                'p-4 text-base font-mono text-center flex items-center justify-center gap-2',
                winner === 'b' && 'text-foreground font-medium',
                winner === 'a' && 'text-muted-foreground'
              )}
            >
              {formatValue(metric.strategyB, metric.unit)}
              {winner === 'b' && <TrendingUp className="w-4 h-4" />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
