import { ApiRequestError, apiBaseUrl } from "./client";

export type AssistantPreferences = {
  eventType?: string;
  guests?: number;
  budget?: number;
  food?: string;
};

export type AssistantHistoryItem = { role: "user" | "assistant"; content: string };

export type AssistantRecommendation = {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  description: string;
  pricePerPerson: number;
  minimumGuests: number;
  maximumGuests: number;
  estimatedTotal?: number;
  menuItems: string[];
  suggestedMenuItems: string[];
};

export type AssistantResponse = {
  message: string;
  preferences: AssistantPreferences;
  recommendations: AssistantRecommendation[];
  source: "gemini" | "catalog-fallback" | "faq";
};

/** Public assistant endpoint; no account is required to ask about packages or policies. */
export async function askCateringAssistant(input: {
  message: string;
  preferences?: AssistantPreferences;
  history?: AssistantHistoryItem[];
}): Promise<AssistantResponse> {
  const response = await fetch(`${apiBaseUrl()}/api/v1/assistant/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    cache: "no-store",
    body: JSON.stringify(input),
  });
  const body = (await response.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: AssistantResponse;
  } | null;
  if (!response.ok || !body?.success || !body.data) {
    throw new ApiRequestError(
      response.status || 500,
      body?.message ?? "The assistant is unavailable right now. Please try again.",
    );
  }
  return body.data;
}
