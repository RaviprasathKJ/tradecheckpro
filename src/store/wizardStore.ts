import { create } from "zustand";

export type WizardStep =
  | "upload"
  | "strategy"
  | "split"
  | "regime"
  | "friction"
  | "report";

export type FileType = "csv" | "xlsx" | "json" | null;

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
    fileSize: string | null;
    fileType: FileType;
    parsedData: Record<string, unknown>[] | null;
    rowCount: number | null;
    columnCount: number | null;
    columns: string[] | null;
    validated: boolean;
    error: string | null;
  };

  strategyData: {
    id: string;
    name: string;
    type: string;
  };

  splitData: {
    trainRatio: number;
    testRatio: number;
  };

  regimeData: {
    regime: string;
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

  getPayload: () => unknown;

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
    fileType: null,
    parsedData: null,
    rowCount: null,
    columnCount: null,
    columns: null,
    validated: false,
    error: null,
  },

  strategyData: {
    id: "",
    name: "",
    type: "",
  },

  splitData: {
    trainRatio: 70,
    testRatio: 30,
  },

  regimeData: {
    regime: "bull",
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
        fileType: null,
        parsedData: null,
        rowCount: null,
        columnCount: null,
        columns: null,
        validated: false,
        error: null,
      },
      strategyData: { id: "", name: "", type: "" },
      splitData: { trainRatio: 70, testRatio: 30 },
      regimeData: { regime: "bull" },
      frictionData: { slippage: 0.1, commission: 0.01 },
    }),
}));

export const WIZARD_STEPS = STEPS;
