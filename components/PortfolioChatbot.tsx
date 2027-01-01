"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Send, X } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! How can I assist you today? Feel free to ask about skills, experience, qualifications, or certifications.",
};

function renderMessageContent(content: string, onNavigate: () => void) {
  const parts = content.split(/(\/contact)/gi);
  return parts.map((part, idx) =>
    part.toLowerCase() === "/contact" ? (
      <Link
        key={idx}
        href="/contact"
        onClick={onNavigate}
        className="font-semibold underline decoration-indigo-400 underline-offset-2 hover:text-indigo-500 dark:decoration-cyan-400 dark:hover:text-cyan-300"
      >
        Contact page
      </Link>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function PortfolioChatbot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isHiddenRoute =
    pathname === "/login" || pathname.startsWith("/admin");

  useEffect(() => {
    if (open && !isHiddenRoute) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [open, isHiddenRoute, messages, loading]);

  if (isHiddenRoute) {
    return null;
  }

  const handleOpen = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput("");
    setLoading(false);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setMessages([]);
    setInput("");
    setLoading(false);
  };

  const handleToggle = () => {
    if (open) {
      handleClose();
    } else {
      handleOpen();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== "welcome")
        .map(({ role, content }) => ({ role, content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const json = (await res.json()) as { reply?: string; error?: string };

      const botReply: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content:
          res.ok && json.reply
            ? json.reply
            : json.error ??
              "Sorry, I don't have that information right now. Please use the /contact page.",
      };

      setMessages((prev) => (prev.length > 0 ? [...prev, botReply] : prev));
    } catch {
      setMessages((prev) =>
        prev.length > 0
          ? [
              ...prev,
              {
                id: `bot-err-${Date.now()}`,
                role: "assistant",
                content:
                  "Sorry, I couldn't connect right now. Please try again or reach out via /contact.",
              },
            ]
          : prev
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-3 bottom-3 z-50 flex flex-col items-end gap-2.5 sm:right-6 sm:bottom-6 sm:gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Portfolio AI Assistant"
          className="flex h-[min(28rem,calc(100dvh-5.5rem))] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-2xl shadow-slate-900/15 backdrop-blur-xl sm:h-[min(30rem,calc(100dvh-6.5rem))] sm:w-96 dark:border-slate-800/80 dark:bg-slate-900/95 dark:shadow-black/50"
        >
          {/* Header */}
          <div className="relative flex items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-indigo-600 to-cyan-500 px-4 py-3 text-white dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                <Bot className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-bold leading-tight">
                  Portfolio Assistant
                </h2>
                <p className="text-[11px] text-white/85">
                  Ask about skills, experience &amp; more
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close chat"
              title="Close and clear chat"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "rounded-br-md bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                        : "rounded-bl-md border border-slate-200/80 bg-slate-100/90 text-slate-800 dark:border-slate-700/70 dark:bg-slate-800/90 dark:text-slate-100"
                    }`}
                  >
                    {isUser
                      ? msg.content
                      : renderMessageContent(msg.content, handleClose)}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200/80 bg-slate-100/90 px-4 py-3 dark:border-slate-700/70 dark:bg-slate-800/90">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s] dark:bg-cyan-400" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s] dark:bg-cyan-400" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 dark:bg-cyan-400" />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200/80 bg-white/80 p-3 dark:border-slate-800/80 dark:bg-slate-950/60"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              maxLength={1000}
              disabled={loading}
              placeholder="Ask something..."
              onChange={(e) => setInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        title={open ? "Close chat" : "Ask AI Assistant"}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-xl shadow-indigo-500/35 transition-transform duration-200 hover:scale-105 active:scale-95 sm:h-14 sm:w-14"
      >
        {open ? (
          <X className="h-6 w-6" />
        ) : (
          <MessageCircle className="h-6 w-6" />
        )}
      </button>
    </div>
  );
}
