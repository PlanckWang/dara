import { NextResponse } from 'next/server';
import { addMessage, createSession } from '@/lib/queries';
import { PRESET_FIRST_AGENT_RESPONSE } from '@/lib/presetInterview';

export async function POST() {
  try {
    const session = createSession();
    addMessage(session.id, 'assistant', JSON.stringify(PRESET_FIRST_AGENT_RESPONSE));
    return NextResponse.json({ id: session.id, status: session.status });
  } catch (error) {
    console.error('Failed to create session:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}
