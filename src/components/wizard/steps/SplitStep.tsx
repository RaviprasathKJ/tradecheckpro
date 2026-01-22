import { motion } from 'framer-motion';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { useWizardStore } from '@/store/wizardStore';

export function SplitStep() {
  const { splitData, setSplitData } = useWizardStore();

  const handleTrainChange = (value: number[]) => {
    const trainRatio = value[0];
    setSplitData({ trainRatio, testRatio: 100 - trainRatio });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Train/Test Split</h2>
        <p className="text-muted-foreground">
          Configure how to split your data for backtesting
        </p>
      </div>

      <div className="bg-card rounded-xl border border-border p-6 space-y-6">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label>Data Split Ratio</Label>
            <span className="text-sm font-mono text-muted-foreground">
              {splitData.trainRatio}% / {splitData.testRatio}%
            </span>
          </div>

          <Slider
            value={[splitData.trainRatio]}
            onValueChange={handleTrainChange}
            max={90}
            min={50}
            step={5}
            className="py-4"
          />

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>50%</span>
            <span>70%</span>
            <span>90%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <motion.div
            animate={{ width: `${splitData.trainRatio}%` }}
            className="relative"
          >
            <div className="bg-primary/20 rounded-lg p-4 border border-primary/30">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">{splitData.trainRatio}%</p>
                <p className="text-sm text-muted-foreground mt-1">Training Data</p>
              </div>
            </div>
          </motion.div>

          <motion.div className="relative">
            <div className="bg-success/20 rounded-lg p-4 border border-success/30">
              <div className="text-center">
                <p className="text-3xl font-bold text-success">{splitData.testRatio}%</p>
                <p className="text-sm text-muted-foreground mt-1">Testing Data</p>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="h-4 rounded-full overflow-hidden bg-secondary flex">
          <motion.div
            animate={{ width: `${splitData.trainRatio}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-primary h-full"
          />
          <motion.div
            animate={{ width: `${splitData.testRatio}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-success h-full"
          />
        </div>
      </div>
    </motion.div>
  );
}
