import { motion } from 'framer-motion';
import { TrendingUp, Shield, Activity, Target } from 'lucide-react';
import { PlaceholderChart } from '../PlaceholderChart';
import { PlaceholderTable } from '../PlaceholderTable';
import { useWizardStore } from '@/store/wizardStore';

const metrics = [
  { label: 'Total Return', value: '+42.8%', icon: TrendingUp, color: 'text-success' },
  { label: 'Sharpe Ratio', value: '1.84', icon: Target, color: 'text-primary' },
  { label: 'Max Drawdown', value: '-12.3%', icon: Activity, color: 'text-destructive' },
  { label: 'Win Rate', value: '67%', icon: Shield, color: 'text-warning' },
];

const performanceData = [
  ['January', 8.2],
  ['February', -2.1],
  ['March', 12.5],
  ['April', 5.7],
  ['May', -4.3],
  ['June', 15.8],
];

export function ReportStep() {
  const { strategyData, splitData, regimeData, frictionData } = useWizardStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Backtest Report</h2>
        <p className="text-muted-foreground">
          Performance summary for {strategyData.name || 'your strategy'}
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-card border border-border rounded-xl p-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-4 h-4 ${metric.color}`} />
                <span className="text-xs text-muted-foreground">{metric.label}</span>
              </div>
              <p className={`text-2xl font-bold font-mono ${metric.color}`}>{metric.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Equity Curve */}
      <PlaceholderChart title="Equity Curve" type="area" height={180} />

      {/* Monthly Returns Table */}
      <PlaceholderTable
        title="Monthly Performance"
        columns={['Month', 'Return']}
        rows={performanceData}
      />

      {/* Survivability Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gradient-to-br from-primary/10 to-success/10 border border-primary/30 rounded-xl p-6"
      >
        <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          Survivability Summary
        </h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Train/Test Split:</span>
            <span className="ml-2 font-mono text-foreground">{splitData.trainRatio}/{splitData.testRatio}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Market Regime:</span>
            <span className="ml-2 font-mono text-foreground capitalize">{regimeData.regime}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Total Friction:</span>
            <span className="ml-2 font-mono text-foreground">
              {(frictionData.slippage + frictionData.commission).toFixed(2)}%
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Survival Score:</span>
            <span className="ml-2 font-mono text-success font-bold">87/100</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
