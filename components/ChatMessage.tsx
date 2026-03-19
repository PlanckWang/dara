'use client';

import { useState } from 'react';
import type { ChatMessageData, AgentResponse, StructuredReply, StructuredAnswers } from '@/lib/types';
import { parseStoredAgentResponse } from '@/lib/agentResponse';
import MarkdownRenderer from './MarkdownRenderer';
import StructuredQuestion from './StructuredQuestion';

interface ChatMessageProps {
  message: ChatMessageData;
  isLatest?: boolean;
  onStructuredSubmit?: (answers: Record<string, { selected: string[]; custom: string | null }>) => void;
}

function isStructuredReply(reply: unknown): reply is StructuredReply {
  return (
    typeof reply === 'object' &&
    reply !== null &&
    'questions' in reply &&
    Array.isArray((reply as StructuredReply).questions)
  );
}

function parseAssistantContent(content: string): AgentResponse | null {
  return parseStoredAgentResponse(content);
}

function parseUserContent(content: string): { type: 'answers'; data: StructuredAnswers } | { type: 'text'; data: string } {
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && 'answers' in parsed) {
      return { type: 'answers', data: parsed as StructuredAnswers };
    }
    if (parsed && typeof parsed === 'object' && 'message' in parsed) {
      return { type: 'text', data: parsed.message };
    }
    return { type: 'text', data: content };
  } catch {
    return { type: 'text', data: content };
  }
}

function AnswerSummary({ answers }: { answers: StructuredAnswers }) {
  const entries = Object.entries(answers.answers);
  return (
    <div className="space-y-1">
      {entries.map(([qId, answer]) => {
        const parts: string[] = [];
        if (answer.selected.length > 0) {
          parts.push(answer.selected.join(', '));
        }
        if (answer.custom) {
          parts.push(`"${answer.custom}"`);
        }
        if (parts.length === 0) return null;
        return (
          <p key={qId} className="text-[14px]">
            {parts.join(' | ')}
          </p>
        );
      })}
      {answers.message && (
        <p className="text-[14px] mt-1">{answers.message}</p>
      )}
    </div>
  );
}

export default function ChatMessage({ message, isLatest = false, onStructuredSubmit }: ChatMessageProps) {
  const [structuredSubmitted, setStructuredSubmitted] = useState(false);

  if (message.role === 'assistant') {
    const parsed = parseAssistantContent(message.content);

    // Fallback: show raw content if JSON parsing fails
    if (!parsed) {
      return (
        <div className="flex justify-start">
          <div className="max-w-[85%] bg-ai-bubble rounded-2xl px-5 py-4">
            <MarkdownRenderer content={message.content} variant="chat" />
          </div>
        </div>
      );
    }

    const { reply } = parsed;

    // Plain text reply
    if (typeof reply === 'string') {
      return (
        <div className="flex justify-start">
          <div className="max-w-[85%] bg-ai-bubble rounded-2xl px-5 py-4">
            <MarkdownRenderer content={reply} variant="chat" />
          </div>
        </div>
      );
    }

    // Structured reply
    if (isStructuredReply(reply)) {
      const handleSubmit = (answers: Record<string, { selected: string[]; custom: string | null }>) => {
        setStructuredSubmitted(true);
        onStructuredSubmit?.(answers);
      };

      return (
        <div className="flex justify-start">
          <div className="max-w-[85%] space-y-4">
            {/* Leading text bubble */}
            {reply.text && (
              <div className="bg-ai-bubble rounded-2xl px-5 py-4">
                <MarkdownRenderer content={reply.text} variant="chat" />
              </div>
            )}

            {/* Structured questions */}
            <div className="bg-ai-bubble rounded-2xl px-5 py-5">
              <StructuredQuestion
                questions={reply.questions}
                onSubmit={handleSubmit}
                disabled={structuredSubmitted || !isLatest}
              />
            </div>
          </div>
        </div>
      );
    }

    // Fallback for unexpected shape
    return (
      <div className="flex justify-start">
        <div className="max-w-[85%] bg-ai-bubble rounded-2xl px-5 py-4">
          <p className="text-[15px] font-semibold text-foreground whitespace-pre-wrap">{String(reply)}</p>
        </div>
      </div>
    );
  }

  // User message
  const userContent = parseUserContent(message.content);

  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] bg-user-bubble rounded-2xl px-5 py-4 text-white">
        {userContent.type === 'answers' ? (
          <AnswerSummary answers={userContent.data} />
        ) : (
          <p className="text-[15px] font-semibold whitespace-pre-wrap">{userContent.data}</p>
        )}
      </div>
    </div>
  );
}
