import { Bot, User } from 'lucide-react';
import type { ReactNode } from 'react';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function FormattedContent({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        if (line.startsWith('### ') || line.startsWith('## ')) {
          const headingText = line.replace(/^#{2,3}\s+/, '');
          return (
            <h4 key={idx} className="font-display text-sm font-bold pt-1">
              {renderInlineBold(headingText)}
            </h4>
          );
        }
        if (line.startsWith('* ') || line.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-current opacity-60 shrink-0" />
              <span>{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(rawLine)}</p>;
      })}
    </div>
  );
}

export default function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isUser = role === 'user';
  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          isUser
            ? 'bg-[#0B4F24] text-white'
            : 'bg-[#E5F4E8] text-[#0B4F24] border border-[#0B4F24]/15'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div className={`max-w-[82%] space-y-1 ${isUser ? 'items-end text-right' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed text-left ${
            isUser
              ? 'bg-[#0B4F24] text-white rounded-tr-sm'
              : 'bg-white border border-emerald-950/10 text-[#0F2417] rounded-tl-sm'
          }`}
        >
          <FormattedContent content={content} />
        </div>
        {formattedTime && (
          <div className="px-1 text-[11px] text-emerald-950/50 tabular-nums">
            {isUser ? 'You' : 'FoodLens AI Assistant'} · {formattedTime}
          </div>
        )}
      </div>
    </div>
  );
}
