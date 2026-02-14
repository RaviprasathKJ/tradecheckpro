import type {
  RunCreatePayload,
  RunStatusResponse,
  StrategySuggestionResponse,
  InterpretationResponse,
  StrategySuggestionRequest,
  InterpretationRequest,
} from "@shared/types";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`API error (${response.status}): ${errorBody}`);
  }
  return response.json() as Promise<T>;
}

export interface UploadResponse {
  id: string;
  filename: string;
  fileType: string;
  sizeBytes: number;
  columns: string[];
  rowCount: number;
  columnCount: number;
  status: string;
}

export async function uploadFile(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/uploads`, {
    method: "POST",
    body: formData,
  });

  return handleResponse<UploadResponse>(response);
}

export async function createRun(payload: RunCreatePayload): Promise<RunStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/runs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse(response);
}

export async function getRun(runId: string): Promise<RunStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/runs/${runId}`);
  return handleResponse(response);
}

export async function requestStrategySuggestion(
  payload: StrategySuggestionRequest,
): Promise<StrategySuggestionResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ai/suggest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function requestInterpretation(
  payload: InterpretationRequest,
): Promise<InterpretationResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ai/interpret`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}
