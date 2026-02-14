import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WIZARD_STEPS, WizardStep } from '@/store/wizardStore';

const stepLabels: Record<WizardStep, string> = {
  upload: 'Upload',
  strategy: 'Strategy',
  split: 'Split',
  regime: 'Regime',
  friction: 'Friction',
  report: 'Report',
};

interface StepIndicatorProps {
  currentStep: WizardStep;
  stepIndex: number;
}

export function StepIndicator({ stepIndex }: StepIndicatorProps) {
  return (
    <div className="flex items-center py-5">
      {WIZARD_STEPS.map((step, index) => {
        const isActive = index === stepIndex;
        const isCompleted = index < stepIndex;

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2',
                  isCompleted && 'bg-foreground border-foreground text-background',
                  isActive && 'bg-background border-foreground text-foreground',
                  !isActive && !isCompleted && 'bg-background border-border text-muted-foreground'
                )}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  'text-base hidden sm:block',
                  isActive && 'text-foreground font-medium',
                  isCompleted && 'text-foreground',
                  !isActive && !isCompleted && 'text-muted-foreground'
                )}
              >
                {stepLabels[step]}
              </span>
            </div>
            {index < WIZARD_STEPS.length - 1 && (
              <div
                className={cn(
                  'flex-1 h-0.5 mx-4',
                  index < stepIndex ? 'bg-foreground' : 'bg-border'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
