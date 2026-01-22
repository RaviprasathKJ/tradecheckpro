import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Layers, GitCompare } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EquityCurveChartProps {
  dataA: { date: string; value: number }[];
  dataB: { date: string; value: number }[];
  strategyAName: string;
  strategyBName: string;
}

type ViewMode = 'overlay' | 'stacked';

export function EquityCurveChart({
  dataA,
  dataB,
  strategyAName,
  strategyBName,
}: EquityCurveChartProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('overlay');

  // Merge data for overlay view
  const mergedData = dataA.map((point, i) => ({
    date: point.date,
    strategyA: point.value,
    strategyB: dataB[i]?.value ?? 0,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="bg-card rounded-xl border border-border p-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Equity Curves</h3>
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('overlay')}
            className={cn(
              'h-7 px-3 text-xs gap-1.5',
              viewMode === 'overlay' && 'bg-accent text-foreground'
            )}
          >
            <GitCompare className="w-3 h-3" />
            Overlay
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('stacked')}
            className={cn(
              'h-7 px-3 text-xs gap-1.5',
              viewMode === 'stacked' && 'bg-accent text-foreground'
            )}
          >
            <Layers className="w-3 h-3" />
            Stacked
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary" />
          <span className="text-xs text-muted-foreground">{strategyAName}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-success" />
          <span className="text-xs text-muted-foreground">{strategyBName}</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'overlay' ? (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={mergedData}>
                <defs>
                  <linearGradient id="gradientA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradientB" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--foreground))',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="strategyA"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                  name={strategyAName}
                />
                <Line
                  type="monotone"
                  dataKey="strategyB"
                  stroke="hsl(var(--success))"
                  strokeWidth={2}
                  dot={false}
                  name={strategyBName}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        ) : (
          <motion.div
            key="stacked"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {/* Strategy A Chart */}
            <div>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {strategyAName}
              </p>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={dataA}>
                  <defs>
                    <linearGradient id="areaGradientA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    fill="url(#areaGradientA)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Strategy B Chart */}
            <div>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-success" />
                {strategyBName}
              </p>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={dataB}>
                  <defs>
                    <linearGradient id="areaGradientB" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--success))"
                    fill="url(#areaGradientB)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
