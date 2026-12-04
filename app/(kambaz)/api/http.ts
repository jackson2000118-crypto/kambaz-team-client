const defaultServerUrl = "http://localhost:4000";

const serverUrl = (
  process.env.NEXT_PUBLIC_HTTP_SERVER ?? defaultServerUrl
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const readErrorMessage = async (response: Response) => {
  const fallback = `Request failed with status ${response.status}.`;

  try {
    const payload: unknown = await response.json();
    if (
      payload !== null &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
    ) {
      return payload.message;
    }
  } catch {
    return fallback;
  }

  return fallback;
};

export const apiRequest = async (
  path: string,
  init: RequestInit = {},
) => {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${serverUrl}/api${path}`, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  return response;
};

export const apiJson = async (path: string, init: RequestInit = {}) => {
  const response = await apiRequest(path, init);
  const payload: unknown = await response.json();
  return payload;
};

export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;
