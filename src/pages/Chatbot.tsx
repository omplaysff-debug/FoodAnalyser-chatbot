import { AlertCircle, Bot, Loader2, Send, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ChatMessage from '../components/ChatMessage';
import {
  clearChatHistory,
  extractApiError,
  getAnalysisHistory,
  getChatHistory,
  sendChatMessage,
} from '../services/api';
import type { ChatMessageRecord, FoodAnalysisRecord } from '../types/foodlens';

const SUGGESTED_QUESTIONS = [
  'What is INS 621?',
  'Is this product high in sugar?',
  'Explain maltodextrin.',
  'What are the main allergens in this product?',
  'Explain the ingredients in simple English.',
  'What does sodium do in the body?',
  'Which ingredients should I pay attention to?',
];

export default function Chatbot() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAnalysisId = searchParams.get('analysisId');

  const [analyses, setAnalyses] = useState<FoodAnalysisRecord[]>([]);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>(initialAnalysisId || '');
  const [secondaryAnalysisId, setSecondaryAnalysisId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getAnalysisHistory()
      .then((rows) => {
        setAnalyses(rows);
        if (!initialAnalysisId && rows.length > 0) {
          setSelectedAnalysisId(String(rows[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoadingHistory(true);
        const numericId = selectedAnalysisId ? Number(selectedAnalysisId) : undefined;
        const rows = await getChatHistory(numericId);
        if (active) setMessages(rows);
      } catch (err) {
        if (active) setError(extractApiError(err));
      } finally {
        if (active) setLoadingHistory(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedAnalysisId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectProduct = (val: string) => {
    setSelectedAnalysisId(val);
    if (val) {
      setSearchParams({ analysisId: val });
    } else {
      setSearchParams({});
    }
  };

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;
    setError(null);
    setInput('');
    setSending(true);

    try {
      const saved = await sendChatMessage({
        message: trimmed,
        analysisId: selectedAnalysisId ? Number(selectedAnalysisId) : null,
        secondaryAnalysisId: secondaryAnalysisId ? Number(secondaryAnalysisId) : null,
      });
      setMessages((prev) => [...prev, saved]);
    } catch (err) {
      setError(extractApiError(err));
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(input);
  };

  const handleClear = async () => {
    try {
      const numericId = selectedAnalysisId ? Number(selectedAnalysisId) : undefined;
      await clearChatHistory(numericId);
      setMessages([]);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const activeProduct = analyses.find((a) => String(a.id) === selectedAnalysisId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
            FoodLens AI Assistant
          </h1>
          <p className="mt-1 text-sm text-emerald-950/70">
            Ask about ingredients, Indian INS additive numbers, allergens, or nutrition facts for any scanned product.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClear}
          disabled={messages.length === 0 || sending}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-950/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2417] hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors disabled:opacity-40 whitespace-nowrap self-start sm:self-auto"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Product Context Selectors */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="chat-product" className="block text-xs font-semibold text-[#0F2417] mb-1">
            Active Product Context
          </label>
          <select
            id="chat-product"
            value={selectedAnalysisId}
            onChange={(e) => handleSelectProduct(e.target.value)}
            className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3 py-2 text-sm text-[#0F2417] focus:border-[#0B4F24] focus:bg-white focus:outline-none"
          >
            <option value="">General Food &amp; Ingredient Questions (No specific product)</option>
            {analyses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.product_name} {a.brand_name ? `(${a.brand_name})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="chat-product-b" className="block text-xs font-semibold text-[#0F2417] mb-1">
            Compare With Second Product (Optional)
          </label>
          <select
            id="chat-product-b"
            value={secondaryAnalysisId}
            onChange={(e) => setSecondaryAnalysisId(e.target.value)}
            className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3 py-2 text-sm text-[#0F2417] focus:border-[#0B4F24] focus:bg-white focus:outline-none"
          >
            <option value="">None</option>
            {analyses
              .filter((a) => String(a.id) !== selectedAnalysisId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.product_name}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-3xl border border-emerald-950/10 bg-[#F7FAF7] flex flex-col h-[540px] overflow-hidden">
        {/* Suggested Prompts Bar */}
        <div className="border-b border-emerald-950/10 bg-white px-4 py-3 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-semibold text-emerald-950/55 shrink-0">
            Suggested:
          </span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => submitQuestion(q)}
              className="rounded-lg border border-emerald-950/12 bg-[#F7FAF7] px-2.5 py-1 text-xs font-medium text-[#0B4F24] hover:bg-[#E7F4EA] transition-colors whitespace-nowrap shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loadingHistory ? (
            <div className="flex items-center justify-center h-full text-xs text-emerald-950/60">
              Loading conversation history...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F4E8] text-[#0B4F24]">
                <Bot className="h-6 w-6" />
              </div>
              <h2 className="font-display text-base font-bold text-[#0F2417]">
                {activeProduct
                  ? `Ask anything about ${activeProduct.product_name}`
                  : 'FoodLens AI Assistant is ready'}
              </h2>
              <p className="text-xs leading-relaxed text-emerald-950/65">
                Ask about any ingredient, INS code, sugar or sodium content, or allergens. Responses are educational and do not replace medical advice.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="space-y-4">
                <ChatMessage role="user" content={m.user_message} timestamp={m.created_at} />
                <ChatMessage role="assistant" content={m.ai_response} timestamp={m.created_at} />
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#0B4F24]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>FoodLens AI Assistant is thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-emerald-950/10 bg-white p-3.5 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder={
              activeProduct
                ? `Ask about ${activeProduct.product_name}...`
                : 'Ask a question about an ingredient, INS code, or nutrition label...'
            }
            className="flex-1 rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-4 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/45 focus:border-[#0B4F24] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      <p className="text-[11px] text-emerald-950/55">
        Note: FoodLens AI Assistant explains food labels and nutrition concepts for educational purposes. It does not diagnose medical conditions or provide personalized medical treatment.
      </p>
    </div>
  );
}
