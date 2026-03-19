export type {
  AgentResponse,
  StructuredOption,
  StructuredQuestion,
  StructuredReply,
} from './types';

// Session
export interface Session {
  id: string;
  created_at: string;
  status: 'interviewing' | 'evaluating' | 'completed' | 'expired';
  save_count: number;
  expires_at: string | null;
  resume_token: string | null;
}

// Message
export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string; // raw JSON for assistant, serialized answer for user
  created_at: string;
}

// Report
export interface Report {
  id: string;
  session_id: string;
  content: string;
  created_at: string;
}

// User answer format
export interface UserAnswer {
  answers?: Record<string, { selected: string[]; custom: string | null }>;
  message?: string;
}
