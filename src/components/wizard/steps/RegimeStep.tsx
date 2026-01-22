import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useWizardStore } from '@/store/wizardStore';
import { cn } from '@/lib/utils';

const regimes = [
  {
    id: 'bull',
    label: 'Bull Market',
    icon: TrendingUp,
    description: 'Rising prices, high confidence',
    color: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
  },
  {
    id: 'bear',
    label: 'Bear Market',
    icon: TrendingDown,
    description: 'Declining prices, risk-off sentiment',
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    border: 'border-destructive/30',
  },
  {
    id: 'sideways',
    label: 'Sideways',
    icon: Minus,
    description: 'Range-bound, low volatility',
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
  },
];

export function RegimeStep() {
  const { regimeData, setRegimeData } = useWizardStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Market Regime</h2>
        <p className="text-muted-foreground">
          Select the market conditions to test your strategy against
        </p>
      </div>

      <div className="space-y-3">
        {regimes.map((regime, index) => {
          const Icon = regime.icon;
          const isSelected = regimeData.regime === regime.id;

          return (
            <motion.button
              key={regime.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setRegimeData({ regime: regime.id })}
              className={cn(
                'w-full p-5 rounded-xl border-2 transition-all duration-200 text-left',
                isSelected
                  ? `${regime.bg} ${regime.border}`
                  : 'border-border bg-card hover:bg-accent'
              )}
            >
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center',
                    isSelected ? regime.bg : 'bg-secondary'
                  )}
                >
                  <Icon className={cn('w-6 h-6', isSelected ? regime.color : 'text-muted-foreground')} />
                </div>
                <div className="flex-1">
                  <p className={cn('font-semibold', isSelected ? regime.color : 'text-foreground')}>
                    {regime.label}
                  </p>
                  <p className="text-sm text-muted-foreground">{regime.description}</p>
                </div>
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border-2 transition-all',
                    isSelected
                      ? `${regime.border} ${regime.bg}`
                      : 'border-muted-foreground'
                  )}
                >
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={cn('w-full h-full rounded-full', regime.bg)}
                    />
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
