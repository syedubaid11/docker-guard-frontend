"use client";

import { useState } from "react";
import { scans, type ChatMessage } from "../lib/api";

const suggestions = [
  "What should I fix first and why?",
  "Explain the top risk in simple words",
  "Which base image should I switch to?",
];

// AI Security Assistant: chat about this scan. The backend grounds Gemini in the scan's own results.
export default function Assistant({ scanId }: { scanId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    // The API accepts at most 20 messages, so only the latest ones are sent.
    const next = [...messages, { role: "user" as const, content }].slice(-19);
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);
    try {
      const { reply } = await scans.chat(scanId, next);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col rounded-md border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">AI security assistant</h2>
        <span className="font-mono text-[11px] text-dim">answers from this scan</span>
      </div>

      {messages.length === 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-md border border-line px-3 py-1.5 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <ul className="mt-5 max-h-96 space-y-4 overflow-y-auto" aria-live="polite">
          {messages.map((m, i) => (
            <li key={i} className={m.role === "user" ? "text-right" : ""}>
              <p
                className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-md px-3.5 py-2.5 text-left text-[14px] leading-relaxed ${
                  m.role === "user" ? "bg-fg text-bg" : "border border-line bg-bg text-fg"
                }`}
              >
                {m.content}
              </p>
            </li>
          ))}
          {loading && <li className="font-mono text-[12px] text-dim">Thinking…</li>}
        </ul>
      )}

      {error && <p className="mt-4 text-[13px] text-red-400">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-auto flex gap-2 pt-5"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask about this scan
        </label>
        <input
          id="assistant-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder="Ask about this scan, e.g. what is CVE-2023-4863?"
          className="min-w-0 flex-1 rounded-md border border-line bg-bg px-3.5 py-2.5 text-[14px] text-fg placeholder:text-dim focus:border-line-strong focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-md bg-fg px-4 py-2.5 text-[14px] font-medium text-bg transition-opacity disabled:opacity-40"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
