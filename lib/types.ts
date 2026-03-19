// Shared TypeScript types for Dara chat system

export interface AgentResponse {
  reply: string | StructuredReply;
  signal: 'continue' | 'complete';
  reason?: string;
}

export interface StructuredReply {
  text: string | null;
  questions: StructuredQuestion[];
}

export interface StructuredOption {
  label: string;
  value: string;
}

export interface StructuredQuestion {
  id: string;
  question: string;
  type: 'single' | 'multiple';
  options: StructuredOption[];
}

export interface ChatMessageData {
  id: string;
  role: 'user' | 'assistant';
  content: string; // raw JSON for assistant, text or serialized answers for user
  created_at: string;
}

export interface StructuredAnswers {
  answers: Record<string, { selected: string[]; custom: string | null }>;
  message?: string;
}

export interface UserTextMessage {
  message: string;
}

export interface SaveResult {
  url: string;
  saves_remaining: number;
  expires_at: string;
}
