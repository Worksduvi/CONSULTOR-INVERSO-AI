import React from 'react';
import { Message } from '../types';
import MermaidRenderer from './MermaidRenderer';

interface ChatBubbleProps {
  message: Message;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  
  // Helper to extract text vs mermaid code
  const splitContent = (content: string) => {
    const mermaidRegex = /```mermaid([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = mermaidRegex.exec(content)) !== null) {
      // Add text before code
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: content.substring(lastIndex, match.index) });
      }
      // Add code
      parts.push({ type: 'mermaid', content: match[1].trim() });
      lastIndex = match.index + match[0].length;
    }
    // Add remaining text
    if (lastIndex < content.length) {
      parts.push({ type: 'text', content: content.substring(lastIndex) });
    }

    return parts.length > 0 ? parts : [{ type: 'text', content }];
  };

  const contents = splitContent(message.content);

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 shadow-md ${
        isUser 
          ? 'bg-blue-600 text-white rounded-br-none' 
          : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none'
      }`}>
        <div className="text-xs opacity-50 mb-1 font-bold">
          {isUser ? 'TÚ' : 'CONSULTOR'}
        </div>
        
        {contents.map((part, idx) => (
          <React.Fragment key={idx}>
            {part.type === 'text' ? (
              <div className="whitespace-pre-wrap leading-relaxed">
                  {/* Basic Markdown bold parsing for emphasis */}
                  {part.content.split('**').map((chunk, i) => 
                    i % 2 === 1 ? <strong key={i} className="text-yellow-400 font-bold">{chunk}</strong> : chunk
                  )}
              </div>
            ) : (
              <MermaidRenderer chart={part.content} />
            )}
          </React.Fragment>
        ))}
        
        <div className="text-[10px] opacity-40 text-right mt-2">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

export default ChatBubble;
