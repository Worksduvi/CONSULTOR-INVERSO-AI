import React from 'react';
import { Volume2, Flag, FileText } from 'lucide-react';
import { Language, Message } from '../types';
import MermaidRenderer from './MermaidRenderer';

interface ChatBubbleProps {
  message: Message;
  agentName: string;
  language: Language;
  isLight: boolean;
  showTimestamps: boolean;
  canExportHd: boolean;
  onSpeak: (text: string) => void;
  onReport: (message: Message) => void;
  onRequirePro: () => void;
}

function renderFormattedText(text: string, isUser: boolean, isLight: boolean) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const isHeading = /^#{1,3}\s+/.test(line);
    const cleanLine = isHeading ? line.replace(/^#{1,3}\s+/, '') : line;
    const isBullet = /^[-*]\s+/.test(cleanLine);
    const body = isBullet ? cleanLine.replace(/^[-*]\s+/, '') : cleanLine;

    const boldSegments = body.split('**').map((chunk, i) =>
      i % 2 === 1 ? (
        <strong
          key={i}
          className={
            isUser ? 'font-semibold text-white' : isLight ? 'font-semibold text-slate-900' : 'font-semibold text-sky-300'
          }
        >
          {chunk}
        </strong>
      ) : (
        <React.Fragment key={i}>{chunk}</React.Fragment>
      )
    );

    if (isHeading) {
      return (
        <div key={lineIdx} className="font-semibold text-base mt-3 mb-1">
          {boldSegments}
        </div>
      );
    }
    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-2 my-0.5 pl-1">
          <span className="mt-2 w-1 h-1 rounded-full bg-current opacity-60 shrink-0" />
          <span>{boldSegments}</span>
        </div>
      );
    }
    return (
      <div key={lineIdx} className={cleanLine.trim() === '' ? 'h-2' : ''}>
        {boldSegments}
      </div>
    );
  });
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  agentName,
  language,
  isLight,
  showTimestamps,
  canExportHd,
  onSpeak,
  onReport,
  onRequirePro,
}) => {
  const isUser = message.role === 'user';

  const parts: Array<{ type: 'text' | 'mermaid'; content: string }> = [];
  const mermaidRegex = /```mermaid([\s\S]*?)```/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mermaidRegex.exec(message.content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: message.content.substring(lastIndex, match.index) });
    }
    parts.push({ type: 'mermaid', content: match[1].trim() });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < message.content.length) {
    parts.push({ type: 'text', content: message.content.substring(lastIndex) });
  }
  if (parts.length === 0) {
    parts.push({ type: 'text', content: message.content });
  }

  const labels =
    language === 'en'
      ? { you: 'You', listen: 'Listen', report: 'Report' }
      : language === 'zh'
        ? { you: '你', listen: '朗读', report: '举报内容' }
        : { you: 'Tú', listen: 'Escuchar', report: 'Denunciar' };

  return (
    <div className={`flex w-full animate-slide-up ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`w-full max-w-[92%] md:max-w-[82%] rounded-xl px-5 py-4 border ${
          isUser
            ? 'bg-sky-700 border-sky-600 text-white'
            : isLight
              ? 'bg-white border-slate-200 text-slate-800'
              : 'bg-slate-900/80 border-slate-800 text-slate-100'
        }`}
      >
        <div className="flex items-center justify-between gap-4 mb-2 text-xs">
          <div className={`flex items-center gap-2 ${isUser ? 'text-sky-100' : isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            <span className="font-semibold">{isUser ? labels.you : agentName}</span>
            {showTimestamps && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </>
            )}
          </div>

          {!isUser && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onSpeak(message.content)}
                className={`inline-flex items-center gap-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
                title={labels.listen}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{labels.listen}</span>
              </button>
              <button
                onClick={() => onReport(message)}
                className={`inline-flex items-center gap-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-400 hover:text-red-600' : 'text-slate-500 hover:text-red-400'
                }`}
                title={labels.report}
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{labels.report}</span>
              </button>
            </div>
          )}
        </div>

        {message.documentName && (
          <div className={`flex items-center gap-1.5 text-xs mb-2 ${isUser ? 'text-sky-100' : 'text-sky-400'}`}>
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{message.documentName}</span>
          </div>
        )}

        <div className="leading-relaxed text-[15px]">
          {parts.map((part, idx) =>
            part.type === 'text' ? (
              <div key={idx}>{renderFormattedText(part.content, isUser, isLight)}</div>
            ) : (
              <MermaidRenderer
                key={idx}
                chart={part.content}
                canExportHd={canExportHd}
                onRequirePro={onRequirePro}
                title={agentName}
              />
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatBubble;
