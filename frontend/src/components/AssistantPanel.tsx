import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { assistantApi } from "../api/assistantApi";
import { ApiError } from "../api/http";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import type { ChatMessage } from "../types/assistant";
import { AssistantContext } from "./assistantContext";
import { ChatIcon, CloseIcon, SendIcon } from "./icons";

/**
 * Holds the assistant conversation for the whole signed-in session (in memory only, never in browser storage)
 * and renders the chat panel. Pages open it with useAssistant(), optionally with a question to send.
 */
export function AssistantProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<string | null>(null);

  // Signing out ends the conversation.
  useEffect(() => {
    if (status !== "authenticated") {
      setOpen(false);
      setMessages([]);
    }
  }, [status]);

  const openPanel = useCallback((question?: string) => {
    setOpen(true);
    if (question) setPending(question);
  }, []);

  return (
    <AssistantContext.Provider value={openPanel}>
      {children}
      {open && status === "authenticated" && (
        <AssistantPanel
          messages={messages}
          setMessages={setMessages}
          pending={pending}
          clearPending={() => setPending(null)}
          onClose={() => setOpen(false)}
        />
      )}
    </AssistantContext.Provider>
  );
}

function AssistantPanel({
  messages,
  setMessages,
  pending,
  clearPending,
  onClose,
}: {
  messages: ChatMessage[];
  setMessages: (update: (current: ChatMessage[]) => ChatMessage[]) => void;
  pending: string | null;
  clearPending: () => void;
  onClose: () => void;
}) {
  const { t, language } = useI18n();
  const a = t.assistant;
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    assistantApi
      .status()
      .then((result) => setAvailable(result.available))
      .catch(() => setAvailable(false));
  }, []);

  // Focus the input, close on Escape, give focus back when the panel closes.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || busy) return;
      setError(null);
      setDraft("");
      const conversation: ChatMessage[] = [...messages, { role: "user" as const, content: question }].slice(-20);
      // The model expects the conversation to start with a user message.
      while (conversation.length > 1 && conversation[0].role === "assistant") conversation.shift();
      setMessages(() => conversation);
      setBusy(true);
      try {
        const answer = await assistantApi.chat(conversation, language);
        setMessages((current) => [...current, { role: "assistant", content: answer.reply, sources: answer.sources }]);
      } catch (failure) {
        setError(failure instanceof ApiError ? failure.message : t.common.genericError);
      } finally {
        setBusy(false);
        inputRef.current?.focus();
      }
    },
    [busy, language, messages, setMessages, t.common.genericError],
  );

  // A question passed with open(question) is sent once the panel knows the assistant is available.
  useEffect(() => {
    if (pending && available) {
      clearPending();
      void send(pending);
    }
  }, [pending, available, clearPending, send]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 animate-fade-in bg-ink-900/30" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-title"
        className="relative flex h-full w-full animate-fade-in flex-col border-l border-ink-900/20 bg-canvas shadow-overlay sm:w-[28rem]"
      >
        <header className="flex items-start justify-between gap-3 border-b-2 border-ink-900 px-5 py-4">
          <div>
            <h2 id="assistant-title" className="font-serif text-2xl font-normal">
              {a.title}
            </h2>
            <p className="text-xs text-ink-600">{a.subtitle}</p>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button type="button" className="btn-ghost btn-sm whitespace-nowrap" onClick={() => setMessages(() => [])} disabled={busy}>
                {a.newChat}
              </button>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.common.dismiss}>
              <CloseIcon />
            </button>
          </div>
        </header>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
          {available === false && <p className="alert-warning">{a.notSetUp}</p>}

          {messages.length === 0 && available !== false && (
            <div>
              <p className="text-sm text-ink-700">{a.intro}</p>
              <p className="eyebrow mt-5">{a.tryAsking}</p>
              <ul className="mt-2 space-y-2">
                {a.suggestions.map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onClick={() => void send(suggestion)}
                      disabled={!available || busy}
                      className="w-full rounded border border-ink-900/20 bg-white px-3 py-2.5 text-left text-sm transition-colors hover:border-ink-900 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((message, index) =>
            message.role === "user" ? (
              <div key={index} className="ml-8 rounded bg-ink-900 px-3.5 py-2.5 text-sm text-white">
                {message.content}
              </div>
            ) : (
              <div key={index} className="mr-4 animate-fade-in">
                <p className="eyebrow mb-1">NutriDay</p>
                <FormattedReply text={message.content} />
                {message.sources && message.sources.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {message.sources.map((source) => (
                      <li key={source.id}>
                        <Link
                          to={`/recipes/${source.id}`}
                          onClick={onClose}
                          className="flex items-center justify-between gap-3 rounded border border-ink-900/20 bg-white px-3 py-2 text-sm transition-colors hover:border-ink-900"
                        >
                          <span className="font-medium">{source.name}</span>
                          <span className="font-mono text-xs text-ink-600">
                            {source.calories} kcal · {source.prepMinutes} min
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ),
          )}

          {busy && (
            <div className="flex items-center gap-1.5 text-ink-500" role="status" aria-label={a.thinking}>
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="h-2 w-2 animate-pulse rounded-full bg-ink-400" style={{ animationDelay: `${dot * 150}ms` }} />
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="alert-error">
              {error}
            </p>
          )}
        </div>

        <form
          className="border-t border-ink-900/15 px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <label htmlFor="assistant-input" className="sr-only">
            {a.inputLabel}
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="assistant-input"
              ref={inputRef}
              rows={2}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
              placeholder={a.placeholder}
              disabled={available === false}
              className="input min-h-[3rem] flex-1 resize-none py-2.5"
            />
            <button type="submit" className="btn-primary h-12 w-12 px-0" disabled={!draft.trim() || busy || !available} aria-label={a.send}>
              <SendIcon className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-500">{a.disclaimer}</p>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/** Plain-text reply with paragraphs and "- " lists. No HTML from the model is rendered. */
function FormattedReply({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length > 0) {
      blocks.push(
        <ul key={`l${blocks.length}`} className="list-disc space-y-1 pl-5">
          {list.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of text.replace(/\*\*/g, "").split("\n")) {
    const line = raw.trim();
    if (/^[-*•]\s+/.test(line)) {
      list.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }
    flush();
    if (line) blocks.push(<p key={`p${blocks.length}`}>{line}</p>);
  }
  flush();
  return <div className="space-y-2 text-sm leading-relaxed text-ink-900">{blocks}</div>;
}

/** Round button in the corner of every app page that opens the assistant. */
export function AssistantButton({ label, onOpen }: { label: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="fixed bottom-20 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full border border-ink-900 bg-white px-4 text-sm font-medium text-ink-900 shadow-overlay transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-ink-50 active:scale-95 md:bottom-6 md:right-6"
    >
      <ChatIcon className="h-5 w-5" />
      <span className="max-sm:sr-only">{label}</span>
    </button>
  );
}
