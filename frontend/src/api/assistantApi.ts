import { authedRequest } from "./authedRequest";
import type { AssistantReply, ChatMessage } from "../types/assistant";

export const assistantApi = {
  /** Whether the backend can answer (a Gemini key is configured). */
  status: () => authedRequest<{ available: boolean }>("/assistant/status"),

  /** Sends the conversation so far (last message is the user's). The backend adds the user's data and recipes. */
  chat: (messages: ChatMessage[], language: "en" | "de") =>
    authedRequest<AssistantReply>("/assistant/chat", {
      method: "POST",
      body: { language, messages: messages.map(({ role, content }) => ({ role, content })) },
    }),
};
