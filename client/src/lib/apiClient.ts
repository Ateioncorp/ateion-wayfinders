import { sessionHint } from "./sessionHint";
import type { ApiResponse, FieldError } from "@/types/api";

type QueryParams = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  query?: QueryParams;
  signal?: AbortSignal;
}

/** Carries a message that is safe to show, and field errors for forms. status 0 = no connection. */
export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

// In the browser, requests go to this site and Next.js passes them on. On the server there is no
// such origin, so Express is called directly (public data only: the visitor's cookies are not sent).
const baseUrl = () =>
  typeof window === "undefined" ? `${process.env.API_URL ?? "http://localhost:5000"}/api` : "/api";

const toQueryString = (query: QueryParams = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
};

/** On these paths a 401 means a wrong password, code or link, so renewing would not help. */
const renewsSession = (path: string) =>
  !path.startsWith("/auth/") || ["/auth/me", "/auth/logout", "/auth/mfa/setup"].includes(path);

let renewal: Promise<boolean> | undefined;

/**
 * Swaps the refresh cookie for a new session. The server ends a session when an old refresh cookie
 * is used again, so only one renewal may run at a time: shared in this tab, locked across tabs.
 */
const renewSession = () => {
  const renew = async () => {
    const response = await fetch(`${baseUrl()}/auth/refresh`, {
      method: "POST",
      credentials: "same-origin",
    });
    if (response.status === 401) sessionHint.clear();
    return response.ok;
  };
  const runAlone = async () =>
    navigator.locks ? await navigator.locks.request("wf-session", renew) : await renew();
  renewal ??= runAlone()
    .catch(() => false)
    .finally(() => (renewal = undefined));
  return renewal;
};

const request = async <T>(
  method: string,
  path: string,
  { query, signal }: RequestOptions = {},
  body?: unknown,
): Promise<T> => {
  const send = () =>
    fetch(`${baseUrl()}${path}${toQueryString(query)}`, {
      method,
      signal,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let response: Response;
  try {
    response = await send();
    if (
      response.status === 401 &&
      typeof window !== "undefined" &&
      sessionHint.get() &&
      renewsSession(path) &&
      (await renewSession())
    ) {
      response = await send();
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiRequestError("We could not reach the server. Check your connection.", 0);
  }

  const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !json?.status) {
    const errors = (json?.data as { errors?: FieldError[] } | null)?.errors;
    throw new ApiRequestError(
      json?.message || "Something went wrong. Please try again.",
      response.status,
      errors,
    );
  }
  return json.data;
};

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, options, body),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, options, body),
  put: <T>(path: string, body: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, options, body),
  delete: <T>(path: string, options?: RequestOptions) => request<T>("DELETE", path, options),
};
