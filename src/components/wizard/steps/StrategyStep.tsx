import { TrendingUp, ArrowUpDown, BarChart3, Waves } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWizardStore } from "@/store/wizardStore";
import { cn } from "@/lib/utils";
import { AIStrategyAssistant } from "@/components/ai/AIStrategyAssistant";

const strategies = [
  { id: 'momentum', label: 'Momentum', icon: TrendingUp, description: 'Follow market trends' },
  { id: 'mean-reversion', label: 'Mean Reversion', icon: ArrowUpDown, description: 'Exploit price reversals' },
  { id: 'breakout', label: 'Breakout', icon: BarChart3, description: 'Trade range breaks' },
  { id: 'volatility', label: 'Volatility', icon: Waves, description: 'Capture vol spikes' },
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

              return (
                <button
                  key={strategy.id}
                  onClick={() => setStrategyData({ type: strategy.id })}
                  className={cn(
                    'p-4 rounded border text-left',
                    isSelected
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border hover:border-foreground'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded flex items-center justify-center',
                        isSelected ? 'bg-background/20' : 'bg-muted'
                      )}
                    >
                      <Icon className={cn('w-5 h-5', isSelected ? 'text-background' : 'text-muted-foreground')} />
                    </div>
                    <div>
                      <p className={cn('font-medium text-base', isSelected ? 'text-background' : 'text-foreground')}>
                        {strategy.label}
                      </p>
                      <p className={cn('text-sm mt-0.5', isSelected ? 'text-background/70' : 'text-muted-foreground')}>
                        {strategy.description}
                      </p>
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
