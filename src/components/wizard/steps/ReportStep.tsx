import { TrendingUp, Target, Activity, Shield, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { PlaceholderChart } from '../PlaceholderChart';
import { PlaceholderTable } from '../PlaceholderTable';
import { useWizardStore } from '@/store/wizardStore';
import { cn } from '@/lib/utils';

const metrics = [
  { label: 'Total Return', value: '+42.8%', icon: TrendingUp, positive: true },
  { label: 'Sharpe Ratio', value: '1.84', icon: Target },
  { label: 'Max Drawdown', value: '-12.3%', icon: Activity, negative: true },
  { label: 'Win Rate', value: '67%', icon: Shield },
];

const performanceData = [
  ['January', '+8.2%'],
  ['February', '-2.1%'],
  ['March', '+12.5%'],
  ['April', '+5.7%'],
  ['May', '-4.3%'],
  ['June', '+15.8%'],
];

export function ReportStep() {
  const { strategyData, splitData, regimeData, frictionData } = useWizardStore();

  return (
    <div className="space-y-6 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Backtest Report</h2>
        <p className="text-base text-muted-foreground mt-2">
          Results for {strategyData.name || 'your strategy'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {metrics.map((metric) => {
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

      <PlaceholderChart title="Equity Curve" type="area" height={160} />

      <PlaceholderTable
        title="Monthly Performance"
        columns={['Month', 'Return']}
        rows={performanceData}
      />

      <div className="rounded border border-border p-5">
        <h4 className="font-medium text-foreground mb-4 flex items-center gap-2 text-base">
          <Shield className="w-5 h-5 text-muted-foreground" />
          Configuration Summary
        </h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-base">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Split</span>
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
            <span className="text-muted-foreground">Score</span>
            <span className="font-semibold text-success">87/100</span>
          </div>
        </div>
      </div>
    </div>
  );
}
