import { useState, useRef, useEffect } from 'react';
import { X, Send, RotateCcw, Sparkles } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

const INTRO_GUEST = `Hi! I'm the Lesedi Assistant. I can answer questions about Mahlasedi, the application process, or how the system works. What would you like to know?`;
const INTRO_USER = (firstName) => `Hi ${firstName || 'there'}! I'm the Lesedi Assistant. Ask me anything about Mahlasedi or how to get something done in the system.`;

/**
 * Strip residual markdown tokens that sometimes leak through despite the system
 * prompt asking for plain text. Cheap, defensive, and avoids pulling in a markdown
 * renderer for what's a short conversational reply.
 */
function cleanReply(text) {
  if (!text) return '';
  return text
    // strip bold/italic markers
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    // headings
    .replace(/^#{1,6}\s+/gm, '')
    // bullet markers
    .replace(/^[\s]*[*\-•]\s+/gm, '• ')
    // numbered list to plain
    .replace(/^[\s]*\d+\.\s+/gm, '')
    // backtick code marks
    .replace(/`([^`]+)`/g, '$1')
    // collapse 3+ newlines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function Chatbot() {
  const { user } = useAuth();
  const intro = user ? INTRO_USER(user.firstName) : INTRO_GUEST;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: intro }]);
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Reset intro when auth state changes
  useEffect(() => {
    setMessages([{ role: 'assistant', content: user ? INTRO_USER(user.firstName) : INTRO_GUEST }]);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useMutation({
    mutationFn: (msgs) =>
      api.post('/chatbot', {
        messages: msgs,
        // Lightweight context the controller can use to tailor the system prompt
        context: user
          ? { authenticated: true, role: user.role, firstName: user.firstName }
          : { authenticated: false },
      }).then((r) => r.data.data.reply),
    onSuccess: (reply) => {
      setMessages((m) => [...m, { role: 'assistant', content: cleanReply(reply) }]);
    },
    onError: () => {
      setMessages((m) => [...m, { role: 'assistant', content: "Sorry, I had trouble responding just now. Please try again in a moment." }]);
    },
  });

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, send.isPending]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  const submit = (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || send.isPending) return;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    send.mutate(next);
  };

  const reset = () => {
    setMessages([{ role: 'assistant', content: user ? INTRO_USER(user.firstName) : INTRO_GUEST }]);
    setInput('');
  };

  return (
    <>
      {/* FAB (mobile) */}
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'md:hidden fixed bottom-20 right-4 z-30',
          'h-14 w-14 rounded-full',
          'bg-gold-gradient text-ink-900 shadow-card-hover',
          'flex items-center justify-center',
          'hover:scale-105 active:scale-95 transition-transform',
          open && 'hidden'
        )}
        aria-label="Open Lesedi Assistant"
      >
        <Sparkles size={22} strokeWidth={2.5} />
      </button>
      {/* Pill (desktop) */}
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'hidden md:flex fixed bottom-6 right-6 z-30',
          'items-center gap-2 px-5 py-3.5 rounded-full',
          'bg-gold-gradient text-ink-900 font-medium shadow-card-hover',
          'hover:scale-105 active:scale-95 transition-transform',
          open && 'md:hidden'
        )}
        aria-label="Open Lesedi Assistant"
      >
        <Sparkles size={18} strokeWidth={2.5} />
        <span className="text-sm">Ask Lesedi</span>
      </button>

      {open && (
        <div className={cn(
          'fixed z-50 flex flex-col',
          'bg-white dark:bg-ink-800 border border-ink-100 dark:border-ink-700 shadow-card-hover',
          'inset-x-2 bottom-2 top-16 rounded-2xl',
          'md:inset-auto md:bottom-6 md:right-6 md:top-auto md:w-[400px] md:h-[620px] md:rounded-2xl',
          'animate-slide-up md:animate-scale-in pb-safe'
        )}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-ink-700 bg-ink-900 text-parchment-50 rounded-t-2xl">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gold-gradient flex items-center justify-center text-ink-900">
                <Sparkles size={16} strokeWidth={2.5} />
              </div>
              <div>
                <p className="font-display text-base leading-none">Lesedi Assistant</p>
                <p className="text-[11px] text-parchment-200/60 mt-0.5">Powered by Gemini</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={reset} className="p-2 rounded-md hover:bg-ink-800 transition-colors text-parchment-200" aria-label="Clear chat">
                <RotateCcw size={14} />
              </button>
              <button onClick={() => setOpen(false)} className="p-2 rounded-md hover:bg-ink-800 transition-colors text-parchment-200" aria-label="Close">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  'max-w-[85%] px-4 py-2.5 rounded-2xl text-sm',
                  m.role === 'user'
                    ? 'ml-auto bg-ink-900 text-parchment-50 rounded-br-sm'
                    : 'mr-auto bg-parchment-100 dark:bg-ink-700 text-ink-800 dark:text-parchment-100 rounded-bl-sm'
                )}
              >
                <p className="whitespace-pre-wrap text-pretty leading-relaxed">{m.content}</p>
              </div>
            ))}
            {send.isPending && (
              <div className="mr-auto bg-parchment-100 dark:bg-ink-700 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '0ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '150ms' }} />
                <span className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-pulse" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={submit} className="px-3 pt-2 pb-3 border-t border-ink-100 dark:border-ink-700 flex items-end gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="input flex-1 !py-2.5 !min-h-[44px]"
              disabled={send.isPending}
            />
            <button
              type="submit"
              className="h-11 w-11 rounded-lg bg-ink-900 text-gold-400 dark:bg-gold-400 dark:text-ink-900 flex items-center justify-center shrink-0 disabled:opacity-50 hover:scale-105 active:scale-95 transition-transform"
              disabled={!input.trim() || send.isPending}
              aria-label="Send"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
