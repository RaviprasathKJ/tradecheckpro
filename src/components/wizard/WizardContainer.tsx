import { AnimatePresence, motion } from 'framer-motion';
import { useWizardStore } from '@/store/wizardStore';
import { StepIndicator } from './StepIndicator';
import { WizardNavigation } from './WizardNavigation';
import { UploadStep } from './steps/UploadStep';
import { StrategyStep } from './steps/StrategyStep';
import { SplitStep } from './steps/SplitStep';
import { RegimeStep } from './steps/RegimeStep';
import { FrictionStep } from './steps/FrictionStep';
import { ReportStep } from './steps/ReportStep';

const stepComponents = {
  upload: UploadStep,
  strategy: StrategyStep,
  split: SplitStep,
  regime: RegimeStep,
  friction: FrictionStep,
  report: ReportStep,
};

export function WizardContainer() {
  const { currentStep, stepIndex, direction } = useWizardStore();
  const StepComponent = stepComponents[currentStep];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">BT</span>
              </div>
              <span className="font-semibold text-foreground">Backtest Wizard</span>
            </div>
          </div>
          <StepIndicator currentStep={currentStep} stepIndex={stepIndex} />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <div className="bg-card/30 rounded-2xl border border-border p-6 md:p-8 min-h-[500px] flex flex-col">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentStep}
              initial={{ 
                opacity: 0, 
                x: direction > 0 ? 50 : -50 
              }}
              animate={{ 
                opacity: 1, 
                x: 0 
              }}
              exit={{ 
                opacity: 0, 
                x: direction > 0 ? -50 : 50 
              }}
              transition={{ 
                type: 'spring', 
                stiffness: 300, 
                damping: 30 
              }}
              className="flex-1"
            >
              <StepComponent />
            </motion.div>
          </AnimatePresence>

          <WizardNavigation />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4">
        <div className="max-w-4xl mx-auto px-4 text-center text-xs text-muted-foreground">
          Backtest Wizard • Built for quantitative analysis
        </div>
      </footer>
    </div>
  );
}
