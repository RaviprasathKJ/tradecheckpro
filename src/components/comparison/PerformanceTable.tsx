import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-card rounded-xl border border-border overflow-hidden"
    >
      {/* Header */}
      <div className="grid grid-cols-3 bg-secondary/50 border-b border-border">
        <div className="p-4 text-sm font-semibold text-muted-foreground">
          Metric
        </div>
        <div className="p-4 text-sm font-semibold text-center flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary" />
          {strategyAName}
        </div>
        <div className="p-4 text-sm font-semibold text-center flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-success" />
          {strategyBName}
        </div>
      </div>

      {/* Rows */}
      {metrics.map((metric, index) => {
        const winner = compareValues(
          metric.strategyA,
          metric.strategyB,
          metric.higherIsBetter
        );

        return (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className={cn(
              'grid grid-cols-3 border-b border-border last:border-b-0 hover:bg-accent/30 transition-colors',
              index % 2 === 0 ? 'bg-transparent' : 'bg-secondary/20'
            )}
          >
            <div className="p-4 text-sm text-muted-foreground font-medium">
              {metric.label}
            </div>
            <div
              className={cn(
                'p-4 text-sm font-mono text-center flex items-center justify-center gap-2',
                winner === 'a' && 'text-primary font-semibold',
                winner === 'b' && 'text-muted-foreground'
              )}
            >
              {formatValue(metric.strategyA, metric.unit)}
              {winner === 'a' && (
                <TrendingUp className="w-3 h-3 text-primary" />
              )}
            </div>
            <div
              className={cn(
                'p-4 text-sm font-mono text-center flex items-center justify-center gap-2',
                winner === 'b' && 'text-success font-semibold',
                winner === 'a' && 'text-muted-foreground'
              )}
            >
              {formatValue(metric.strategyB, metric.unit)}
              {winner === 'b' && (
                <TrendingUp className="w-3 h-3 text-success" />
              )}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
