import { TrendingUp, TrendingDown, Minus, Circle } from 'lucide-react';
import { useWizardStore } from '@/store/wizardStore';
import { cn } from '@/lib/utils';

const regimes = [
  {
    id: 'bull',
    label: 'Bull Market',
    icon: TrendingUp,
    description: 'Rising prices, high confidence',
  },
  {
    id: 'bear',
    label: 'Bear Market',
    icon: TrendingDown,
    description: 'Declining prices, risk-off sentiment',
  },
  {
    id: 'sideways',
    label: 'Sideways',
    icon: Minus,
    description: 'Range-bound, low volatility',
  },
];

export function RegimeStep() {
  const { regimeData, setRegimeData } = useWizardStore();

  return (
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Market Regime</h2>
        <p className="text-base text-muted-foreground mt-2">
          Select the market conditions to test against
        </p>
      </div>

      <div className="space-y-3">
        {regimes.map((regime) => {
          const Icon = regime.icon;
          const isSelected = regimeData.regime === regime.id;

          return (
            <button
              key={regime.id}
              onClick={() => setRegimeData({ regime: regime.id })}
              className={cn(
                'w-full p-5 rounded border text-left flex items-center gap-4',
                isSelected
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border hover:border-foreground'
              )}
            >
              <div
                className={cn(
                  'w-12 h-12 rounded flex items-center justify-center',
                  isSelected ? 'bg-background/20' : 'bg-muted'
                )}
              >
                <Icon className={cn('w-6 h-6', isSelected ? 'text-background' : 'text-muted-foreground')} />
              </div>
              <div className="flex-1">
                <p className={cn('font-medium text-lg', isSelected ? 'text-background' : 'text-foreground')}>
                  {regime.label}
                </p>
                <p className={cn('text-base', isSelected ? 'text-background/70' : 'text-muted-foreground')}>
                  {regime.description}
                </p>
              </div>
              <div
                className={cn(
                  'w-6 h-6 rounded-full border-2 flex items-center justify-center',
                  isSelected ? 'border-background bg-background' : 'border-muted-foreground'
                )}
              >
                {isSelected && <Circle className="w-2.5 h-2.5 fill-foreground text-foreground" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
