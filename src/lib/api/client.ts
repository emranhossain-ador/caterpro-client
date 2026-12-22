export class ApiRequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

export function apiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3030").replace(/\/$/, "");
}

type TokenResponse = { token?: string; expiresIn?: number; message?: string };
let cachedToken: string | null = null;
let tokenExpiresAt = 0;
let tokenRequest: Promise<string> | null = null;
let tokenGeneration = 0;

export function clearApiToken() {
  tokenGeneration += 1;
  cachedToken = null;
  tokenExpiresAt = 0;
  tokenRequest = null;
}

function isPublicRead(path: string, method: string) {
  if (method !== "GET") return false;
  const pathname = path.split("?", 1)[0];
  return pathname === "/categories"
    || pathname === "/catering-packages/public"
    || pathname.startsWith("/catering-packages/slug/");
}

async function getApiToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt) return cachedToken;
  if (tokenRequest) return tokenRequest;

  const generation = tokenGeneration;
  const request = (async () => {
    const response = await fetch("/api/api-token", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });
    const result = (await response.json().catch(() => null)) as TokenResponse | null;
    if (!response.ok || !result?.token) {
      throw new ApiRequestError(response.status, result?.message ?? "Could not authenticate with the API");
    }
    if (generation !== tokenGeneration) {
      throw new ApiRequestError(401, "The signed-in account changed; retry the request");
    }

    cachedToken = result.token;
    tokenExpiresAt = Date.now() + Math.max((result.expiresIn ?? 300) - 30, 30) * 1000;
    return result.token;
  })();
  tokenRequest = request;
  void request.finally(() => {
    if (tokenRequest === request) tokenRequest = null;
  }).catch(() => undefined);

  return request;
}

async function sendRequest<T>(path: string, options: RequestInit | undefined, token?: string) {
  return fetch(`${apiBaseUrl()}/api/v1${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const method = (options?.method ?? "GET").toUpperCase();
  const publicRead = isPublicRead(path, method);

  let res: Response;
  if (publicRead) {
    res = await sendRequest<T>(path, options);
  } else {
    if (typeof window === "undefined") {
      throw new ApiRequestError(401, "Private API requests require a signed-in browser session");
    }

    let token = await getApiToken();
    res = await sendRequest<T>(path, options, token);
    if (res.status === 401) {
      cachedToken = null;
      tokenExpiresAt = 0;
      token = await getApiToken(true);
      res = await sendRequest<T>(path, options, token);
    }
  }

  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  const message = json?.message ?? "Request failed";

  if (!res.ok || !json?.success) {
    throw new ApiRequestError(res.status, message);
  }

  return json.data as T;
}
