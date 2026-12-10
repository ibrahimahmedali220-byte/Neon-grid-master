import React, { useState, useRef, useEffect, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, Loader2, Copy, Check, ArrowLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { sanitizeSafeUrl, sanitizeTextInput } from '@/lib/resilience';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-assistant`;
const STORAGE_KEY = 'ttt-ai-chat-messages';
const EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours

// Load messages from localStorage, filtering out expired ones
const loadMessages = (): Message[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed: Message[] = JSON.parse(saved);
    const now = Date.now();
    return parsed.filter(m => now - m.timestamp < EXPIRY_MS);
  } catch { return []; }
};

const saveMessages = (messages: Message[]) => {
  try {
    // Only save non-welcome messages
    const toSave = messages.filter((_, i) => i > 0);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // Ignore storage quota errors
  }
};

const CopyButton = memo(({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed');
    }
  };
  return (
    <button
      onClick={handleCopy}
      className="mt-1 p-1 rounded-md hover:bg-muted/50 transition-colors opacity-60 hover:opacity-100"
      title="Copy message"
    >
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
    </button>
  );
});

const ChatMessage = memo(({ msg }: { msg: Message }) => (
  <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
    <div
      className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
        msg.role === 'user'
          ? 'bg-primary text-primary-foreground rounded-br-sm'
          : 'bg-secondary/20 text-foreground rounded-bl-sm prose prose-sm prose-invert max-w-none'
      }`}
    >
      {msg.role === 'assistant' ? (
        <ReactMarkdown
          urlTransform={(url) => sanitizeSafeUrl(url)}
          components={{
            a: ({ href, children }) => {
              const safeHref = sanitizeSafeUrl(href);
              if (!safeHref) return <span>{children}</span>;
              return (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-primary"
                >
                  {children}
                </a>
              );
            },
          }}
        >
          {msg.content}
        </ReactMarkdown>
      ) : (
        msg.content
      )}
    </div>
    <CopyButton text={msg.content} />
  </div>
));

interface GameAssistantProps {
  open?: boolean;
  onClose?: () => void;
}

const GameAssistant: React.FC<GameAssistantProps> = ({ open, onClose }) => {
  const welcomeMsg: Message = { role: 'assistant', content: "Hey! 👋 I'm your Game Assistant. Ask me anything about Tic Tac Toe strategies, Brain Master puzzles, online battles, or anything about this app!", timestamp: Date.now() };
  
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open !== undefined ? open : internalOpen;
  const handleClose = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = loadMessages();
    return [welcomeMsg, ...saved];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-delete expired messages every minute
  useEffect(() => {
    const cleanup = setInterval(() => {
      setMessages(prev => {
        const now = Date.now();
        const filtered = prev.filter((m, i) => i === 0 || now - m.timestamp < EXPIRY_MS);
        if (filtered.length !== prev.length) saveMessages(filtered);
        return filtered;
      });
    }, 60000);
    return () => clearInterval(cleanup);
  }, []);

  // Listen for external open event
  useEffect(() => {
    const handler = () => setInternalOpen(true);
    window.addEventListener('open-game-assistant', handler);
    return () => window.removeEventListener('open-game-assistant', handler);
  }, []);

  // Save messages on change
  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [messages, isOpen]);

  const streamChat = async (userMessages: Message[]) => {
    if (!isSupabaseConfigured || !import.meta.env.VITE_SUPABASE_URL) {
      throw new Error('Assistant service unavailable');
    }

    let { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      await supabase.auth.signInAnonymously().catch(() => {});
      const refreshed = await supabase.auth.getSession();
      session = refreshed.data.session;
    }

    const authToken = session?.access_token;
    if (!authToken) {
      throw new Error('Authentication required');
    }

    const apiMessages = userMessages.slice(-12).map(m => ({
      role: m.role,
      content: sanitizeTextInput(m.content, 1000),
    }));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30_000);

    let resp: Response;
    try {
      resp = await fetch(CHAT_URL, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ messages: apiMessages }),
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!resp.ok || !resp.body) {
      throw new Error('Failed to get response');
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantContent = "";
    const ts = Date.now();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantContent += content;
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && prev.length > 1 && last.timestamp === ts) {
                return prev.map((m, i) => 
                  i === prev.length - 1 ? { ...m, content: assistantContent } : m
                );
              }
              return [...prev, { role: "assistant", content: assistantContent, timestamp: ts }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }
  };

  const handleSend = async () => {
    const trimmedInput = sanitizeTextInput(input, 1000);
    if (!trimmedInput || isLoading) return;

    const userMessage: Message = { role: 'user', content: trimmedInput, timestamp: Date.now() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      await streamChat([...messages, userMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Sorry, I couldn't process that. Please try again! 🔄",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickQuestions = [
    "How do I win?",
    "Best first move?",
    "Brain Master tips?",
  ];

  return (
    <>
      {/* Full Screen Chat */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 bg-background flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/20 to-secondary/20 border-b border-border p-4 flex items-center gap-3 shrink-0">
              <button
                onClick={handleClose}
                className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-foreground" />
              </button>
              <div className="p-2 rounded-lg bg-primary/20">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-foreground text-base">🤖 AI Game Agent</h3>
                <p className="text-xs text-muted-foreground">Messages auto-delete after 48h</p>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4 max-w-2xl mx-auto">
                {messages.map((msg, idx) => (
                  <ChatMessage key={`${idx}-${msg.timestamp}`} msg={msg} />
                ))}
                {isLoading && messages[messages.length - 1]?.role === 'user' && (
                  <div className="flex justify-start">
                    <div className="bg-secondary/20 rounded-xl px-4 py-3 rounded-bl-sm">
                      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Quick Questions */}
            {messages.length === 1 && (
              <div className="px-4 pb-2 flex gap-2 flex-wrap justify-center shrink-0">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInput(q);
                      inputRef.current?.focus();
                    }}
                    className="text-sm px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-4 shrink-0">
              <div className="flex gap-2 max-w-2xl mx-auto">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask about the game..."
                  disabled={isLoading}
                  className="flex-1 bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
                <motion.button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="p-3 rounded-xl bg-primary text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Send className="w-5 h-5" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default GameAssistant;
