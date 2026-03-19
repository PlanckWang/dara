import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession } from '@/lib/queries';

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

    // Validate session status is 'interviewing'
    if (session.status !== 'interviewing') {
      return NextResponse.json(
        { error: 'Session is not in interviewing state' },
        { status: 400 }
      );
    }

    // Validate save_count < max saves
    const maxSaves = parseInt(process.env.MAX_SAVES_PER_SESSION || '2', 10);
    if (session.save_count >= maxSaves) {
      return NextResponse.json(
        { error: 'Maximum save count reached' },
        { status: 409 }
      );
    }

    const result = saveSession(sessionId);

    return NextResponse.json({
      url: `/resume/${result.resume_token}`,
      saves_remaining: result.saves_remaining,
      expires_at: result.expires_at,
    });
  } catch (error) {
    console.error('Failed to save session:', error);
    return NextResponse.json(
      { error: 'Failed to save session' },
      { status: 500 }
    );
  }
}
