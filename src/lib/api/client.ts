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

function apiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3030").replace(/\/$/, "");
}

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}/api/v1${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  const message = json?.message ?? "Request failed";

  if (!res.ok || !json?.success) {
    throw new ApiRequestError(res.status, message);
  }

  return json.data as T;
}
