import { NextRequest, NextResponse } from 'next/server';
import {
  getSession,
  addMessage,
  getMessages,
  updateSessionStatus,
} from '@/lib/queries';
import {
  getInterviewSystemPrompt,
  getInterviewModel,
  generateText,
  streamText,
} from '@/lib/ai';
import type { AgentResponse } from '@/lib/schema';
import {
  parseFinalAgentResponse,
  parsePartialAgentResponseWithMetadata,
  parseReadyAgentResponse,
} from '@/lib/agentResponseStream';

type ConversationMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const SYNTHETIC_KICKOFF_MESSAGE =
  'Begin the dataset documentation interview and continue from the seeded conversation context below.';

function buildConversationMessages(
  messages: { role: string; content: string }[]
): ConversationMessage[] {
  const normalized: ConversationMessage[] = [];

  for (const message of messages) {
    if (message.role !== 'user' && message.role !== 'assistant') {
      continue;
    }

    const nextMessage: ConversationMessage = {
      role: message.role,
      content: message.content,
    };

    const previousMessage = normalized.at(-1);
    if (previousMessage?.role === nextMessage.role) {
      previousMessage.content += `\n\n${nextMessage.content}`;
      continue;
    }

    normalized.push(nextMessage);
  }

  if (normalized.length === 0) {
    return [{ role: 'user', content: SYNTHETIC_KICKOFF_MESSAGE }];
  }

  if (normalized[0].role !== 'user') {
    normalized.unshift({
      role: 'user',
      content: SYNTHETIC_KICKOFF_MESSAGE,
    });
  }

  return normalized;
}

function getErrorDetails(error: unknown): string {
  if (error && typeof error === 'object') {
    const parts: string[] = [];

    if ('status' in error && typeof error.status === 'number') {
      parts.push(`status ${error.status}`);
    }

    if ('message' in error && typeof error.message === 'string') {
      parts.push(error.message);
    }

    if ('error' in error && error.error) {
      try {
        parts.push(JSON.stringify(error.error));
      } catch {
        parts.push(String(error.error));
      }
    }

    if (parts.length > 0) {
      return parts.join(': ');
    }
  }

  return error instanceof Error ? error.message : 'Unknown error';
}

function summarizeRawPayload(raw: string): { rawLength: number; rawTail: string } {
  return {
    rawLength: raw.length,
    rawTail: raw.slice(-240),
  };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params;

    // Validate session exists and is in interviewing state
    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    if (session.status !== 'interviewing') {
      return NextResponse.json(
        { error: 'Session is not in interviewing state' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Save user message to DB (serialize the body as JSON string)
    const userContent = JSON.stringify(body);
    addMessage(sessionId, 'user', userContent);

    // Load all messages for this session
    const allMessages = getMessages(sessionId);
    const conversationMessages = buildConversationMessages(allMessages);

    // Stream transport-level events for this assistant turn.
    const encoder = new TextEncoder();

    const sendEvent = (
      controller: ReadableStreamDefaultController<Uint8Array>,
      type: 'snapshot' | 'done' | 'error',
      payload: unknown
    ) => {
      controller.enqueue(
        encoder.encode(`event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`)
      );
    };

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let rawJson = '';
        let lastSnapshot = '';
        const streamRequest = {
          model: getInterviewModel(),
          system: getInterviewSystemPrompt(),
          messages: conversationMessages,
          maxTokens: 4096,
        } as const;

        const finishTurn = (agentResponse: AgentResponse) => {
          const finalPayload = JSON.stringify(agentResponse);
          const finalSnapshot = {
            response: agentResponse,
            meta: {
              structuredQuestionsClosed: typeof agentResponse.reply !== 'string',
            },
          };
          const serializedSnapshot = JSON.stringify(finalSnapshot);

          if (serializedSnapshot !== lastSnapshot) {
            lastSnapshot = serializedSnapshot;
            sendEvent(controller, 'snapshot', finalSnapshot);
          }

          addMessage(sessionId, 'assistant', finalPayload);

          if (agentResponse.signal === 'complete') {
            updateSessionStatus(sessionId, 'evaluating');
          }

          sendEvent(controller, 'done', {
            turnComplete: true,
            signal: agentResponse.signal,
          });
          controller.close();
        };

        const parseOrRecoverFinalResponse = async (): Promise<AgentResponse> => {
          try {
            return parseFinalAgentResponse(rawJson);
          } catch {
            console.warn(
              'Primary chat stream ended with invalid JSON; retrying once without streaming',
              {
                sessionId,
                ...summarizeRawPayload(rawJson),
              }
            );

            const fallbackRaw = await generateText(streamRequest);

            try {
              return parseFinalAgentResponse(fallbackRaw);
            } catch (fallbackError) {
              console.error(
                'Fallback chat completion also returned invalid JSON',
                {
                  sessionId,
                  primary: summarizeRawPayload(rawJson),
                  fallback: summarizeRawPayload(fallbackRaw),
                }
              );
              throw fallbackError;
            }
          }
        };

        try {
          for await (const text of streamText(streamRequest)) {
            rawJson += text;

            const snapshot = parsePartialAgentResponseWithMetadata(rawJson);
            if (!snapshot) {
              continue;
            }

            const serializedSnapshot = JSON.stringify(snapshot);
            const readyResponse = parseReadyAgentResponse(rawJson);

            if (serializedSnapshot !== lastSnapshot) {
              lastSnapshot = serializedSnapshot;
              sendEvent(controller, 'snapshot', snapshot);
            }

            if (readyResponse) {
              finishTurn(readyResponse);
              return;
            }
          }

          const agentResponse: AgentResponse = await parseOrRecoverFinalResponse();
          finishTurn(agentResponse);
        } catch (error) {
          const details = getErrorDetails(error);
          console.error('Chat streaming error:', details, error);
          sendEvent(controller, 'error', {
            message: 'Failed to process chat message',
            details,
          });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    const details = getErrorDetails(error);
    console.error('Chat error:', details, error);
    return NextResponse.json(
      { error: 'Failed to process chat message', details },
      { status: 500 }
    );
  }
}
