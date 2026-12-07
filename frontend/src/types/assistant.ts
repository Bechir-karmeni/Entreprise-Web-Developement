export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** App recipes the assistant named in this answer. */
  sources?: AssistantSource[];
}

export interface AssistantSource {
  id: string;
  name: string;
  calories: number;
  prepMinutes: number;
}

export interface AssistantReply {
  reply: string;
  sources: AssistantSource[];
}
