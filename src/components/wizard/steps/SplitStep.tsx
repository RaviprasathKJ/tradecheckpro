import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useWizardStore } from '@/store/wizardStore';
import { cn } from '@/lib/utils';
import { ChevronDown, RefreshCw, Anchor, Info } from 'lucide-react';

export function SplitStep() {
  const { splitData, setSplitData } = useWizardStore();
  const [showAdvanced, setShowAdvanced] = useState(splitData.walkForwardEnabled);

  const handleTrainChange = (value: number[]) => {
    const trainRatio = value[0];
    setSplitData({ trainRatio, testRatio: 100 - trainRatio });
  };

  const handleFoldsChange = (value: number[]) => {
    setSplitData({ walkForwardFolds: value[0] });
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
        {/* Basic Split Ratio */}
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
            <p className="text-base text-background/70 mt-1">Training (IS)</p>
          </div>
          <div className="rounded border border-border p-5 text-center">
            <p className="text-3xl font-semibold text-foreground font-mono">{splitData.testRatio}%</p>
            <p className="text-base text-muted-foreground mt-1">Testing (OOS)</p>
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

        {/* Walk-Forward Validation Section */}
        <div className="border border-border rounded-lg overflow-hidden">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">Walk-Forward Validation</span>
              {splitData.walkForwardEnabled && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                  Enabled
                </span>
              )}
            </div>
            <ChevronDown className={cn(
              'w-4 h-4 text-muted-foreground transition-transform',
              showAdvanced && 'rotate-180'
            )} />
          </button>

          {showAdvanced && (
            <div className="px-4 pb-4 space-y-5 border-t border-border pt-4">
              {/* Enable Toggle */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Enable Walk-Forward</Label>
                  <p className="text-xs text-muted-foreground">
                    Use rolling windows for more robust validation
                  </p>
                </div>
                <Switch
                  checked={splitData.walkForwardEnabled}
                  onCheckedChange={(checked) => setSplitData({ walkForwardEnabled: checked })}
                />
              </div>

              {splitData.walkForwardEnabled && (
                <>
                  {/* Number of Folds */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="text-sm font-medium">Number of Folds</Label>
                      <span className="text-sm font-mono text-muted-foreground">
                        {splitData.walkForwardFolds}
                      </span>
                    </div>
                    <Slider
                      value={[splitData.walkForwardFolds]}
                      onValueChange={handleFoldsChange}
                      max={10}
                      min={3}
                      step={1}
                      className="py-1"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>3</span>
                      <span>5</span>
                      <span>10</span>
                    </div>
                  </div>

                  {/* Window Type Selection */}
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Window Type</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => setSplitData({ anchoredWalkForward: false })}
                        className={cn(
                          'p-3 rounded border text-left',
                          !splitData.anchoredWalkForward
                            ? 'border-foreground bg-foreground text-background'
                            : 'border-border hover:border-foreground'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <RefreshCw className={cn(
                            'w-4 h-4',
                            !splitData.anchoredWalkForward ? 'text-background' : 'text-muted-foreground'
                          )} />
                          <div>
                            <p className={cn(
                              'font-medium text-sm',
                              !splitData.anchoredWalkForward ? 'text-background' : 'text-foreground'
                            )}>
                              Rolling
                            </p>
                            <p className={cn(
                              'text-xs mt-0.5',
                              !splitData.anchoredWalkForward ? 'text-background/70' : 'text-muted-foreground'
                            )}>
                              Fixed window size
                            </p>
                          </div>
                        </div>
                      </button>
                      <button
                        onClick={() => setSplitData({ anchoredWalkForward: true })}
                        className={cn(
                          'p-3 rounded border text-left',
                          splitData.anchoredWalkForward
                            ? 'border-foreground bg-foreground text-background'
                            : 'border-border hover:border-foreground'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Anchor className={cn(
                            'w-4 h-4',
                            splitData.anchoredWalkForward ? 'text-background' : 'text-muted-foreground'
                          )} />
                          <div>
                            <p className={cn(
                              'font-medium text-sm',
                              splitData.anchoredWalkForward ? 'text-background' : 'text-foreground'
                            )}>
                              Anchored
                            </p>
                            <p className={cn(
                              'text-xs mt-0.5',
                              splitData.anchoredWalkForward ? 'text-background/70' : 'text-muted-foreground'
                            )}>
                              Expanding window
                            </p>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Visual representation of walk-forward */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Info className="w-3.5 h-3.5" />
                      <span>Walk-Forward Windows Preview</span>
                    </div>
                    <div className="space-y-1">
                      {Array.from({ length: Math.min(splitData.walkForwardFolds, 5) }).map((_, i) => {
                        const trainWidth = splitData.anchoredWalkForward 
                          ? ((i + 1) / splitData.walkForwardFolds) * splitData.trainRatio
                          : splitData.trainRatio / splitData.walkForwardFolds;
                        const testWidth = splitData.testRatio / splitData.walkForwardFolds;
                        const offset = splitData.anchoredWalkForward 
                          ? 0 
                          : (i * (100 - testWidth)) / splitData.walkForwardFolds;
                        
                        return (
                          <div key={i} className="h-2 rounded-full overflow-hidden bg-muted flex relative">
                            <div 
                              className="absolute h-full bg-foreground/30 rounded-l-full"
                              style={{ 
                                left: `${offset}%`,
                                width: `${trainWidth}%` 
                              }}
                            />
                            <div 
                              className="absolute h-full bg-foreground rounded-r-full"
                              style={{ 
                                left: `${offset + trainWidth}%`,
                                width: `${testWidth}%` 
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-2 bg-foreground/30 rounded" />
                        <span>Train</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-2 bg-foreground rounded" />
                        <span>Test</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
