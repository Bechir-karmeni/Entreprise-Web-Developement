import { authedRequest } from "./authedRequest";
import type { FridgeItem, FridgeRecommendation, FridgeStats, PromptRecommendation } from "../types/recommendation";

export const recommendationApi = {
  fromPrompt: (text: string) =>
    authedRequest<PromptRecommendation>("/recommendations/prompt", { method: "POST", body: { text } }),
  fromFridge: () => authedRequest<FridgeRecommendation>("/recommendations/fridge"),
};

export const fridgeApi = {
  list: () => authedRequest<FridgeItem[]>("/fridge"),
  add: (name: string, expiresOn?: string) =>
    authedRequest<FridgeItem>("/fridge", { method: "POST", body: { name, expiresOn: expiresOn ?? null } }),
  setExpiry: (id: string, expiresOn: string | null) =>
    authedRequest<FridgeItem>(`/fridge/${id}`, { method: "PATCH", body: { expiresOn } }),
  /** Removes the item and counts it as eaten (USED) or thrown away (WASTED) in the waste score. */
  finish: (id: string, outcome: "USED" | "WASTED") =>
    authedRequest<void>(`/fridge/${id}/outcome`, { method: "POST", body: { outcome } }),
  remove: (id: string) => authedRequest<void>(`/fridge/${id}`, { method: "DELETE" }),
  stats: () => authedRequest<FridgeStats>("/fridge/stats"),
  /** The backend sends the photo to the AI service and returns the food names it sees. */
  scan: (input: { imageBase64: string; mimeType: string; language: string }) =>
    authedRequest<string[]>("/fridge/scan", { method: "POST", body: input }),
};
