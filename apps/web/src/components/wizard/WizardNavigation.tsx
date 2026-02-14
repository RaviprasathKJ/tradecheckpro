import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWizardStore, WIZARD_STEPS } from "@/store/wizardStore";
import { useMutation } from "@tanstack/react-query";
import { createRun } from "@/lib/api-client";
import type { RunCreatePayload } from "@shared/types";

export function WizardNavigation() {
  const { stepIndex, nextStep, prevStep, reset, getPayload, setRunData } = useWizardStore();
  const runMutation = useMutation({
    mutationFn: async () => {
      const payload: RunCreatePayload = getPayload();
      return createRun(payload);
    },
    onSuccess: (data) => {
      setRunData({
        runId: data.id,
        status: data.status,
        error: null,
        metrics: null,
      });
      nextStep();
    },
  });
  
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
        <Button
          onClick={() => runMutation.mutate()}
          disabled={runMutation.status === "pending"}
          className="gap-2 h-11 px-5 text-base bg-foreground text-background hover:bg-foreground/90"
        >
          {runMutation.status === "pending" ? "Starting" : "Next"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
