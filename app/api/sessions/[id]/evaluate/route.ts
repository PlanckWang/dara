import { NextRequest, NextResponse } from 'next/server';
import {
  getSession,
  getMessages,
  updateSessionStatus,
  saveReport,
} from '@/lib/queries';
import {
  getEvaluationSystemPrompt,
  getEvaluationModel,
  streamText,
} from '@/lib/ai';
import { buildVisibleTranscript } from '@/lib/visibleTranscript';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params;

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    if (session.status !== 'evaluating' && session.status !== 'completed') {
      return NextResponse.json(
        { error: 'Session is not ready for evaluation' },
        { status: 400 }
      );
    }

    // If already completed, check for existing report
    if (session.status === 'completed') {
      const { getReport } = await import('@/lib/queries');
      const existingReport = getReport(sessionId);
      if (existingReport) {
        // Return the existing report as a stream-like response
        return new Response(existingReport.content, {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
          },
        });
      }
    }

    // Load all messages from DB
    const messages = getMessages(sessionId);
    const transcript = buildVisibleTranscript(messages);
    const transcriptPrompt = `Please evaluate the following interview transcript:\n\n${transcript}`;

    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullText = '';
          const encoder = new TextEncoder();

          for await (const text of streamText({
            model: getEvaluationModel(),
            system: getEvaluationSystemPrompt(),
            messages: [{ role: 'user', content: transcriptPrompt }],
            maxTokens: 8192,
          })) {
            fullText += text;
            controller.enqueue(encoder.encode(text));
          }

          // Save report after streaming completes
          saveReport(sessionId, fullText);
          updateSessionStatus(sessionId, 'completed');
          controller.close();
        } catch (error) {
          console.error('Evaluation streaming error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Evaluation error:', error);
    return NextResponse.json(
      { error: 'Failed to evaluate session' },
      { status: 500 }
    );
  }
}
