import axios from "axios";
import type { AxiosResponse } from "axios";

const defaultServerUrl = "http://localhost:4000";

const serverUrl = (
  process.env.NEXT_PUBLIC_HTTP_SERVER ?? defaultServerUrl
).replace(/\/$/, "");

const api = axios.create({
  baseURL: `${serverUrl}/api`,
  withCredentials: true,
  headers: { "Cache-Control": "no-store" },
});

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const requestConfig = (init: RequestInit) => {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return {
    method: init.method,
    data: init.body,
    headers: Object.fromEntries(headers.entries()),
    signal: init.signal ?? undefined,
  };
};

const errorFromAxios = (error: unknown): never => {
  if (axios.isAxiosError<unknown>(error)) {
    const axiosError = error;
    const response = axiosError.response;
    const payload = response?.data;
    const message =
      payload !== null &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : response
          ? `Request failed with status ${response.status}.`
          : axiosError.message || "Unable to connect to the Kambaz server.";
    throw new ApiError(message, response?.status ?? 0);
  }

  throw error;
};

export const apiRequest = async (
  path: string,
  init: RequestInit = {},
): Promise<AxiosResponse<unknown>> => {
  try {
    return await api.request({
      url: path,
      ...requestConfig(init),
    });
  } catch (error: unknown) {
    return errorFromAxios(error);
  }
};

export const apiJson = async (path: string, init: RequestInit = {}) => {
  const response = await apiRequest(path, init);
  return response.data;
};

export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;
