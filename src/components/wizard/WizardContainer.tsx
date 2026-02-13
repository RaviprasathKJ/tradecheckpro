import { useWizardStore } from '@/store/wizardStore';
import { StepIndicator } from './StepIndicator';
import { WizardNavigation } from './WizardNavigation';
import { UploadStep } from './steps/UploadStep';
import { StrategyStep } from './steps/StrategyStep';
import { SplitStep } from './steps/SplitStep';
import { RegimeStep } from './steps/RegimeStep';
import { FrictionStep } from './steps/FrictionStep';
import { ReportStep } from './steps/ReportStep';
import { BarChart2 } from 'lucide-react';

const stepComponents = {
  upload: UploadStep,
  strategy: StrategyStep,
  split: SplitStep,
  regime: RegimeStep,
  friction: FrictionStep,
  report: ReportStep,
};

export function WizardContainer() {
  const { currentStep, stepIndex } = useWizardStore();
  const StepComponent = stepComponents[currentStep];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-foreground rounded flex items-center justify-center">
                <BarChart2 className="w-5 h-5 text-background" />
              </div>
              <div>
                <span className="font-semibold text-foreground tracking-tight text-lg">TradeCheck</span>
                <span className="text-muted-foreground ml-2">Backtest Wizard</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Step Indicator */}
      <div className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-8">
          <StepIndicator currentStep={currentStep} stepIndex={stepIndex} />
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-8 py-10">
        <div className="bg-card rounded border border-border p-8 min-h-[520px] flex flex-col shadow-sm">
          <StepComponent />
          <WizardNavigation />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-5 bg-card">
        <div className="max-w-5xl mx-auto px-8 text-center text-sm text-muted-foreground">
          TradeCheckPro — Backtest with confidence
        </div>
      </footer>
    </div>
  );
}
