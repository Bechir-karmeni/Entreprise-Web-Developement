import { authedRequest } from "./authedRequest";
import type { FridgeItem, FridgeRecommendation, PromptRecommendation } from "../types/recommendation";

export const recommendationApi = {
  fromPrompt: (text: string) =>
    authedRequest<PromptRecommendation>("/recommendations/prompt", { method: "POST", body: { text } }),
  fromFridge: () => authedRequest<FridgeRecommendation>("/recommendations/fridge"),
};

export const fridgeApi = {
  list: () => authedRequest<FridgeItem[]>("/fridge"),
  add: (name: string) => authedRequest<FridgeItem>("/fridge", { method: "POST", body: { name } }),
  remove: (id: string) => authedRequest<void>(`/fridge/${id}`, { method: "DELETE" }),
  /** The backend sends the photo to the AI service and returns the food names it sees. */
  scan: (input: { imageBase64: string; mimeType: string; language: string }) =>
    authedRequest<string[]>("/fridge/scan", { method: "POST", body: input }),
};
