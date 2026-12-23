"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Minus, Send, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { askCateringAssistant, ApiRequestError, type AssistantPreferences, type AssistantRecommendation } from "@/lib/api";
import { cn } from "@/lib/utils";

type Message = { from: "user" | "bot"; text: string; recommendations?: AssistantRecommendation[]; isError?: boolean };
const WELCOME: Message = {
  from: "bot",
  text: "Hello! I am CaterPro Assistant. Tell me your event type, guest count, budget or food preference, and I will suggest suitable published packages. I can also explain booking and payment.",
};
const SUGGESTIONS = [
  "Birthday party, 80 guests, budget 40,000 BDT",
  "Suggest a wedding package for 200 guests",
  "Show packages under 50,000 BDT",
  "What is your booking process?",
  "When can I make payment?",
];
const KEY = "caterpro-chat-v2";

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [preferences, setPreferences] = useState<AssistantPreferences>({});
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) {
        const value = JSON.parse(saved) as { messages?: Message[]; preferences?: AssistantPreferences };
        if (Array.isArray(value.messages) && value.messages.length) setMessages(value.messages);
        if (value.preferences && typeof value.preferences === "object") setPreferences(value.preferences);
      }
    } catch { /* ignore unreadable chat state */ }
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ messages, preferences })); } catch { /* ignore quota errors */ }
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, preferences, typing, open]);

  function reset() {
    setMessages([WELCOME]);
    setPreferences({});
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  }

  async function send(value: string) {
    const message = value.trim();
    if (!message || typing) return;

    const history = messages
      .filter((item) => !item.isError)
      .slice(-8)
      .map((item) => ({ role: item.from === "user" ? "user" as const : "assistant" as const, content: item.text }));
    setMessages((current) => [...current, { from: "user", text: message }]);
    setText("");
    setTyping(true);
    try {
      const reply = await askCateringAssistant({ message, preferences, history });
      setPreferences(reply.preferences);
      setMessages((current) => [...current, {
        from: "bot",
        text: reply.message,
        recommendations: reply.recommendations,
      }]);
    } catch (error) {
      const description = error instanceof ApiRequestError
        ? error.status === 429
          ? "You have sent many messages. Please wait a few minutes and try again."
          : error.message
        : "I could not reach the assistant. Check your connection and try again.";
      setMessages((current) => [...current, {
        from: "bot",
        isError: true,
        text: `${description} You can still browse packages, or try again in a moment.`,
      }]);
    } finally {
      setTyping(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="CaterPro Assistant"
            onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed right-3 bottom-22 z-40 flex h-[min(36rem,calc(100dvh-7rem))] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:right-6"
          >
            <header className="flex items-center gap-2 bg-[#145c45] px-4 py-3 text-white">
              <Sparkles className="size-4 text-[#d5a85b]" />
              <h2 className="flex-1 text-sm font-semibold">CaterPro Assistant</h2>
              <Button variant="ghost" size="icon" aria-label="Clear chat" className="hover:bg-white/15" onClick={reset}><Trash2 /></Button>
              <Button variant="ghost" size="icon" aria-label="Minimize chat" className="hover:bg-white/15" onClick={() => setOpen(false)}><Minus /></Button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line animate-[rise_.25s_ease]",
                    message.from === "user"
                      ? "ml-auto rounded-br-sm bg-primary text-primary-foreground"
                      : message.isError
                        ? "flex gap-2 rounded-bl-sm border border-danger/25 bg-danger/5 text-danger"
                        : "rounded-bl-sm bg-muted",
                  )}
                >
                  {message.isError && <TriangleAlert className="mt-0.5 size-4 shrink-0" />}
                  <span className="min-w-0">
                    {message.text}
                    {!!message.recommendations?.length && (
                      <span className="mt-2 block space-y-2">
                        {message.recommendations.map((recommendation) => (
                          <Link key={recommendation.id} href={`/packages/${recommendation.slug}`} className="block rounded-xl border bg-card p-3 text-foreground transition-colors hover:border-gold">
                            <span className="block font-medium">{recommendation.name}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {recommendation.categoryName} · ৳{recommendation.pricePerPerson.toLocaleString("en-IN")}/person · min {recommendation.minimumGuests} guests
                            </span>
                            {recommendation.estimatedTotal !== undefined && (
                              <span className="mt-1 block text-xs">Estimated total: <strong>৳{recommendation.estimatedTotal.toLocaleString("en-IN")}</strong></span>
                            )}
                            {!!recommendation.suggestedMenuItems.length && (
                              <span className="mt-1 block text-xs text-muted-foreground">Menu ideas: {recommendation.suggestedMenuItems.join(", ")}</span>
                            )}
                            <span className="mt-1 block text-xs font-medium text-primary">View package →</span>
                          </Link>
                        ))}
                      </span>
                    )}
                  </span>
                </div>
              ))}
              {typing && (
                <div className="flex w-16 justify-center gap-1 rounded-2xl bg-muted py-3.5">
                  <span className="sr-only">Assistant is typing</span>
                  {[0, 150, 300].map((delay) => <span key={delay} className="size-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${delay}ms` }} />)}
                </div>
              )}
              <div ref={end} />
            </div>

            <div className="flex gap-2 overflow-x-auto border-t px-3 py-2">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" disabled={typing} onClick={() => void send(suggestion)} className="shrink-0 rounded-full border px-3 py-1.5 text-xs hover:border-gold disabled:opacity-60">
                  {suggestion}
                </button>
              ))}
            </div>
            <form className="flex gap-2 p-3 pt-1" onSubmit={(event) => { event.preventDefault(); void send(text); }}>
              <Input autoFocus aria-label="Message" placeholder="e.g. birthday, 80 people, ৳40000" value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} />
              <Button type="submit" size="icon" className="size-10 shrink-0" aria-label="Send" disabled={typing || !text.trim()}><Send /></Button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <Button
        variant="gold"
        aria-label={open ? "Close assistant" : "Open CaterPro Assistant"}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="fixed right-3 bottom-5 z-40 size-14 shadow-xl sm:right-6 [&_svg]:size-6"
      >
        <MessageCircle />
      </Button>
    </>
  );
}
