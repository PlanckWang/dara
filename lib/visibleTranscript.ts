import { parseStoredAgentResponse } from './agentResponse';
import type { Message, UserAnswer } from './schema';

type TranscriptMessage = Pick<Message, 'role' | 'content'>;

function formatAssistantReply(
  content: string
): { text: string | null; structuredQuestions: Record<string, string> } {
  const parsed = parseStoredAgentResponse(content);
  if (!parsed) {
    return { text: null, structuredQuestions: {} };
  }

  if (typeof parsed.reply === 'string') {
    const text = parsed.reply.trim();
    return {
      text: text.length > 0 ? text : null,
      structuredQuestions: {},
    };
  }

  const parts: string[] = [];
  const structuredQuestions: Record<string, string> = {};

  if (parsed.reply.text?.trim()) {
    parts.push(parsed.reply.text.trim());
  }

  for (const question of parsed.reply.questions) {
    structuredQuestions[question.id] = question.question;
    const optionLabels = question.options.map((option) => option.label).join(', ');
    parts.push(
      optionLabels.length > 0
        ? `${question.question} (Options: ${optionLabels})`
        : question.question
    );
  }

  const text = parts.join('\n').trim();
  return {
    text: text.length > 0 ? text : null,
    structuredQuestions,
  };
}

function formatUserReply(
  content: string,
  structuredQuestions: Record<string, string>
): string | null {
  try {
    const parsed = JSON.parse(content) as UserAnswer;
    const parts: string[] = [];

    if (parsed.answers && typeof parsed.answers === 'object') {
      for (const [questionId, answer] of Object.entries(parsed.answers)) {
        const questionLabel = structuredQuestions[questionId] || questionId;
        const selected = Array.isArray(answer?.selected)
          ? answer.selected.filter((value): value is string => typeof value === 'string')
          : [];
        const custom =
          typeof answer?.custom === 'string' && answer.custom.trim().length > 0
            ? answer.custom.trim()
            : null;

        if (selected.length > 0) {
          parts.push(`${questionLabel}: ${selected.join(', ')}`);
        }

        if (custom) {
          parts.push(`${questionLabel} (custom): ${custom}`);
        }
      }
    }

    if (typeof parsed.message === 'string' && parsed.message.trim().length > 0) {
      parts.push(parsed.message.trim());
    }

    return parts.length > 0 ? parts.join('; ') : null;
  } catch {
    const text = content.trim();
    return text.length > 0 ? text : null;
  }
}

export function buildVisibleTranscript(messages: TranscriptMessage[]): string {
  const lines: string[] = [];
  let lastStructuredQuestions: Record<string, string> = {};

  for (const message of messages) {
    if (message.role === 'assistant') {
      // Only transcript user-visible assistant reply text, never raw JSON fields like reason.
      const assistantReply = formatAssistantReply(message.content);
      lastStructuredQuestions = assistantReply.structuredQuestions;

      if (assistantReply.text) {
        lines.push(`[Interviewer]: ${assistantReply.text}`);
      }

      continue;
    }

    if (message.role !== 'user') {
      continue;
    }

    const userReply = formatUserReply(message.content, lastStructuredQuestions);
    if (userReply) {
      lines.push(`[Dataset Creator]: ${userReply}`);
    }
  }

  return lines.join('\n\n');
}
