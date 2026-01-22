import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWizardStore, WIZARD_STEPS } from '@/store/wizardStore';

export function WizardNavigation() {
  const { stepIndex, nextStep, prevStep, reset, currentStep } = useWizardStore();
  
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === WIZARD_STEPS.length - 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between pt-8 border-t border-border"
    >
      <Button
        variant="ghost"
        onClick={prevStep}
        disabled={isFirstStep}
        className="gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </Button>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="font-mono">{stepIndex + 1}</span>
        <span>/</span>
        <span className="font-mono">{WIZARD_STEPS.length}</span>
      </div>

      {isLastStep ? (
        <Button onClick={reset} variant="outline" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Start Over
        </Button>
      ) : (
        <Button onClick={nextStep} className="gap-2">
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      )}
    </motion.div>
  );
}
