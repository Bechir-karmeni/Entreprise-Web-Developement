import { createContext, useContext } from "react";

/** Opens the assistant panel; with a question, it is sent right away. */
export const AssistantContext = createContext<(question?: string) => void>(() => {});

export function useAssistant() {
  return useContext(AssistantContext);
}
