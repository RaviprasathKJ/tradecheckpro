import { useState } from 'react';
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

  const mergedData = dataA.map((point, i) => ({
    date: point.date,
    strategyA: point.value,
    strategyB: dataB[i]?.value ?? 0,
  }));

  return (
    <div className="rounded border border-border p-6 bg-card">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Equity Curves</h3>
        <div className="flex items-center gap-1 bg-muted rounded p-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('overlay')}
            className={cn(
              'h-8 px-3 text-sm gap-2',
              viewMode === 'overlay' && 'bg-card'
            )}
          >
            <GitCompare className="w-4 h-4" />
            Overlay
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('stacked')}
            className={cn(
              'h-8 px-3 text-sm gap-2',
              viewMode === 'stacked' && 'bg-card'
            )}
          >
            <Layers className="w-4 h-4" />
            Stacked
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-6 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-foreground" />
          <span className="text-sm text-muted-foreground">{strategyAName}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-muted-foreground" />
          <span className="text-sm text-muted-foreground">{strategyBName}</span>
        </div>
      </div>

      {viewMode === 'overlay' ? (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={mergedData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '4px',
                color: 'hsl(var(--foreground))',
                fontSize: '14px',
              }}
            />
            <Line
              type="monotone"
              dataKey="strategyA"
              stroke="hsl(var(--foreground))"
              strokeWidth={2}
              dot={false}
              name={strategyAName}
            />
            <Line
              type="monotone"
              dataKey="strategyB"
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={2}
              dot={false}
              name={strategyBName}
              strokeDasharray="5 5"
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-foreground" />
              {strategyAName}
            </p>
            <ResponsiveContainer width="100%" height={120}>
              <AreaChart data={dataA}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(var(--foreground))"
                  fill="hsl(var(--foreground) / 0.1)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground" />
              {strategyBName}
            </p>
            <ResponsiveContainer width="100%" height={120}>
              <AreaChart data={dataB}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(var(--muted-foreground))"
                  fill="hsl(var(--muted-foreground) / 0.1)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
