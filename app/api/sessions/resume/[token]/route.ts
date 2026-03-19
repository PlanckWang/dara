import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken } from '@/lib/queries';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const session = getSessionByToken(token);

    // Token not found
    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // Check if session has expired
    if (session.expires_at) {
      const expiresAt = new Date(session.expires_at);
      if (expiresAt < new Date()) {
        return NextResponse.json(
          { error: 'Session has expired' },
          { status: 410 }
        );
      }
    }

    // Check if session is still in interviewing state
    if (session.status !== 'interviewing') {
      // If completed, redirect to report
      if (session.status === 'completed' || session.status === 'evaluating') {
        return NextResponse.json({
          session_id: session.id,
          status: session.status,
        });
      }
      return NextResponse.json(
        { error: 'Session is no longer active' },
        { status: 400 }
      );
    }

    return NextResponse.json({ session_id: session.id });
  } catch (error) {
    console.error('Failed to resume session:', error);
    return NextResponse.json(
      { error: 'Failed to resume session' },
      { status: 500 }
    );
  }
}
