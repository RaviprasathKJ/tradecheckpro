import { motion } from 'framer-motion';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { useWizardStore } from '@/store/wizardStore';
import { Percent, DollarSign } from 'lucide-react';

export function FrictionStep() {
  const { frictionData, setFrictionData } = useWizardStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Trading Friction</h2>
        <p className="text-muted-foreground">
          Configure transaction costs and slippage for realistic backtests
        </p>
      </div>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-xl border border-border p-6 space-y-4"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Percent className="w-5 h-5 text-primary" />
            </div>
            <div>
              <Label className="text-base">Slippage</Label>
              <p className="text-xs text-muted-foreground">Price movement during execution</p>
            </div>
            <span className="ml-auto text-2xl font-bold text-primary font-mono">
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

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0%</span>
            <span>0.25%</span>
            <span>0.50%</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-xl border border-border p-6 space-y-4"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-success" />
            </div>
            <div>
              <Label className="text-base">Commission</Label>
              <p className="text-xs text-muted-foreground">Per-trade transaction fee</p>
            </div>
            <span className="ml-auto text-2xl font-bold text-success font-mono">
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

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0%</span>
            <span>0.10%</span>
            <span>0.20%</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-warning/10 border border-warning/30 rounded-xl p-4"
        >
          <p className="text-sm text-warning">
            <strong>Total friction per trade:</strong>{' '}
            <span className="font-mono">
              {(frictionData.slippage + frictionData.commission).toFixed(2)}%
            </span>
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
