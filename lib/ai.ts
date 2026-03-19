import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';

const PROMPTS_DIR = path.join(process.cwd(), 'prompts');

const OUTPUT_FORMAT_CONSTRAINT = `
You MUST respond in valid JSON format for every message. No exceptions. Do not output anything outside of the JSON structure.

The JSON schema is as follows:

{
  "reply": <string | StructuredReply>,
  "signal": "continue" | "complete",
  "reason": <string>
}

Field definitions:

- "reply": Your response content shown to the user. This can be:
  - A plain string: regular conversational text (e.g. "Tell me about your dataset.")
  - A StructuredReply object: when you want to present the user with structured questions (see below)

- "signal":
  - "continue": the interview is still in progress
  - "complete": the interview is finished; this is the final message

- "reason": internal reasoning for your current action (not shown to the user). Use this to track:
  - Which stage of the 7-stage framework you are currently in
  - What information has been collected so far
  - What gaps remain
  - Why you chose to ask these particular questions

### StructuredReply Schema

When you choose to ask structured questions (selection-based), use this format for the "reply" field:

{
  "text": <string | null>,
  "questions": [
    {
      "question": <string>,
      "type": "single" | "multiple",
      "options": [
        {
          "label": <string>
        }
      ]
    }
  ]
}

StructuredReply field definitions:

- "text": Optional leading text displayed before the questions. Can be null if no preamble is needed.
- "questions": An array of structured questions. You may include one or more questions.
  - "question": The question text displayed to the user
  - "type": "single" for single-select (radio), "multiple" for multi-select (checkbox)
  - "options": Array of selectable options
    - "label": Display text shown to the user

IMPORTANT RULES:
1. Tend to ask users in a structured manner, unless you find that the question you want to ask is not suitable for multiple-choice, such as engaging in an in-depth discussion on a specific detail.
2. When you use structured questions, the frontend will ALWAYS automatically append a "Custom input" free-text option to each question. You do NOT need to include it in your options array.
3. You may combine text and questions in a StructuredReply — use the "text" field for conversational context and "questions" for the selectable parts.
4. When signal is "complete", render your closing/farewell message in reply as a plain string. This is the last message the user sees before being redirected to the evaluation report.
`;

export function getInterviewSystemPrompt(): string {
  const businessPrompt = fs.readFileSync(
    path.join(PROMPTS_DIR, '01-interview-ai-prompt.md'),
    'utf-8'
  );
  return businessPrompt + '\n\n' + OUTPUT_FORMAT_CONSTRAINT;
}

export function getEvaluationSystemPrompt(): string {
  const evaluationPrompt = fs.readFileSync(
    path.join(PROMPTS_DIR, '02-evaluation-ai-prompt.md'),
    'utf-8'
  );
  return evaluationPrompt;
}

const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-4-20250514';
const DEFAULT_OPENAI_COMPATIBLE_ENDPOINT =
  'https://api.openai.com/v1/chat/completions';

export type SupportedAIProvider = 'anthropic' | 'openai-compatible';

export type AIChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type StreamTextOptions = {
  system: string;
  messages: AIChatMessage[];
  model: string;
  maxTokens: number;
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function normalizeAnthropicBaseURL(baseURL: string | undefined): string | undefined {
  if (!baseURL) {
    return undefined;
  }

  return baseURL.replace(/\/+$/, '').replace(/\/v1$/, '');
}

function normalizeOpenAICompatibleEndpoint(baseURL: string | undefined): string {
  if (!baseURL || baseURL.trim().length === 0) {
    return DEFAULT_OPENAI_COMPATIBLE_ENDPOINT;
  }

  const normalizedBaseURL = baseURL.trim().replace(/\/+$/, '');
  if (normalizedBaseURL.endsWith('/chat/completions')) {
    return normalizedBaseURL;
  }

  if (/\/v\d+$/i.test(normalizedBaseURL)) {
    return `${normalizedBaseURL}/chat/completions`;
  }

  return `${normalizedBaseURL}/v1/chat/completions`;
}

function normalizeAIProvider(value: string | undefined): SupportedAIProvider {
  const normalized = value?.trim().toLowerCase();

  if (
    normalized === 'openai' ||
    normalized === 'openai-compatible' ||
    normalized === 'openai_compatible'
  ) {
    return 'openai-compatible';
  }

  return 'anthropic';
}

function getOpenAICompatibleInterviewModel(): string {
  const model =
    process.env.OPENAI_COMPATIBLE_MODEL?.trim() || process.env.OPENAI_MODEL?.trim();

  if (!model) {
    throw new Error(
      'OPENAI_COMPATIBLE_MODEL is required when AI_PROVIDER=openai-compatible'
    );
  }

  return model;
}

function getOpenAICompatibleEvaluationModel(): string {
  return (
    process.env.OPENAI_COMPATIBLE_EVALUATION_MODEL?.trim() ||
    process.env.OPENAI_EVALUATION_MODEL?.trim() ||
    getOpenAICompatibleInterviewModel()
  );
}

function extractTextFromContent(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }

  if (!Array.isArray(content)) {
    return '';
  }

  return content
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }

      if (!isRecord(part)) {
        return '';
      }

      if (typeof part.text === 'string') {
        return part.text;
      }

      if (isRecord(part.text) && typeof part.text.value === 'string') {
        return part.text.value;
      }

      return '';
    })
    .join('');
}

function extractOpenAICompatibleText(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload.choices)) {
    return '';
  }

  return payload.choices
    .map((choice) => {
      if (!isRecord(choice)) {
        return '';
      }

      const delta = isRecord(choice.delta)
        ? choice.delta
        : isRecord(choice.message)
          ? choice.message
          : null;

      if (delta) {
        const text = extractTextFromContent(delta.content);
        if (text) {
          return text;
        }
      }

      return typeof choice.text === 'string' ? choice.text : '';
    })
    .join('');
}

function parseOpenAICompatibleSseEvent(rawEvent: string): {
  done: boolean;
  text: string;
} {
  const data = rawEvent
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n')
    .trim();

  if (!data) {
    return { done: false, text: '' };
  }

  if (data === '[DONE]') {
    return { done: true, text: '' };
  }

  try {
    return {
      done: false,
      text: extractOpenAICompatibleText(JSON.parse(data)),
    };
  } catch {
    return { done: false, text: '' };
  }
}

function consumeOpenAICompatibleBuffer(buffer: string): {
  buffer: string;
  done: boolean;
  texts: string[];
} {
  const texts: string[] = [];
  let remaining = buffer;
  let separatorIndex = remaining.indexOf('\n\n');

  while (separatorIndex >= 0) {
    const rawEvent = remaining.slice(0, separatorIndex);
    remaining = remaining.slice(separatorIndex + 2);

    const parsed = parseOpenAICompatibleSseEvent(rawEvent);
    if (parsed.done) {
      return { buffer: remaining, done: true, texts };
    }

    if (parsed.text) {
      texts.push(parsed.text);
    }

    separatorIndex = remaining.indexOf('\n\n');
  }

  return { buffer: remaining, done: false, texts };
}

async function* streamAnthropicText({
  system,
  messages,
  model,
  maxTokens,
}: StreamTextOptions): AsyncGenerator<string> {
  const response = await createAnthropicClient().messages.create({
    model,
    system,
    messages,
    max_tokens: maxTokens,
    stream: true,
  });

  for await (const event of response) {
    if (
      event.type !== 'content_block_delta' ||
      event.delta.type !== 'text_delta'
    ) {
      continue;
    }

    yield event.delta.text;
  }
}

async function generateAnthropicText({
  system,
  messages,
  model,
  maxTokens,
}: StreamTextOptions): Promise<string> {
  const response = await createAnthropicClient().messages.create({
    model,
    system,
    messages,
    max_tokens: maxTokens,
  });

  return extractTextFromContent(response.content);
}

async function* streamOpenAICompatibleText({
  system,
  messages,
  model,
  maxTokens,
}: StreamTextOptions): AsyncGenerator<string> {
  const apiKey =
    process.env.OPENAI_COMPATIBLE_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim();
  const endpoint = normalizeOpenAICompatibleEndpoint(
    process.env.OPENAI_COMPATIBLE_BASE_URL || process.env.OPENAI_BASE_URL
  );

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        ...messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `OpenAI-compatible request failed with status ${response.status}: ${errorBody || response.statusText}`
    );
  }

  if (!response.body) {
    throw new Error('OpenAI-compatible request returned an empty body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, '\n');

      const parsed = consumeOpenAICompatibleBuffer(buffer);
      buffer = parsed.buffer;

      for (const text of parsed.texts) {
        yield text;
      }

      if (parsed.done) {
        return;
      }
    }

    buffer += decoder.decode();
    buffer = buffer.replace(/\r\n/g, '\n');

    const parsed = consumeOpenAICompatibleBuffer(buffer);
    for (const text of parsed.texts) {
      yield text;
    }

    if (!parsed.done && parsed.buffer.trim()) {
      const finalEvent = parseOpenAICompatibleSseEvent(parsed.buffer.trim());
      if (finalEvent.text) {
        yield finalEvent.text;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function generateOpenAICompatibleText({
  system,
  messages,
  model,
  maxTokens,
}: StreamTextOptions): Promise<string> {
  const apiKey =
    process.env.OPENAI_COMPATIBLE_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim();
  const endpoint = normalizeOpenAICompatibleEndpoint(
    process.env.OPENAI_COMPATIBLE_BASE_URL || process.env.OPENAI_BASE_URL
  );

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        ...messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `OpenAI-compatible request failed with status ${response.status}: ${errorBody || response.statusText}`
    );
  }

  const payload = await response.json();
  return extractOpenAICompatibleText(payload);
}

export function getAIProvider(): SupportedAIProvider {
  return normalizeAIProvider(process.env.AI_PROVIDER);
}

export function getInterviewModel(): string {
  if (getAIProvider() === 'openai-compatible') {
    return getOpenAICompatibleInterviewModel();
  }

  return process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL;
}

export function getEvaluationModel(): string {
  if (getAIProvider() === 'openai-compatible') {
    return getOpenAICompatibleEvaluationModel();
  }

  return process.env.ANTHROPIC_EVALUATION_MODEL || getInterviewModel();
}

export function createAnthropicClient(): Anthropic {
  const options: { apiKey?: string; baseURL?: string } = {
    apiKey: process.env.ANTHROPIC_API_KEY,
  };
  const normalizedBaseURL = normalizeAnthropicBaseURL(process.env.ANTHROPIC_BASE_URL);
  if (normalizedBaseURL) {
    options.baseURL = normalizedBaseURL;
  }
  return new Anthropic(options);
}

export function streamText(options: StreamTextOptions): AsyncGenerator<string> {
  if (getAIProvider() === 'openai-compatible') {
    return streamOpenAICompatibleText(options);
  }

  return streamAnthropicText(options);
}

export function generateText(options: StreamTextOptions): Promise<string> {
  if (getAIProvider() === 'openai-compatible') {
    return generateOpenAICompatibleText(options);
  }

  return generateAnthropicText(options);
}
