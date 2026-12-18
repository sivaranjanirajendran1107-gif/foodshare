import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, MessageCircle, RefreshCw, Send, X } from 'lucide-react';
import { FoodDonation, FoodRequest } from '../types/foodshare';

interface ChatbotWidgetProps {
  donations: FoodDonation[];
  userRequests?: FoodRequest[];
}

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'What food is available right now?',
  'How do I donate surplus food safely?',
  'How do I request food for my community?',
  'What is the status of my food requests?',
];

export function ChatbotWidget({ donations, userRequests = [] }: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedMessage, setLastFailedMessage] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the FoodShare Assistant. Ask me about available food donations, food safety guidelines, how to donate surplus meals, or your food requests.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  async function sendMessage(textToSend: string, skipUserAppend = false) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError('');
    setLastFailedMessage('');

    const nextHistory = skipUserAppend
      ? messages
      : [
          ...messages,
          {
            id: `u_${Date.now()}`,
            role: 'user' as const,
            text: trimmed,
          },
        ];

    if (!skipUserAppend) {
      setMessages(nextHistory);
      setInput('');
    }
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const availableSummary = donations.slice(0, 20).map((d) => ({
        foodName: d.foodName,
        category: d.category,
        quantity: d.quantity,
        servings: d.servings,
        locationCity: d.locationCity,
        pickupWindow: d.pickupWindow,
        donorName: d.donorName,
        status: d.status,
        expiresAt: d.expiresAt,
      }));

      const requestsSummary = userRequests.slice(0, 10).map((r) => ({
        foodRequired: r.foodRequired,
        category: r.category,
        quantityRequired: r.quantityRequired,
        peopleCount: r.peopleCount,
        requiredDate: r.requiredDate,
        status: r.status,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          availableDonations: availableSummary,
          userRequests: requestsSummary,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setError(data.error || 'Could not reach the assistant right now.');
        setLastFailedMessage(trimmed);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Request timed out after 15 seconds. Please try again.');
      } else {
        setError('Network error while contacting FoodShare Assistant.');
      }
      setLastFailedMessage(trimmed);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="w-[340px] sm:w-[390px] h-[520px] max-h-[82vh] bg-[#FDFBF7] border border-[#D5CCB4] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#1E5B3A] text-white flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">FoodShare Assistant</h3>
              <p className="text-xs text-[#CDE0D3]">
                {loading ? 'Checking live listings & replying...' : 'Live FoodShare AI support'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant chat"
              className="p-1.5 rounded-lg hover:bg-[#17482E] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FDFBF7]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#E06D2B] text-white rounded-br-xs'
                      : 'bg-white border border-[#E5DEC9] text-[#1C2520] rounded-bl-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E5DEC9] rounded-2xl rounded-bl-xs px-3.5 py-2.5 text-xs text-[#4A554E] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1E5B3A]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-[#FFF4ED] border border-[#FCD9BD] text-xs text-[#C2410C] space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {lastFailedMessage && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(lastFailedMessage, true)}
                    className="inline-flex items-center gap-1.5 font-semibold underline hover:text-[#9A3412] cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry message
                  </button>
                )}
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-xs font-medium text-[#6B756E]">Quick questions</p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-xs px-3 py-2 rounded-lg bg-[#F3EFE6] hover:bg-[#E7E0D0] text-[#1C2520] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 bg-white border-t border-[#E5DEC9] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask about food listings, safety, or requests..."
              maxLength={1500}
              className="flex-1 px-3 py-2 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send chat message"
              className="p-2.5 rounded-lg bg-[#1E5B3A] text-white hover:bg-[#17482E] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open FoodShare Assistant chat"
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#1E5B3A] text-white shadow-lg hover:bg-[#17482E] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-sm font-medium whitespace-nowrap">Ask Assistant</span>
        </button>
      )}
    </div>
  );
}
