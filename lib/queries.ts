import db from './db';
import type { Session, Message, Report } from './schema';
import crypto from 'crypto';

function generateId(): string {
  return crypto.randomUUID();
}

export function createSession(): Session {
  const id = generateId();
  const stmt = db.prepare(
    `INSERT INTO sessions (id) VALUES (?) RETURNING *`
  );
  const row = stmt.get(id) as Session;
  return row;
}

export function getSession(id: string): Session | null {
  const stmt = db.prepare(`SELECT * FROM sessions WHERE id = ?`);
  const row = stmt.get(id) as Session | undefined;
  return row ?? null;
}

export function getSessionByToken(token: string): Session | null {
  const stmt = db.prepare(`SELECT * FROM sessions WHERE resume_token = ?`);
  const row = stmt.get(token) as Session | undefined;
  return row ?? null;
}

export function updateSessionStatus(id: string, status: string): void {
  const stmt = db.prepare(`UPDATE sessions SET status = ? WHERE id = ?`);
  stmt.run(status, id);
}

export function saveSession(
  id: string
): { resume_token: string; saves_remaining: number; expires_at: string } {
  const token = generateId();
  const expiryHours = parseInt(process.env.SESSION_EXPIRY_HOURS || '6', 10);
  const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000).toISOString();

  const stmt = db.prepare(`
    UPDATE sessions
    SET save_count = save_count + 1,
        resume_token = ?,
        expires_at = ?
    WHERE id = ?
  `);
  stmt.run(token, expiresAt, id);

  const session = getSession(id)!;
  const maxSaves = parseInt(process.env.MAX_SAVES_PER_SESSION || '2', 10);

  return {
    resume_token: token,
    saves_remaining: maxSaves - session.save_count,
    expires_at: expiresAt,
  };
}

export function addMessage(
  sessionId: string,
  role: string,
  content: string
): Message {
  const id = generateId();
  const stmt = db.prepare(
    `INSERT INTO messages (id, session_id, role, content) VALUES (?, ?, ?, ?) RETURNING *`
  );
  const row = stmt.get(id, sessionId, role, content) as Message;
  return row;
}

export function getMessages(sessionId: string): Message[] {
  const stmt = db.prepare(
    `SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC`
  );
  const rows = stmt.all(sessionId) as Message[];
  return rows;
}

export function saveReport(sessionId: string, content: string): Report {
  const id = generateId();
  const stmt = db.prepare(
    `INSERT INTO reports (id, session_id, content) VALUES (?, ?, ?) RETURNING *`
  );
  const row = stmt.get(id, sessionId, content) as Report;
  return row;
}

export function getReport(sessionId: string): Report | null {
  const stmt = db.prepare(`SELECT * FROM reports WHERE session_id = ?`);
  const row = stmt.get(sessionId) as Report | undefined;
  return row ?? null;
}
