import type {
  AgentResponse,
  StructuredQuestion,
  StructuredReply,
} from '@/lib/schema';
import { normalizeAgentResponse } from '@/lib/agentResponse';

type PartialStringResult = {
  value: string;
  closed: boolean;
};

type ParsedAgentResponseSnapshot = {
  response: AgentResponse;
  replyClosed: boolean;
  signalClosed: boolean;
  reasonClosed: boolean;
  structuredQuestionsClosed: boolean;
};

function extractJsonCandidate(raw: string): string {
  const start = raw.indexOf('{');
  return start >= 0 ? raw.slice(start) : raw;
}

function skipWhitespace(source: string, index: number): number {
  let cursor = index;
  while (cursor < source.length && /\s/.test(source[cursor])) {
    cursor += 1;
  }
  return cursor;
}

function findPropertyValueStart(
  source: string,
  key: string,
  searchStart = 0
): number {
  const keyIndex = source.indexOf(`"${key}"`, searchStart);
  if (keyIndex < 0) {
    return -1;
  }

  const colonIndex = source.indexOf(':', keyIndex + key.length + 2);
  if (colonIndex < 0) {
    return -1;
  }

  return skipWhitespace(source, colonIndex + 1);
}

function readPartialJsonString(
  source: string,
  startIndex: number
): PartialStringResult | null {
  if (source[startIndex] !== '"') {
    return null;
  }

  let value = '';
  let cursor = startIndex + 1;

  while (cursor < source.length) {
    const current = source[cursor];

    if (current === '"') {
      return {
        value,
        closed: true,
      };
    }

    if (current === '\\') {
      const next = source[cursor + 1];
      if (!next) {
        return {
          value,
          closed: false,
        };
      }

      switch (next) {
        case '"':
        case '\\':
        case '/':
          value += next;
          cursor += 2;
          continue;
        case 'b':
          value += '\b';
          cursor += 2;
          continue;
        case 'f':
          value += '\f';
          cursor += 2;
          continue;
        case 'n':
          value += '\n';
          cursor += 2;
          continue;
        case 'r':
          value += '\r';
          cursor += 2;
          continue;
        case 't':
          value += '\t';
          cursor += 2;
          continue;
        case 'u': {
          const hex = source.slice(cursor + 2, cursor + 6);
          if (hex.length < 4 || !/^[0-9a-fA-F]{4}$/.test(hex)) {
            return {
              value,
              closed: false,
            };
          }
          value += String.fromCharCode(Number.parseInt(hex, 16));
          cursor += 6;
          continue;
        }
        default:
          value += next;
          cursor += 2;
          continue;
      }
    }

    value += current;
    cursor += 1;
  }

  return {
    value,
    closed: false,
  };
}

function readStringProperty(
  source: string,
  key: string,
  searchStart = 0
): PartialStringResult | null {
  const valueStart = findPropertyValueStart(source, key, searchStart);
  if (valueStart < 0 || source[valueStart] !== '"') {
    return null;
  }

  return readPartialJsonString(source, valueStart);
}

function readArrayItems(
  source: string,
  arrayStart: number
): { items: string[]; closed: boolean } | null {
  if (source[arrayStart] !== '[') {
    return null;
  }

  const items: string[] = [];
  let current = '';
  let depthBraces = 0;
  let depthBrackets = 0;
  let inString = false;
  let escaped = false;

  for (let cursor = arrayStart + 1; cursor < source.length; cursor += 1) {
    const char = source[cursor];

    if (inString) {
      current += char;

      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if (char === '"') {
        inString = false;
      }

      continue;
    }

    if (char === '"') {
      inString = true;
      current += char;
      continue;
    }

    if (char === '{') {
      depthBraces += 1;
      current += char;
      continue;
    }

    if (char === '}') {
      depthBraces = Math.max(0, depthBraces - 1);
      current += char;
      continue;
    }

    if (char === '[') {
      depthBrackets += 1;
      current += char;
      continue;
    }

    if (char === ']') {
      if (depthBraces === 0 && depthBrackets === 0) {
        const trimmed = current.trim();
        if (trimmed) {
          items.push(trimmed);
        }
        return {
          items,
          closed: true,
        };
      }

      depthBrackets = Math.max(0, depthBrackets - 1);
      current += char;
      continue;
    }

    if (char === ',' && depthBraces === 0 && depthBrackets === 0) {
      const trimmed = current.trim();
      if (trimmed) {
        items.push(trimmed);
      }
      current = '';
      continue;
    }

    current += char;
  }

  const trailing = current.trim();
  if (trailing) {
    // Keep the final in-progress item so structured questions/options can
    // render incrementally before the enclosing array is fully closed.
    items.push(trailing);
  }

  return {
    items,
    closed: false,
  };
}

function parseOption(
  source: string,
  questionId: string,
  index: number
): StructuredQuestion['options'][number] | null {
  const label = readStringProperty(source, 'label')?.value?.trim() ?? '';
  const value = readStringProperty(source, 'value')?.value?.trim() ?? '';
  const normalizedLabel = label || value;

  if (!normalizedLabel) {
    return null;
  }

  return {
    label: normalizedLabel,
    // Match final normalization so streaming snapshots and the completed
    // payload keep identical React keys.
    value: value || normalizedLabel || `${questionId}-option-${index + 1}`,
  };
}

function parseQuestion(source: string, index: number): StructuredQuestion | null {
  // Match final normalization so the question container key stays stable.
  const derivedId = `question-${index + 1}`;
  const id = readStringProperty(source, 'id')?.value?.trim() || derivedId;
  const question = readStringProperty(source, 'question')?.value?.trim() ?? '';
  const typeValue = readStringProperty(source, 'type')?.value?.trim() ?? '';

  const optionsStart = findPropertyValueStart(source, 'options');
  const optionItems =
    optionsStart >= 0 && source[optionsStart] === '['
      ? readArrayItems(source, optionsStart)?.items ?? []
      : [];

  const options = optionItems
    .map((item, optionIndex) => parseOption(item, id, optionIndex))
    .filter((option): option is StructuredQuestion['options'][number] => option !== null);

  if (!question && options.length === 0) {
    return null;
  }

  return {
    id,
    question,
    type: typeValue === 'multiple' ? 'multiple' : 'single',
    options,
  };
}

function parseStructuredReply(
  source: string,
  replyStart: number
): { reply: StructuredReply; questionsClosed: boolean } {
  const textResult = readStringProperty(source, 'text', replyStart);
  const questionsStart = findPropertyValueStart(source, 'questions', replyStart);
  const parsedQuestions =
    questionsStart >= 0 && source[questionsStart] === '['
      ? readArrayItems(source, questionsStart)
      : null;
  const questionItems = parsedQuestions?.items ?? [];

  return {
    reply: {
      // Stream intro copy as soon as characters arrive instead of waiting for the
      // full JSON string to close, so the UI can replace the thinking state early.
      text: textResult?.value ?? null,
      questions: questionItems
        .map((item, index) => parseQuestion(item, index))
        .filter((question): question is StructuredQuestion => question !== null),
    },
    questionsClosed: Boolean(parsedQuestions?.closed),
  };
}

function normalizeSignal(value: string | undefined): AgentResponse['signal'] {
  return value === 'complete' ? 'complete' : 'continue';
}

function parseDirectJson(raw: string): AgentResponse | null {
  try {
    return normalizeAgentResponse(JSON.parse(raw));
  } catch {
    return null;
  }
}

function parseAgentResponseSnapshot(raw: string): ParsedAgentResponseSnapshot | null {
  const candidate = extractJsonCandidate(raw);
  const parsedDirectly = parseDirectJson(candidate);
  if (parsedDirectly) {
    return {
      response: parsedDirectly,
      replyClosed: true,
      signalClosed: true,
      reasonClosed: true,
      structuredQuestionsClosed: typeof parsedDirectly.reply !== 'string',
    };
  }

  const replyStart = findPropertyValueStart(candidate, 'reply');
  if (replyStart < 0) {
    return null;
  }

  const signalResult = readStringProperty(candidate, 'signal');
  const signal = normalizeSignal(signalResult?.closed ? signalResult.value : undefined);
  const reasonResult = readStringProperty(candidate, 'reason');
  const reason = reasonResult?.value ?? '';
  const signalClosed = Boolean(signalResult?.closed);
  const reasonClosed = Boolean(reasonResult?.closed);

  if (candidate[replyStart] === '"') {
    const replyResult = readPartialJsonString(candidate, replyStart);
    if (!replyResult) {
      return null;
    }

    return {
      response: {
        reply: replyResult.value,
        signal,
        reason,
      },
      replyClosed: replyResult.closed,
      signalClosed,
      reasonClosed,
      structuredQuestionsClosed: false,
    };
  }

  if (candidate[replyStart] === '{') {
    const structuredReply = parseStructuredReply(candidate, replyStart);
    return {
      response: {
        reply: structuredReply.reply,
        signal,
        reason,
      },
      replyClosed: false,
      signalClosed,
      reasonClosed,
      structuredQuestionsClosed: structuredReply.questionsClosed,
    };
  }

  return null;
}

export function parsePartialAgentResponse(raw: string): AgentResponse | null {
  return parseAgentResponseSnapshot(raw)?.response ?? null;
}

export function parsePartialAgentResponseWithMetadata(
  raw: string
): {
  response: AgentResponse;
  meta: { structuredQuestionsClosed: boolean };
} | null {
  const parsed = parseAgentResponseSnapshot(raw);
  if (!parsed) {
    return null;
  }

  return {
    response: parsed.response,
    meta: {
      structuredQuestionsClosed: parsed.structuredQuestionsClosed,
    },
  };
}

export function parseReadyAgentResponse(raw: string): AgentResponse | null {
  const parsed = parseAgentResponseSnapshot(raw);
  if (!parsed) {
    return null;
  }

  if (!parsed.replyClosed || !parsed.signalClosed) {
    return null;
  }

  return {
    ...parsed.response,
    reason: parsed.reasonClosed ? parsed.response.reason : '',
  };
}

export function parseFinalAgentResponse(raw: string): AgentResponse {
  const candidate = extractJsonCandidate(raw);
  const parsedDirectly = parseDirectJson(candidate);
  if (parsedDirectly) {
    return parsedDirectly;
  }

  const jsonMatch = candidate.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsedMatchedJson = parseDirectJson(jsonMatch[0]);
    if (parsedMatchedJson) {
      return parsedMatchedJson;
    }
  }

  throw new Error('Invalid JSON response from AI');
}
