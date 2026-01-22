import { motion } from 'framer-motion';
import { Check, Upload, Target, Split, Activity, Zap, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WIZARD_STEPS, WizardStep } from '@/store/wizardStore';

const stepConfig: Record<WizardStep, { label: string; icon: React.ReactNode }> = {
  upload: { label: 'Upload', icon: <Upload className="w-4 h-4" /> },
  strategy: { label: 'Strategy', icon: <Target className="w-4 h-4" /> },
  split: { label: 'Split', icon: <Split className="w-4 h-4" /> },
  regime: { label: 'Regime', icon: <Activity className="w-4 h-4" /> },
  friction: { label: 'Friction', icon: <Zap className="w-4 h-4" /> },
  report: { label: 'Report', icon: <FileText className="w-4 h-4" /> },
};

interface StepIndicatorProps {
  currentStep: WizardStep;
  stepIndex: number;
}

export function StepIndicator({ currentStep, stepIndex }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 px-4">
      {WIZARD_STEPS.map((step, index) => {
        const isActive = step === currentStep;
        const isCompleted = index < stepIndex;
        const config = stepConfig[step];

        return (
          <div key={step} className="flex items-center">
            <motion.div
              initial={false}
              animate={{
                scale: isActive ? 1 : 0.9,
                opacity: isActive || isCompleted ? 1 : 0.4,
              }}
              className={cn(
                'relative flex items-center gap-2 px-4 py-2 rounded-full transition-colors duration-300',
                isActive && 'bg-primary text-primary-foreground',
                isCompleted && 'bg-success/20 text-success',
                !isActive && !isCompleted && 'bg-secondary text-muted-foreground'
              )}
            >
              {isCompleted ? (
                <Check className="w-4 h-4" />
              ) : (
                config.icon
              )}
              <span className="text-sm font-medium hidden sm:inline">
                {config.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeStep"
                  className="absolute inset-0 rounded-full bg-primary -z-10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </motion.div>
            {index < WIZARD_STEPS.length - 1 && (
              <div
                className={cn(
                  'w-8 h-0.5 mx-1 transition-colors duration-300',
                  index < stepIndex ? 'bg-success' : 'bg-border'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
