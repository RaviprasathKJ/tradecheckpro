import { create } from "zustand";
import type {
  RunCreatePayload,
  RunStatusResponse,
  StrategySuggestionResponse,
  InterpretationResponse,
  AIStrategySummary,
  AIInterpretationThread,
} from "@shared/types";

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
    uploadId: string | null;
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
    config: Record<string, unknown>;
    aiSuggestion?: StrategySuggestionResponse | null;
  };

  splitData: {
    trainRatio: number;
    testRatio: number;
    walkForwardEnabled: boolean;
    walkForwardFolds: number;
    anchoredWalkForward: boolean;
  };

  regimeData: {
    regime: string;
  };

  frictionData: {
    slippage: number;
    commission: number;
    // Indian market specific frictions (per research paper Table I)
    stt: number;
    stampDuty: number;
    gst: number;
    exchangeFees: number;
  };

  goToStep: (step: WizardStep) => void;
  nextStep: () => void;
  prevStep: () => void;

  setUploadData: (data: Partial<WizardState["uploadData"]>) => void;
  setStrategyData: (data: Partial<WizardState["strategyData"]>) => void;
  setSplitData: (data: Partial<WizardState["splitData"]>) => void;
  setRegimeData: (data: Partial<WizardState["regimeData"]>) => void;
  setFrictionData: (data: Partial<WizardState["frictionData"]>) => void;

  runData: {
    runId: string | null;
    status: RunStatusResponse["status"] | null;
    error: string | null;
    metrics: Record<string, unknown> | null;
    suggestions: string[];
    aiStrategy: AIStrategySummary;
    aiThreads: AIInterpretationThread[];
    activeThreadId: string | null;
    isSuggesting: boolean;
    isInterpreting: boolean;
    aiError: string | null;
  };

  setRunData: (data: Partial<WizardState["runData"]>) => void;
  appendAIThread: (thread: AIInterpretationThread) => void;
  updateAIThread: (id: string, response: InterpretationResponse) => void;
  setAIActiveThread: (id: string | null) => void;

  getPayload: () => RunCreatePayload;

  reset: () => void;
}

export const useWizardStore = create<WizardState>((set, get) => ({
  currentStep: "upload",
  stepIndex: 0,
  direction: 0,

  uploadData: {
    fileObj: null,
    fileName: null,
    uploadId: null,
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
    config: {},
    aiSuggestion: null,
  },

  splitData: {
    trainRatio: 70,
    testRatio: 30,
    walkForwardEnabled: false,
    walkForwardFolds: 5,
    anchoredWalkForward: false,
  },

  regimeData: {
    regime: "bull",
  },

  // Default Indian market friction values per research paper Table I
  frictionData: {
    slippage: 0.1,        // 0.1% slippage
    commission: 0.03,     // 0.03% brokerage (typical discount broker)
    stt: 0.1,             // 0.1% STT for delivery trades
    stampDuty: 0.015,     // 0.015% stamp duty (varies by state)
    gst: 18,              // 18% GST on brokerage
    exchangeFees: 0.00325, // NSE transaction charges
  },

  runData: {
    runId: null,
    status: null,
    error: null,
    metrics: null,
    suggestions: [],
    aiStrategy: {
      recommendation: null,
      lastUpdated: null,
    },
    aiThreads: [],
    activeThreadId: null,
    isSuggesting: false,
    isInterpreting: false,
    aiError: null,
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

  setRunData: (data) =>
    set((state) => ({ runData: { ...state.runData, ...data } })),

  appendAIThread: (thread) =>
    set((state) => ({ runData: { ...state.runData, aiThreads: [...state.runData.aiThreads, thread] } })),

  updateAIThread: (id, response) =>
    set((state) => ({
      runData: {
        ...state.runData,
        aiThreads: state.runData.aiThreads.map((thread) =>
          thread.id === id ? { ...thread, response } : thread,
        ),
      },
    })),

  setAIActiveThread: (id) =>
    set((state) => ({ runData: { ...state.runData, activeThreadId: id } })),

  getPayload: () => {
    const state = get();
    if (!state.uploadData.uploadId) {
      throw new Error("Upload data missing");
    }
    return {
      uploadId: state.uploadData.uploadId,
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
        uploadId: null,
        fileSize: null,
        fileType: null,
        parsedData: null,
        rowCount: null,
        columnCount: null,
        columns: null,
        validated: false,
        error: null,
      },
      strategyData: { id: "", name: "", type: "", config: {}, aiSuggestion: null },
      splitData: { 
        trainRatio: 70, 
        testRatio: 30,
        walkForwardEnabled: false,
        walkForwardFolds: 5,
        anchoredWalkForward: false,
      },
      regimeData: { regime: "bull" },
      frictionData: { 
        slippage: 0.1, 
        commission: 0.03,
        stt: 0.1,
        stampDuty: 0.015,
        gst: 18,
        exchangeFees: 0.00325,
      },
      runData: {
        runId: null,
        status: null,
        error: null,
        metrics: null,
        suggestions: [],
        aiStrategy: { recommendation: null, lastUpdated: null },
        aiThreads: [],
        activeThreadId: null,
        isSuggesting: false,
        isInterpreting: false,
        aiError: null,
      },
    }),
}));

export const WIZARD_STEPS = STEPS;
