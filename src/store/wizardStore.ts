import { create } from "zustand";

export type WizardStep =
  | "upload"
  | "strategy"
  | "split"
  | "regime"
  | "friction"
  | "report";

const STEPS: WizardStep[] = [
  "upload",
  "strategy",
  "split",
  "regime",
  "friction",
  "report",
];

interface WizardState {
  currentStep: WizardStep;
  stepIndex: number;
  direction: number;

  uploadData: {
    fileObj: File | null;
    fileName: string | null;
    fileSize: number | null;
    validated: boolean;
  };

  strategyData: {
    id: string; // e.g. 'momentum'
    name: string; // user label
    family: "rule" | "ml"; // good for backend branching
  };
  splitData: {
    trainRatio: number;
    testRatio: number;
  };

  regimeData: {
    k: number; // number of regimes (clusters)
  };

  frictionData: {
    slippage: number;
    commission: number;
  };

  goToStep: (step: WizardStep) => void;
  nextStep: () => void;
  prevStep: () => void;

  setUploadData: (data: Partial<WizardState["uploadData"]>) => void;
  setStrategyData: (data: Partial<WizardState["strategyData"]>) => void;
  setSplitData: (data: Partial<WizardState["splitData"]>) => void;
  setRegimeData: (data: Partial<WizardState["regimeData"]>) => void;
  setFrictionData: (data: Partial<WizardState["frictionData"]>) => void;

  getPayload: () => any;

  reset: () => void;
}

export const useWizardStore = create<WizardState>((set, get) => ({
  currentStep: "upload",
  stepIndex: 0,
  direction: 0,

  uploadData: {
    fileObj: null,
    fileName: null,
    fileSize: null,
    validated: false,
  },

  strategyData: {
    id: "",
    name: "",
    family: "rule",
  },

  splitData: {
    trainRatio: 70,
    testRatio: 30,
  },

  regimeData: {
    k: 3,
  },

  frictionData: {
    slippage: 0.1,
    commission: 0.01,
  },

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

  getPayload: () => {
    const state = get();
    return {
      upload: state.uploadData,
      strategy: state.strategyData,
      split: state.splitData,
      regime: state.regimeData,
      friction: state.frictionData,
    };
  },

  reset: () =>
    set({
      currentStep: "upload",
      stepIndex: 0,
      direction: 0,
      uploadData: {
        fileObj: null,
        fileName: null,
        fileSize: null,
        validated: false,
      },
      strategyData: { id: "", name: "", family: "rule" },
      splitData: { trainRatio: 70, testRatio: 30 },
      regimeData: { k: 3 },
      frictionData: { slippage: 0.1, commission: 0.01 },
    }),
}));

export const WIZARD_STEPS = STEPS;
