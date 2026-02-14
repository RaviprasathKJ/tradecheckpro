import { useWizardStore } from "@/store/wizardStore";
import { StepIndicator } from "./StepIndicator";
import { WizardNavigation } from "./WizardNavigation";
import { UploadStep } from "./steps/UploadStep";
import { StrategyStep } from "./steps/StrategyStep";
import { SplitStep } from "./steps/SplitStep";
import { RegimeStep } from "./steps/RegimeStep";
import { FrictionStep } from "./steps/FrictionStep";
import { ReportStep } from "./steps/ReportStep";
import { BarChart2 } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const isReportStep = currentStep === "report";

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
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
      <main className={cn("flex-1 w-full px-6 py-10", isReportStep ? "bg-transparent" : "")}>
        <div className={cn("w-full mx-auto", isReportStep ? "max-w-6xl" : "max-w-3xl")}
        >
          <div
            className={cn(
              "rounded-xl border border-border bg-card shadow-sm",
              isReportStep ? "p-0 border-transparent bg-transparent shadow-none" : "p-8 min-h-[520px]",
            )}
          >
            <StepComponent />
            {!isReportStep && <WizardNavigation />}
          </div>
          {isReportStep && (
            <div className="mt-6">
              <WizardNavigation />
            </div>
          )}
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
