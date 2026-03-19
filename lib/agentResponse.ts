import type {
  AgentResponse,
  StructuredOption,
  StructuredQuestion,
  StructuredReply,
} from './types';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function normalizeString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeSignal(value: unknown): AgentResponse['signal'] {
  return value === 'complete' ? 'complete' : 'continue';
}

function normalizeOption(
  option: unknown,
  questionId: string,
  index: number
): StructuredOption | null {
  if (typeof option === 'string') {
    const label = normalizeString(option);
    if (!label) {
      return null;
    }

    return {
      label,
      value: label,
    };
  }

  if (!isRecord(option)) {
    return null;
  }

  const label = normalizeString(option.label);
  const value = normalizeString(option.value);
  const normalizedLabel = label || value;

  if (!normalizedLabel) {
    return null;
  }

  return {
    label: normalizedLabel,
    value: value || normalizedLabel || `${questionId}-option-${index + 1}`,
  };
}

function normalizeQuestion(
  question: unknown,
  index: number
): StructuredQuestion | null {
  if (!isRecord(question)) {
    return null;
  }

  const questionText = normalizeString(question.question);
  const explicitId = normalizeString(question.id);
  const id = explicitId || `question-${index + 1}`;
  const type = question.type === 'multiple' ? 'multiple' : 'single';
  const rawOptions = Array.isArray(question.options) ? question.options : [];
  const options = rawOptions
    .map((option, optionIndex) => normalizeOption(option, id, optionIndex))
    .filter((option): option is StructuredOption => option !== null);

  if (!questionText) {
    return null;
  }

  return {
    id,
    question: questionText,
    type,
    options,
  };
}

function normalizeStructuredReply(reply: unknown): StructuredReply | null {
  if (!isRecord(reply)) {
    return null;
  }

  const text = typeof reply.text === 'string' ? reply.text : null;
  const rawQuestions = Array.isArray(reply.questions) ? reply.questions : [];
  const questions = rawQuestions
    .map((question, index) => normalizeQuestion(question, index))
    .filter((question): question is StructuredQuestion => question !== null);

  if (questions.length === 0) {
    return text ? { text, questions: [] } : null;
  }

  return {
    text,
    questions,
  };
}

export function normalizeAgentResponse(input: unknown): AgentResponse | null {
  if (!isRecord(input) || !('reply' in input)) {
    return null;
  }

  let reply: AgentResponse['reply'];
  if (typeof input.reply === 'string') {
    reply = input.reply;
  } else {
    const normalizedReply = normalizeStructuredReply(input.reply);
    if (!normalizedReply) {
      return null;
    }

    if (normalizedReply.questions.length === 0) {
      if (!normalizedReply.text) {
        return null;
      }

      reply = normalizedReply.text;
    } else {
      reply = normalizedReply;
    }
  }

  return {
    reply,
    signal: normalizeSignal(input.signal),
    reason: typeof input.reason === 'string' ? input.reason : '',
  };
}

export function parseStoredAgentResponse(content: string): AgentResponse | null {
  try {
    return normalizeAgentResponse(JSON.parse(content));
  } catch {
    return null;
  }
}
