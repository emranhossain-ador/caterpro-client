"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Minus, Send, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { askAssistant, type Preferences } from "@/services/assistant.service";
import { cn } from "@/lib/utils";

type Message = { from: "user" | "bot"; text: string; packageIds?: string[] };
const WELCOME: Message = { from: "bot", text: "Hello! I am CaterPro Assistant (a demo that matches our listed packages). Tell me your event type, guest count, budget or food preference." };
const SUGGESTIONS = ["Suggest a package for my wedding.", "I need catering for 100 guests.", "Show packages under 50,000 BDT.", "What is your booking process?", "When can I make payment?"];
const KEY = "caterpro-chat";

export function Assistant() {
  const { packages } = useStore();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [prefs, setPrefs] = useState<Preferences>({});
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { const s = sessionStorage.getItem(KEY); if (s) { const v = JSON.parse(s); setMessages(v.messages); setPrefs(v.prefs); } } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ messages, prefs })); } catch { /* ignore */ }
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, prefs, typing, open]);

  async function send(value: string) {
    const message = value.trim();
    if (!message || typing) return;
    setMessages((m) => [...m, { from: "user", text: message }]);
    setText("");
    setTyping(true);
    const reply = await askAssistant(message, prefs, packages);
    setPrefs(reply.preferences);
    setMessages((m) => [...m, { from: "bot", text: reply.text, packageIds: reply.packageIds }]);
    setTyping(false);
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section role="dialog" aria-label="CaterPro Assistant" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
            initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed right-3 bottom-22 z-40 flex h-[min(34rem,calc(100dvh-7rem))] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:right-6">
            <header className="flex items-center gap-2 bg-[#145c45] px-4 py-3 text-white">
              <Sparkles className="size-4 text-[#d5a85b]" />
              <h2 className="flex-1 text-sm font-semibold">CaterPro Assistant</h2>
              <Button variant="ghost" size="icon" aria-label="Clear chat" className="hover:bg-white/15" onClick={() => { setMessages([WELCOME]); setPrefs({}); }}><Trash2 /></Button>
              <Button variant="ghost" size="icon" aria-label="Minimize chat" className="hover:bg-white/15" onClick={() => setOpen(false)}><Minus /></Button>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line animate-[rise_.25s_ease]", m.from === "user" ? "ml-auto rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted")}>
                  {m.text}
                  {m.packageIds?.map((id) => {
                    const p = packages.find((x) => x.id === id);
                    return p && <Link key={id} href={`/packages/${id}`} className="mt-2 block rounded-lg border bg-card px-3 py-2 text-foreground hover:border-gold">View {p.name} →</Link>;
                  })}
                </div>
              ))}
              {typing && (
                <div className="flex w-16 justify-center gap-1 rounded-2xl bg-muted py-3.5">
                  <span className="sr-only">Assistant is typing</span>
                  {[0, 150, 300].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              )}
              <div ref={end} />
            </div>
            <div className="flex gap-2 overflow-x-auto border-t px-3 py-2">
              {SUGGESTIONS.map((s) => <button key={s} type="button" disabled={typing} onClick={() => send(s)} className="shrink-0 rounded-full border px-3 py-1.5 text-xs hover:border-gold">{s}</button>)}
            </div>
            <form className="flex gap-2 p-3 pt-1" onSubmit={(e) => { e.preventDefault(); send(text); }}>
              <Input autoFocus aria-label="Message" placeholder="e.g. birthday, 40 people, ৳30000" value={text} onChange={(e) => setText(e.target.value)} />
              <Button type="submit" size="icon" className="size-10" aria-label="Send" disabled={typing || !text.trim()}><Send /></Button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <Button variant="gold" aria-label={open ? "Close assistant" : "Open CaterPro Assistant"} aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="fixed right-3 bottom-5 z-40 size-14 shadow-xl sm:right-6 [&_svg]:size-6">
        <MessageCircle />
      </Button>
    </>
  );
}
