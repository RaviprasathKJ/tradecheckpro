import { TrendingUp, ArrowUpDown, BarChart3, Waves, TreeDeciduous, Activity } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWizardStore } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import { AIStrategyAssistant } from "@/components/ai/AIStrategyAssistant";

const strategies = [
  { id: 'momentum', label: 'SMA Crossover', icon: TrendingUp, description: 'Simple moving average' },
  { id: 'ema-crossover', label: 'EMA Crossover', icon: Activity, description: 'Exponential MA (faster)', isEMA: true },
  { id: 'mean-reversion', label: 'Mean Reversion', icon: ArrowUpDown, description: 'Exploit price reversals' },
  { id: 'breakout', label: 'Breakout', icon: BarChart3, description: 'Trade range breaks' },
  { id: 'volatility', label: 'Volatility', icon: Waves, description: 'Capture vol spikes' },
  { id: 'random-forest', label: 'Random Forest', icon: TreeDeciduous, description: 'ML ensemble classifier', isML: true },
];

export function StrategyStep() {
  const { strategyData, setStrategyData } = useWizardStore();

  return (
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Select Strategy</h2>
        <p className="text-base text-muted-foreground mt-2">
          Choose your trading strategy type
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="strategy-name" className="text-base font-medium">Strategy Name</Label>
          <Input
            id="strategy-name"
            placeholder="My Strategy"
            value={strategyData.name}
            onChange={(e) => setStrategyData({ name: e.target.value })}
            className="h-12 text-base"
          />
        </div>

        <div className="space-y-3">
          <Label className="text-base font-medium">Strategy Type</Label>
          <div className="grid grid-cols-2 gap-3">
            {strategies.map((strategy) => {
              const Icon = strategy.icon;
              const isSelected = strategyData.type === strategy.id;
              const isML = 'isML' in strategy && strategy.isML;
              const isEMA = 'isEMA' in strategy && strategy.isEMA;

              return (
                <button
                  key={strategy.id}
                  onClick={() => setStrategyData({ type: strategy.id })}
                  className={cn(
                    'p-4 rounded border text-left relative',
                    isSelected
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border hover:border-foreground',
                    // Make Random Forest span full width on mobile/small screens
                    strategy.id === 'random-forest' && 'col-span-2'
                  )}
                >
                  {isML && (
                    <span className={cn(
                      'absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded font-medium',
                      isSelected ? 'bg-background/20 text-background' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    )}>
                      ML
                    </span>
                  )}
                  {isEMA && (
                    <span className={cn(
                      'absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded font-medium',
                      isSelected ? 'bg-background/20 text-background' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    )}>
                      EMA
                    </span>
                  )}
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded flex items-center justify-center',
                        isSelected ? 'bg-background/20' : 'bg-muted'
                      )}
                    >
                      <Icon className={cn('w-5 h-5', isSelected ? 'text-background' : 'text-muted-foreground')} />
                    </div>
                    <div className="flex-1">
                      <p className={cn('font-medium text-base', isSelected ? 'text-background' : 'text-foreground')}>
                        {strategy.label}
                      </p>
                      <p className={cn('text-sm mt-0.5', isSelected ? 'text-background/70' : 'text-muted-foreground')}>
                        {strategy.description}
                      </p>
                      {isML && (
                        <p className={cn('text-xs mt-1', isSelected ? 'text-background/60' : 'text-muted-foreground/80')}>
                          Uses SMA, EMA, RSI, volatility, log-returns
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <AIStrategyAssistant />
      </div>
    </div>
  );
}
