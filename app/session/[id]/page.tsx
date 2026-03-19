'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type {
  ChatMessageData,
  AgentResponse,
  SaveResult,
  StructuredReply,
} from '@/lib/types';
import { parseStoredAgentResponse } from '@/lib/agentResponse';
import type { Session } from '@/lib/schema';
import DashedFrame from '@/components/DashedFrame';
import ChatInput from '@/components/ChatInput';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import NextIndicator from '@/components/NextIndicator';
import StructuredQuestion, {
  type StructuredQuestionHandle,
  type StructuredQuestionStepState,
} from '@/components/StructuredQuestion';
import SaveButton from '@/components/SaveButton';
import { PRESET_FIRST_QUESTION, isPresetFirstQuestion } from '@/lib/presetInterview';

type ChatStreamEvent =
  | {
      type: 'snapshot';
      payload: {
        response: AgentResponse;
        meta: { structuredQuestionsClosed: boolean };
      };
    }
  | {
      type: 'done';
      payload: { turnComplete: true; signal: AgentResponse['signal'] };
    }
  | {
      type: 'error';
      payload: { message: string; details?: string };
    };

const FINAL_REPORT_REDIRECT_DELAY_MS = 10_000;

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function parseAssistantContent(content: string): AgentResponse | null {
  return parseStoredAgentResponse(content);
}

function parseStreamChunk(chunk: string): ChatStreamEvent | null {
  const lines = chunk.split('\n');
  let eventType: ChatStreamEvent['type'] | null = null;
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('event:')) {
      const type = line.slice(6).trim();
      if (type === 'snapshot' || type === 'done' || type === 'error') {
        eventType = type;
      }
      continue;
    }

    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (!eventType || dataLines.length === 0) {
    return null;
  }

  try {
    return {
      type: eventType,
      payload: JSON.parse(dataLines.join('\n')),
    } as ChatStreamEvent;
  } catch {
    return null;
  }
}

type ReviewTurn =
  | {
      kind: 'structured';
      assistantId: string;
      stepNumber: number;
      reply: StructuredReply;
      answers: Record<string, { selected: string[]; custom: string | null }> | null;
      note: string | null;
    }
  | {
      kind: 'text';
      assistantId: string;
      stepNumber: number;
      prompt: string;
      answer: string | null;
    };

function isStructuredReplyPayload(reply: AgentResponse['reply']): reply is StructuredReply {
  return typeof reply !== 'string';
}

function parseUserContent(
  content: string
): { type: 'answers'; answers: Record<string, { selected: string[]; custom: string | null }>; message: string | null } | { type: 'text'; message: string } | null {
  try {
    const parsed = JSON.parse(content) as unknown;

    if (parsed && typeof parsed === 'object' && 'answers' in parsed) {
      const record = parsed as {
        answers?: Record<string, { selected: string[]; custom: string | null }>;
        message?: string;
      };

      return {
        type: 'answers',
        answers: record.answers ?? {},
        message: typeof record.message === 'string' ? record.message : null,
      };
    }

    if (parsed && typeof parsed === 'object' && 'message' in parsed) {
      const record = parsed as { message?: string };
      return {
        type: 'text',
        message: typeof record.message === 'string' ? record.message : '',
      };
    }
  } catch {
    return { type: 'text', message: content };
  }

  return null;
}

function buildReviewTurns(messages: ChatMessageData[]): ReviewTurn[] {
  const turns: ReviewTurn[] = [];
  let stepNumber = 0;

  for (let index = 0; index < messages.length; index += 1) {
    const message = messages[index];
    if (message.role !== 'assistant') {
      continue;
    }

    const parsedAssistant = parseAssistantContent(message.content);
    if (!parsedAssistant || parsedAssistant.signal === 'complete') {
      continue;
    }

    stepNumber += 1;

    const nextMessage = messages[index + 1];
    const parsedUser =
      nextMessage?.role === 'user' ? parseUserContent(nextMessage.content) : null;

    if (isStructuredReplyPayload(parsedAssistant.reply)) {
      turns.push({
        kind: 'structured',
        assistantId: message.id,
        stepNumber,
        reply: parsedAssistant.reply,
        answers: parsedUser?.type === 'answers' ? parsedUser.answers : null,
        note:
          parsedUser?.type === 'answers'
            ? parsedUser.message
            : parsedUser?.type === 'text'
              ? parsedUser.message
              : null,
      });
      continue;
    }

    turns.push({
      kind: 'text',
      assistantId: message.id,
      stepNumber,
      prompt: parsedAssistant.reply,
      answer: parsedUser?.type === 'text' ? parsedUser.message : null,
    });
  }

  return turns;
}

function ReviewTurnHeader({
  stepNumber,
  totalTurns,
}: {
  stepNumber: number;
  totalTurns: number;
}) {
  return (
    <section className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-5">
      <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
        Review mode
      </p>
      <p className="mt-4 font-mono text-[0.98rem] font-medium leading-7 tracking-[-0.02em] text-foreground/80">
        Question {stepNumber} of {totalTurns}. This view is read-only and only opens after the
        evaluation report has finished generating.
      </p>
    </section>
  );
}

function ReviewAnswerValue({
  answer,
}: {
  answer?: { selected: string[]; custom: string | null } | null;
}) {
  const normalizedSelected = (answer?.selected ?? []).filter(
    (value) => !(answer?.custom && value === 'other')
  );
  const hasAnswer =
    normalizedSelected.length > 0 || Boolean(answer?.custom?.trim());

  if (!hasAnswer) {
    return (
      <p className="font-mono text-[0.95rem] font-medium leading-7 tracking-[-0.02em] text-text-secondary">
        No response recorded.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {normalizedSelected.map((value) => (
        <span
          key={value}
          className="rounded-full border-[2px] border-black bg-chat-bg px-4 py-2 font-mono text-[0.88rem] font-semibold leading-6 tracking-[-0.02em] text-foreground"
        >
          {value}
        </span>
      ))}

      {answer?.custom && (
        <span className="rounded-full border-[2px] border-primary bg-primary px-4 py-2 font-mono text-[0.88rem] font-semibold leading-6 tracking-[-0.02em] text-white">
          {answer.custom}
        </span>
      )}
    </div>
  );
}

function ReviewTurnView({
  turn,
  totalTurns,
}: {
  turn: ReviewTurn;
  totalTurns: number;
}) {
  return (
    <div className="space-y-6">
      <ReviewTurnHeader stepNumber={turn.stepNumber} totalTurns={totalTurns} />

      {turn.kind === 'structured' ? (
        <>
          {turn.reply.text && (
            <section className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-6">
              <MarkdownRenderer content={turn.reply.text} variant="display" />
            </section>
          )}

          <div className="space-y-4">
            {turn.reply.questions.map((question, index) => (
              <section
                key={question.id}
                className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-6"
              >
                <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
                  Prompt {index + 1}
                </p>
                <div className="mt-4">
                  <MarkdownRenderer content={question.question} variant="answer" />
                </div>

                <div className="mt-5 rounded-[1.4rem] border border-black/10 bg-chat-bg px-4 py-4">
                  <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-text-secondary">
                    Your answer
                  </p>
                  <div className="mt-3">
                    <ReviewAnswerValue answer={turn.answers?.[question.id]} />
                  </div>
                </div>
              </section>
            ))}
          </div>

          {turn.note && turn.note.trim().length > 0 && (
            <section className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-6">
              <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
                Additional note
              </p>
              <div className="mt-4">
                <MarkdownRenderer content={turn.note} variant="answer" />
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          <section className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-6">
            <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
              Assistant prompt
            </p>
            <div className="mt-4">
              <MarkdownRenderer content={turn.prompt} variant="display" />
            </div>
          </section>

          <section className="rounded-[2rem] border-[3px] border-black bg-white px-6 py-6">
            <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
              Your answer
            </p>
            <div className="mt-4">
              {turn.answer && turn.answer.trim().length > 0 ? (
                <MarkdownRenderer content={turn.answer} variant="answer" />
              ) : (
                <p className="font-mono text-[0.95rem] font-medium leading-7 tracking-[-0.02em] text-text-secondary">
                  No response recorded.
                </p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function ChatSessionPage() {
  const params = useParams();
  const sessionId = params.id as string;

  return <ChatSessionView key={sessionId} sessionId={sessionId} />;
}

function ChatSessionView({ sessionId }: { sessionId: string }) {
  const router = useRouter();

  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [sessionStatus, setSessionStatus] = useState<Session['status'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [savesRemaining, setSavesRemaining] = useState(2);
  const [initDone, setInitDone] = useState(false);
  const [reviewTurnIndex, setReviewTurnIndex] = useState(0);
  const [structuredStepState, setStructuredStepState] = useState<StructuredQuestionStepState | null>(null);
  const [structuredQuestionsClosed, setStructuredQuestionsClosed] = useState(false);
  const structuredQuestionRef = useRef<StructuredQuestionHandle>(null);
  const latestAssistantMessage = [...messages]
    .reverse()
    .find((message) => message.role === 'assistant');
  const latestAssistantId = latestAssistantMessage?.id;

  useEffect(() => {
    setStructuredStepState(null);
    setStructuredQuestionsClosed(false);
  }, [latestAssistantId, sessionId]);

  const sendChatMessage = useCallback(
    async (body?: Record<string, unknown>) => {
      const requestBody = body || { message: '' };
      const assistantId = generateId();
      const assistantCreatedAt = new Date().toISOString();
      const placeholderResponse: AgentResponse = {
        reply: '',
        signal: 'continue',
        reason: '',
      };

      setIsLoading(true);
      setStructuredQuestionsClosed(false);
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          content: JSON.stringify(placeholderResponse),
          created_at: assistantCreatedAt,
        },
      ]);

      try {
        let streamCompleted = false;
        let finalSignal: AgentResponse['signal'] = 'continue';

        const res = await fetch(`/api/sessions/${sessionId}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });

        if (!res.ok) {
          throw new Error('Chat request failed');
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const upsertAssistantMessage = (agentResponse: AgentResponse) => {
          finalSignal = agentResponse.signal;

          setMessages((prev) => {
            const assistantMessage: ChatMessageData = {
              id: assistantId,
              role: 'assistant',
              content: JSON.stringify(agentResponse),
              created_at: assistantCreatedAt,
            };
            const existingIndex = prev.findIndex((message) => message.id === assistantId);

            if (existingIndex >= 0) {
              const next = [...prev];
              next[existingIndex] = assistantMessage;
              return next;
            }

            return [...prev, assistantMessage];
          });
        };

        if (!reader) {
          throw new Error('Missing response stream');
        }

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });

          let separatorIndex = buffer.indexOf('\n\n');
          while (separatorIndex >= 0) {
            const rawEvent = buffer.slice(0, separatorIndex);
            buffer = buffer.slice(separatorIndex + 2);

            const parsedEvent = parseStreamChunk(rawEvent);
            if (parsedEvent?.type === 'snapshot') {
              upsertAssistantMessage(parsedEvent.payload.response);
              setStructuredQuestionsClosed(
                parsedEvent.payload.meta.structuredQuestionsClosed
              );
            }

            if (parsedEvent?.type === 'done') {
              streamCompleted = true;
              finalSignal = parsedEvent.payload.signal;
            }

            if (parsedEvent?.type === 'error') {
              throw new Error(parsedEvent.payload.details || parsedEvent.payload.message);
            }

            separatorIndex = buffer.indexOf('\n\n');
          }
        }

        const trailingEvent = parseStreamChunk(buffer.trim());
        if (trailingEvent?.type === 'snapshot') {
          upsertAssistantMessage(trailingEvent.payload.response);
          setStructuredQuestionsClosed(
            trailingEvent.payload.meta.structuredQuestionsClosed
          );
        }
        if (trailingEvent?.type === 'done') {
          streamCompleted = true;
          finalSignal = trailingEvent.payload.signal;
        }
        if (trailingEvent?.type === 'error') {
          throw new Error(trailingEvent.payload.details || trailingEvent.payload.message);
        }

        if (!streamCompleted) {
          throw new Error('Assistant stream ended unexpectedly');
        }

        if (finalSignal === 'complete') {
          setIsComplete(true);
        }
      } catch {
        setMessages((prev) => prev.filter((message) => message.id !== assistantId));
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId]
  );

  // Fetch existing messages and init on mount
  useEffect(() => {
    if (initDone) return;

    async function init() {
      try {
        // 1. Fetch existing messages
        const res = await fetch(`/api/sessions/${sessionId}/messages`);
        if (!res.ok) {
          // Session doesn't exist, go back to landing
          router.push('/');
          return;
        }

        const data = await res.json();
        const nextSessionStatus =
          data &&
          typeof data === 'object' &&
          data.session &&
          typeof data.session.status === 'string'
            ? (data.session.status as Session['status'])
            : null;
        const existingMessages: ChatMessageData[] = Array.isArray(data)
          ? data
          : data.messages || [];

        setSessionStatus(nextSessionStatus);

        if (existingMessages.length > 0) {
          setMessages(existingMessages);

          // Check if already complete
          const lastAssistant = [...existingMessages].reverse().find((m) => m.role === 'assistant');
          if (lastAssistant) {
            const parsed = parseAssistantContent(lastAssistant.content);
            if (parsed?.signal === 'complete') {
              setIsComplete(true);
            }
          }
        } else {
          setSessionStatus('interviewing');
          // 2. No messages — send init request to get Agent 1's opening
          await sendChatMessage({ message: '' });
        }
      } catch {
        // Network error, silently handle
      }

      setInitDone(true);
    }

    init();
  }, [initDone, router, sessionId, sendChatMessage]);

  const handleSendText = async (text: string) => {
    if (isComplete || isLoading) return;

    const userMessage: ChatMessageData = {
      id: generateId(),
      role: 'user',
      content: JSON.stringify({ message: text }),
      created_at: new Date().toISOString(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    await sendChatMessage({ message: text });
  };

  const handleStructuredSubmit = async (
    answers: Record<string, { selected: string[]; custom: string | null }>
  ) => {
    if (isComplete || isLoading) return;

    const payload = { answers };

    const userMessage: ChatMessageData = {
      id: generateId(),
      role: 'user',
      content: JSON.stringify(payload),
      created_at: new Date().toISOString(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    await sendChatMessage(payload);
  };

  const handleSave = (result: SaveResult) => {
    setSavesRemaining(result.saves_remaining);
  };

  const reviewTurns = useMemo(() => buildReviewTurns(messages), [messages]);
  const isReviewMode = sessionStatus === 'completed' && reviewTurns.length > 0;
  const shouldAutoRedirectToReport = isComplete && sessionStatus !== 'completed';

  useEffect(() => {
    if (!shouldAutoRedirectToReport) {
      setRedirectCountdown(null);
      return;
    }

    const redirectDeadline = Date.now() + FINAL_REPORT_REDIRECT_DELAY_MS;
    const updateCountdown = () => {
      const remainingMs = redirectDeadline - Date.now();
      const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
      setRedirectCountdown(remainingSeconds);
    };

    updateCountdown();

    const intervalId = window.setInterval(updateCountdown, 250);
    const timeoutId = window.setTimeout(() => {
      router.push(`/session/${sessionId}/report`);
    }, FINAL_REPORT_REDIRECT_DELAY_MS);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [router, sessionId, shouldAutoRedirectToReport]);

  useEffect(() => {
    if (!isReviewMode) {
      setReviewTurnIndex(0);
      return;
    }

    setReviewTurnIndex(reviewTurns.length - 1);
  }, [isReviewMode, reviewTurns.length]);

  const latestAssistant = latestAssistantMessage
    ? parseAssistantContent(latestAssistantMessage.content)
    : null;

  const assistantStep = Math.max(
    1,
    messages.filter((message) => message.role === 'assistant').length
  );

  const structuredReply =
    latestAssistant && typeof latestAssistant.reply !== 'string'
      ? (latestAssistant.reply as StructuredReply)
      : null;
  const plainReply =
    latestAssistant && typeof latestAssistant.reply === 'string'
      ? latestAssistant.reply
      : null;
  const streamingQuestionReserveText =
    structuredReply?.questions[0] && isPresetFirstQuestion(structuredReply.questions[0])
      ? PRESET_FIRST_QUESTION.question
      : null;
  const assistantHasStartedReply =
    structuredReply !== null || (typeof plainReply === 'string' && plainReply.length > 0);
  const showThinkingIndicator = isLoading && !assistantHasStartedReply;
  const showChatInput =
    !isComplete && !isLoading && typeof plainReply === 'string' && plainReply.trim().length > 0;

  const isBootstrappingSession = !latestAssistantMessage && messages.length === 0;
  const structuredActionLabel = 'NEXT';
  const canProceedStructured =
    Boolean(structuredStepState?.canProceed) && !isLoading;
  const activeReviewTurn = isReviewMode
    ? reviewTurns[
        Math.min(Math.max(reviewTurnIndex, 0), Math.max(reviewTurns.length - 1, 0))
      ] ?? null
    : null;
  const canReviewEarlier = isReviewMode && reviewTurnIndex > 0;
  const canReviewLater =
    isReviewMode && reviewTurnIndex < reviewTurns.length - 1;
  const canReturnToReport = isReviewMode && !canReviewLater;
  const sectionLabel = isReviewMode ? 'REVIEW Q&A' : `QUESTION ${assistantStep}`;

  return (
    <div className="min-h-screen bg-primary p-3 sm:p-5 lg:p-12">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[84rem] rounded-[3.9375rem] border-[5px] border-primary bg-white p-4 sm:min-h-[calc(100vh-2.5rem)] sm:p-6 lg:min-h-[58.25rem]">
        <DashedFrame className="flex-1" contentClassName="flex h-full flex-col">
          <div className="px-6 pt-10 text-center sm:px-10 lg:px-16 lg:pt-14">
            <p className="font-display text-[clamp(2.25rem,4vw,3.75rem)] leading-none tracking-[0.01em] text-primary">
              {sectionLabel}
            </p>
          </div>

          <main className="flex flex-1 flex-col">
            {isReviewMode && activeReviewTurn ? (
              <>
                <div className="flex flex-1 items-start justify-center px-6 pb-28 pt-8 sm:px-10 lg:px-24 lg:pb-36 lg:pt-10">
                  <div className="w-full max-w-[58.1875rem]">
                    <ReviewTurnView
                      turn={activeReviewTurn}
                      totalTurns={reviewTurns.length}
                    />
                  </div>
                </div>

                <div className="absolute inset-x-0 bottom-8 flex items-end justify-between gap-4 px-4 sm:px-8 lg:px-12">
                  <div className="flex w-[14rem] justify-start">
                    <button
                      type="button"
                      onClick={() =>
                        setReviewTurnIndex((prev) => Math.max(prev - 1, 0))
                      }
                      disabled={!canReviewEarlier}
                      className={`inline-flex items-center gap-4 rounded-[0.875rem] px-2 py-1 transition-colors duration-150 ${
                        canReviewEarlier
                          ? 'cursor-pointer text-black hover:text-primary'
                          : 'cursor-not-allowed text-black/30'
                      }`}
                    >
                      <span className="inline-flex rotate-180 items-center">
                        <NextIndicator />
                      </span>
                      <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
                        EARLIER
                      </span>
                    </button>
                  </div>

                  <div className="flex w-[14rem] justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (canReviewLater) {
                          setReviewTurnIndex((prev) =>
                            Math.min(prev + 1, reviewTurns.length - 1)
                          );
                          return;
                        }

                        router.push(`/session/${sessionId}/report`);
                      }}
                      disabled={!canReviewLater && !canReturnToReport}
                      className={`inline-flex items-center gap-4 rounded-[0.875rem] px-2 py-1 transition-colors duration-150 ${
                        canReviewLater || canReturnToReport
                          ? 'cursor-pointer text-black hover:text-primary'
                          : 'cursor-not-allowed text-black/30'
                      }`}
                    >
                      <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
                        {canReviewLater ? 'LATER' : 'REPORT'}
                      </span>
                      <NextIndicator />
                    </button>
                  </div>
                </div>
              </>
            ) : structuredReply ? (
              <>
                <div className="flex flex-1 items-start justify-center px-6 pb-28 pt-8 sm:px-10 lg:px-24 lg:pb-36 lg:pt-10">
                  <div className="w-full max-w-[58.1875rem]">
                    <StructuredQuestion
                      ref={structuredQuestionRef}
                      key={latestAssistantMessage?.id}
                      intro={structuredReply.text}
                      questions={structuredReply.questions}
                      onSubmit={handleStructuredSubmit}
                      onStepStateChange={setStructuredStepState}
                      disabled={isLoading || isComplete}
                      showInlineSubmit={false}
                      showCustomOption={!isLoading || structuredQuestionsClosed}
                      showStreamingCaret={isLoading}
                      streamingQuestionReserveText={streamingQuestionReserveText}
                      animated
                    />
                  </div>
                </div>

                {!isComplete && (
                  <div className="absolute inset-x-0 bottom-8 flex items-end justify-between gap-4 px-4 sm:px-8 lg:px-12">
                    <div className="flex w-[14rem] justify-start">
                      <SaveButton
                        sessionId={sessionId}
                        savesRemaining={savesRemaining}
                        onSave={handleSave}
                      />
                    </div>
                    <div className="flex w-[14rem] justify-end">
                      <button
                        type="button"
                        onClick={() => structuredQuestionRef.current?.proceed()}
                        disabled={!canProceedStructured}
                        className={`inline-flex items-center gap-4 rounded-[0.875rem] px-2 py-1 transition-colors duration-150 ${
                          canProceedStructured
                            ? 'cursor-pointer text-black hover:text-primary'
                            : 'cursor-not-allowed text-black/30'
                        }`}
                      >
                        <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
                          {structuredActionLabel}
                        </span>
                        <NextIndicator />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : isBootstrappingSession ? (
              <div className="flex flex-1" />
            ) : (
              <>
                <div className="flex flex-1 items-start justify-center px-6 pb-28 pt-8 sm:px-10 lg:px-24 lg:pb-36 lg:pt-10">
                  <div className="w-full max-w-[58.1875rem]">
                    {plainReply && (
                      <div className="mx-auto max-w-[54rem] text-left">
                        {isLoading ? (
                          <p className="font-mono text-[clamp(0.9375rem,1.35vw,1rem)] font-semibold leading-[1.65] tracking-[-0.02em] whitespace-pre-wrap text-foreground">
                            {plainReply}
                          </p>
                        ) : (
                          <MarkdownRenderer content={plainReply} variant="display" />
                        )}
                      </div>
                    )}
                    {showThinkingIndicator && (
                      <div className="mx-auto max-w-[54rem] text-left">
                        <div className="inline-flex items-center gap-3 text-text-secondary">
                          <span className="flex gap-1">
                            {Array.from({ length: 3 }, (_, index) => (
                              <span
                                key={index}
                                className="motion-dot h-2.5 w-2.5 rounded-full bg-primary/70"
                                style={{ animationDelay: `${index * 120}ms` }}
                              />
                            ))}
                          </span>
                          <p className="font-mono text-[0.95rem] font-semibold uppercase tracking-[0.22em]">
                            Thinking
                          </p>
                        </div>
                      </div>
                    )}
                    {shouldAutoRedirectToReport && redirectCountdown !== null && (
                      <p className="mt-6 text-center font-mono text-[1rem] font-semibold tracking-[0.02em] text-text-secondary">
                        Redirecting to your evaluation report in {redirectCountdown}s...
                      </p>
                    )}
                  </div>
                </div>

                {showChatInput && (
                  <div className="px-4 pb-4 sm:px-8 sm:pb-8">
                    <ChatInput onSend={handleSendText} />
                  </div>
                )}
              </>
            )}
          </main>
        </DashedFrame>
      </div>
    </div>
  );
}
