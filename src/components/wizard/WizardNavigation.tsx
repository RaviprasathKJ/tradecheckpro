import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWizardStore, WIZARD_STEPS } from '@/store/wizardStore';

export function WizardNavigation() {
  const { stepIndex, nextStep, prevStep, reset } = useWizardStore();
  
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === WIZARD_STEPS.length - 1;

  return (
    <div className="flex items-center justify-between pt-6 mt-auto border-t border-border">
      <Button
        variant="ghost"
        onClick={prevStep}
        disabled={isFirstStep}
        className="gap-2 h-11 px-5 text-base"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </Button>

      <span className="text-base text-muted-foreground font-mono">
        {stepIndex + 1} / {WIZARD_STEPS.length}
      </span>

      {isLastStep ? (
        <Button onClick={reset} variant="outline" className="gap-2 h-11 px-5 text-base">
          <RotateCcw className="w-4 h-4" />
          Start Over
        </Button>
      ) : (
        <Button onClick={nextStep} className="gap-2 h-11 px-5 text-base bg-foreground text-background hover:bg-foreground/90">
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
