"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bot, MessageCircle, Send, User, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

interface ChatApiResponse {
  success: boolean;
  message: string;
  data?: {
    message: string;
  };
}

const API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

const suggestedQuestions = [
  "Who can donate blood?",
  "How should I prepare for blood donation?",
  "What should I do after donating blood?",
];

const WELCOME_MESSAGE =
  "Hello! I'm the Vena blood donation assistant. I can help with donor eligibility, preparing for donation, and what to do after donating. For personal medical advice, please talk to a healthcare professional.";

export default function VenaBloodNetworkChatbot() {
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = React.useState(false);

  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      role: "assistant",
      content: WELCOME_MESSAGE,
    },
  ]);

  const [input, setInput] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Auto scroll to latest message
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isLoading, isOpen]);

  // Focus the composer when the panel opens; Escape closes it.
  React.useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Send message to backend
  const sendMessage = async (text?: string) => {
    const message = (text ?? input).trim();

    if (!message || isLoading) return;

    // Add user message
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: message,
      },
    ]);

    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/chat/general`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          message,
        }),
      });

      const data: ChatApiResponse = await response.json();

      // Check API error
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to get AI response.");
      }

      // IMPORTANT: Get actual Gemini response
      const aiReply = data.data?.message;

      if (!aiReply || typeof aiReply !== "string") {
        throw new Error("AI response is empty.");
      }

      // Show AI response in chat
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: aiReply,
        },
      ]);
    } catch (error) {
      console.error("Chatbot error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.6, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.6, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6"
          >
            <motion.div
              whileHover={reduceMotion ? undefined : { scale: 1.06 }}
              whileTap={reduceMotion ? undefined : { scale: 0.92 }}
            >
              <Button
                onClick={() => setIsOpen(true)}
                aria-label="Open Vena blood donation assistant"
                aria-expanded={isOpen}
                className="relative h-14 w-14 rounded-full bg-[#0a1930] shadow-xl shadow-slate-900/25 transition-colors hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
              >
                <MessageCircle className="h-6 w-6 text-white" />
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-0.5 flex size-3"
                >
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex size-3 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-950" />
                </span>
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label="Vena blood donation assistant"
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 28, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.95 }
            }
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            style={{ transformOrigin: "bottom right" }}
            className="fixed right-4 bottom-4 left-4 z-50 flex h-[min(600px,calc(100dvh-6rem))] flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-2xl shadow-slate-900/25 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[380px]"
          >
            {/* Header */}
            <div className="relative flex items-center justify-between overflow-hidden bg-[#0a1930] p-4 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 right-[12%] size-32 rounded-full bg-red-700/30 blur-3xl"
              />
              <div className="relative flex min-w-0 items-center gap-3">
                <span className="relative block size-10 shrink-0 overflow-hidden rounded-[10px] ring-1 ring-white/20">
                  <Image
                    src="/images/web-site-logo.png.png"
                    alt=""
                    width={313}
                    height={104}
                    priority
                    className="absolute top-0 left-0 h-10 w-auto max-w-none"
                  />
                </span>

                <div className="min-w-0">
                  <h3 className="truncate font-semibold">Vena Assistant</h3>
                  <p className="flex items-center gap-1.5 text-xs text-slate-300">
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 animate-pulse rounded-full bg-teal-400"
                    />
                    Blood donation helper · Online
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="relative shrink-0 text-white hover:bg-white/10 hover:text-white"
                aria-label="Close chatbot"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4"
            >
              {messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className={cn(
                    "flex gap-2",
                    message.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  {/* Bot Avatar */}
                  {message.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0a1930] text-white dark:bg-white dark:text-slate-900">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  {/* Message */}
                  <div
                    className={cn(
                      "max-w-[80%] break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                      message.role === "user"
                        ? "rounded-br-md bg-red-600 whitespace-pre-wrap text-white"
                        : "rounded-bl-md bg-muted text-foreground",
                    )}
                  >
                    {message.role === "assistant" ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ children }) => (
                            <p className="mb-2 last:mb-0">{children}</p>
                          ),
                          h1: ({ children }) => (
                            <p className="mt-3 mb-1.5 text-sm font-bold first:mt-0">
                              {children}
                            </p>
                          ),
                          h2: ({ children }) => (
                            <p className="mt-3 mb-1.5 text-sm font-bold first:mt-0">
                              {children}
                            </p>
                          ),
                          h3: ({ children }) => (
                            <p className="mt-3 mb-1.5 text-sm font-bold first:mt-0">
                              {children}
                            </p>
                          ),
                          h4: ({ children }) => (
                            <p className="mt-3 mb-1.5 text-sm font-bold first:mt-0">
                              {children}
                            </p>
                          ),
                          ul: ({ children }) => (
                            <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">
                              {children}
                            </ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">
                              {children}
                            </ol>
                          ),
                          strong: ({ children }) => (
                            <strong className="font-semibold text-foreground">
                              {children}
                            </strong>
                          ),
                          a: ({ href, children }) => (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-all text-red-700 underline underline-offset-2 dark:text-red-400"
                            >
                              {children}
                            </a>
                          ),
                          code: ({ children }) => (
                            <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-[0.85em]">
                              {children}
                            </code>
                          ),
                          pre: ({ children }) => (
                            <pre className="mb-2 overflow-x-auto rounded-lg bg-background/70 p-2 font-mono text-xs last:mb-0">
                              {children}
                            </pre>
                          ),
                          blockquote: ({ children }) => (
                            <blockquote className="mb-2 border-l-2 border-red-400 pl-3 text-muted-foreground italic last:mb-0">
                              {children}
                            </blockquote>
                          ),
                          hr: () => (
                            <hr className="my-3 border-border" />
                          ),
                          table: ({ children }) => (
                            <div className="mb-2 overflow-x-auto last:mb-0">
                              <table className="w-full border-collapse text-xs">
                                {children}
                              </table>
                            </div>
                          ),
                          th: ({ children }) => (
                            <th className="border border-border px-2 py-1 text-left font-semibold">
                              {children}
                            </th>
                          ),
                          td: ({ children }) => (
                            <td className="border border-border px-2 py-1">
                              {children}
                            </td>
                          ),
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      message.content
                    )}
                  </div>

                  {/* User Avatar */}
                  {message.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Loading */}
              {isLoading && (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0a1930] text-white dark:bg-white dark:text-slate-900">
                    <Bot className="h-4 w-4" />
                  </div>

                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          className="size-1.5 rounded-full bg-red-500"
                          animate={
                            reduceMotion ? undefined : { y: [0, -4, 0] }
                          }
                          transition={{
                            duration: 0.9,
                            repeat: Infinity,
                            delay: dot * 0.15,
                            ease: "easeInOut",
                          }}
                        />
                      ))}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Vena Assistant is typing…
                    </span>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Suggested Questions */}
            {messages.length === 1 && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.3 }}
                className="space-y-2 px-3 pb-3"
              >
                {suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={isLoading}
                    onClick={() => sendMessage(question)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950"
                  >
                    {question}
                  </button>
                ))}
              </motion.div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2 border-t border-border p-3"
            >
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about blood donation..."
                disabled={isLoading}
                maxLength={1000}
                aria-label="Message Vena Assistant"
                className="h-11 min-w-0 flex-1 rounded-xl"
              />

              <Button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="h-11 shrink-0 rounded-xl bg-red-600 px-3.5 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>

            {/* Disclaimer */}
            <div className="border-t border-border px-3 py-2">
              <p className="text-center text-[10px] leading-relaxed text-muted-foreground">
                General information from Vena Assistant — not medical advice.
                Please consult a healthcare professional for personal
                guidance.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
