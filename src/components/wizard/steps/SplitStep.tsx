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
    <div className="space-y-8 flex-1">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Train/Test Split</h2>
        <p className="text-base text-muted-foreground mt-2">
          Configure how to split your data for backtesting
        </p>
      </div>

      <div className="space-y-8">
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <Label className="text-base font-medium">Split Ratio</Label>
            <span className="text-base font-mono text-muted-foreground">
              {splitData.trainRatio}% / {splitData.testRatio}%
            </span>
          </div>

          <Slider
            value={[splitData.trainRatio]}
            onValueChange={handleTrainChange}
            max={90}
            min={50}
            step={5}
            className="py-2"
          />

          <div className="flex justify-between text-sm text-muted-foreground">
            <span>50%</span>
            <span>70%</span>
            <span>90%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded border border-foreground bg-foreground p-5 text-center">
            <p className="text-3xl font-semibold text-background font-mono">{splitData.trainRatio}%</p>
            <p className="text-base text-background/70 mt-1">Training</p>
          </div>
          <div className="rounded border border-border p-5 text-center">
            <p className="text-3xl font-semibold text-foreground font-mono">{splitData.testRatio}%</p>
            <p className="text-base text-muted-foreground mt-1">Testing</p>
          </div>
        </div>

        <div className="h-3 rounded-full overflow-hidden bg-muted flex">
          <div
            className="bg-foreground h-full"
            style={{ width: `${splitData.trainRatio}%` }}
          />
          <div
            className="bg-border h-full"
            style={{ width: `${splitData.testRatio}%` }}
          />
        </div>
      </div>
    </div>
  );
}
