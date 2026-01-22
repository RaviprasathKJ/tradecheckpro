import { create } from 'zustand';

export type WizardStep = 'upload' | 'strategy' | 'split' | 'regime' | 'friction' | 'report';

const STEPS: WizardStep[] = ['upload', 'strategy', 'split', 'regime', 'friction', 'report'];

interface WizardState {
  currentStep: WizardStep;
  stepIndex: number;
  direction: number;
  uploadData: { fileName: string | null; fileSize: number | null };
  strategyData: { name: string; type: string };
  splitData: { trainRatio: number; testRatio: number };
  regimeData: { regime: string };
  frictionData: { slippage: number; commission: number };
  goToStep: (step: WizardStep) => void;
  nextStep: () => void;
  prevStep: () => void;
  setUploadData: (data: Partial<WizardState['uploadData']>) => void;
  setStrategyData: (data: Partial<WizardState['strategyData']>) => void;
  setSplitData: (data: Partial<WizardState['splitData']>) => void;
  setRegimeData: (data: Partial<WizardState['regimeData']>) => void;
  setFrictionData: (data: Partial<WizardState['frictionData']>) => void;
  reset: () => void;
}

export const useWizardStore = create<WizardState>((set, get) => ({
  currentStep: 'upload',
  stepIndex: 0,
  direction: 0,
  uploadData: { fileName: null, fileSize: null },
  strategyData: { name: '', type: 'momentum' },
  splitData: { trainRatio: 70, testRatio: 30 },
  regimeData: { regime: 'bull' },
  frictionData: { slippage: 0.1, commission: 0.01 },

  goToStep: (step) => {
    const newIndex = STEPS.indexOf(step);
    const currentIndex = get().stepIndex;
    set({
      currentStep: step,
      stepIndex: newIndex,
      direction: newIndex > currentIndex ? 1 : -1,
    });
  },

  nextStep: () => {
    const { stepIndex } = get();
    if (stepIndex < STEPS.length - 1) {
      set({
        currentStep: STEPS[stepIndex + 1],
        stepIndex: stepIndex + 1,
        direction: 1,
      });
    }
  },

  prevStep: () => {
    const { stepIndex } = get();
    if (stepIndex > 0) {
      set({
        currentStep: STEPS[stepIndex - 1],
        stepIndex: stepIndex - 1,
        direction: -1,
      });
    }
  },

  setUploadData: (data) =>
    set((state) => ({ uploadData: { ...state.uploadData, ...data } })),

  setStrategyData: (data) =>
    set((state) => ({ strategyData: { ...state.strategyData, ...data } })),

  setSplitData: (data) =>
    set((state) => ({ splitData: { ...state.splitData, ...data } })),

  setRegimeData: (data) =>
    set((state) => ({ regimeData: { ...state.regimeData, ...data } })),

  setFrictionData: (data) =>
    set((state) => ({ frictionData: { ...state.frictionData, ...data } })),

  reset: () =>
    set({
      currentStep: 'upload',
      stepIndex: 0,
      direction: 0,
      uploadData: { fileName: null, fileSize: null },
      strategyData: { name: '', type: 'momentum' },
      splitData: { trainRatio: 70, testRatio: 30 },
      regimeData: { regime: 'bull' },
      frictionData: { slippage: 0.1, commission: 0.01 },
    }),
}));

export const WIZARD_STEPS = STEPS;
