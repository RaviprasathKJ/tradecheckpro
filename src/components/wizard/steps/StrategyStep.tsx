import { motion } from 'framer-motion';
import { TrendingUp, ArrowUpDown, BarChart3, Waves } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useWizardStore } from '@/store/wizardStore';
import { cn } from '@/lib/utils';

const strategies = [
  { id: 'momentum', label: 'Momentum', icon: TrendingUp, description: 'Follow market trends' },
  { id: 'mean-reversion', label: 'Mean Reversion', icon: ArrowUpDown, description: 'Exploit price reversals' },
  { id: 'breakout', label: 'Breakout', icon: BarChart3, description: 'Trade range breaks' },
  { id: 'volatility', label: 'Volatility', icon: Waves, description: 'Capture vol spikes' },
];

export function StrategyStep() {
  const { strategyData, setStrategyData } = useWizardStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Select Strategy</h2>
        <p className="text-muted-foreground">
          Choose your trading strategy and configure parameters
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="strategy-name">Strategy Name</Label>
          <Input
            id="strategy-name"
            placeholder="My Alpha Strategy"
            value={strategyData.name}
            onChange={(e) => setStrategyData({ name: e.target.value })}
            className="bg-secondary border-border"
          />
        </div>

        <div className="space-y-3">
          <Label>Strategy Type</Label>
          <div className="grid grid-cols-2 gap-3">
            {strategies.map((strategy) => {
              const Icon = strategy.icon;
              const isSelected = strategyData.type === strategy.id;

              return (
                <motion.button
                  key={strategy.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setStrategyData({ type: strategy.id })}
                  className={cn(
                    'relative p-4 rounded-xl border-2 transition-all duration-200 text-left',
                    isSelected
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-card hover:border-primary/50'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-lg flex items-center justify-center',
                        isSelected ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{strategy.label}</p>
                      <p className="text-xs text-muted-foreground">{strategy.description}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <motion.div
                      layoutId="strategySelected"
                      className="absolute inset-0 border-2 border-primary rounded-xl"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
