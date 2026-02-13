import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { useWizardStore } from '@/store/wizardStore';
import { AlertTriangle } from 'lucide-react';

export function FrictionStep() {
  const { frictionData, setFrictionData } = useWizardStore();

  const totalFriction = frictionData.slippage + frictionData.commission;

  return (
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Trading Friction</h2>
        <p className="text-base text-muted-foreground mt-2">
          Configure transaction costs for realistic backtests
        </p>
      </div>

      <div className="space-y-6">
        <div className="rounded border border-border p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium">Slippage</Label>
              <p className="text-sm text-muted-foreground mt-0.5">Price movement during execution</p>
            </div>
            <span className="text-xl font-semibold text-foreground font-mono">
              {frictionData.slippage.toFixed(2)}%
            </span>
          </div>

          <Slider
            value={[frictionData.slippage * 100]}
            onValueChange={([v]) => setFrictionData({ slippage: v / 100 })}
            max={50}
            min={0}
            step={1}
          />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>0%</span>
            <span>0.25%</span>
            <span>0.50%</span>
          </div>
        </div>

        <div className="rounded border border-border p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium">Commission</Label>
              <p className="text-sm text-muted-foreground mt-0.5">Per-trade transaction fee</p>
            </div>
            <span className="text-xl font-semibold text-foreground font-mono">
              {frictionData.commission.toFixed(2)}%
            </span>
          </div>

          <Slider
            value={[frictionData.commission * 100]}
            onValueChange={([v]) => setFrictionData({ commission: v / 100 })}
            max={20}
            min={0}
            step={1}
          />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>0%</span>
            <span>0.10%</span>
            <span>0.20%</span>
          </div>
        </div>

        <div className="rounded border border-foreground bg-foreground p-5">
          <div className="flex items-center gap-4">
            <AlertTriangle className="w-5 h-5 text-background" />
            <div className="flex-1">
              <p className="text-base text-background">
                Total friction per trade
              </p>
            </div>
            <span className="text-xl font-semibold text-background font-mono">
              {totalFriction.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
