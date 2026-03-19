import type { AgentResponse, StructuredQuestion } from './types';

export const PRESET_FIRST_QUESTION_ID = 'preset-first-question';
export const PRESET_FIRST_PROGRESS_LABEL = "What's in the dataset?";
export const PRESET_FIRST_INTRO =
  "Hi! I'm DARA.\n\nWe'll begin with one simple grounding question so I can get a feel for your dataset and guide the conversation in the right direction.\n\nThis isn't a test, and you don't need to have everything perfectly figured out before answering. Short or approximate answers are completely fine. We'll work through it together, one step at a time.";

export const PRESET_FIRST_QUESTION: StructuredQuestion = {
  id: PRESET_FIRST_QUESTION_ID,
  question: 'What does each entry in the dataset represent?',
  type: 'single',
  options: [
    { label: 'a person', value: 'a person' },
    { label: 'a document', value: 'a document' },
    { label: 'a photo', value: 'a photo' },
    { label: 'a country', value: 'a country' },
    { label: 'other', value: 'other' },
  ],
};

export const PRESET_FIRST_AGENT_RESPONSE: AgentResponse = {
  reply: {
    text: PRESET_FIRST_INTRO,
    questions: [PRESET_FIRST_QUESTION],
  },
  signal: 'continue',
  reason: 'composition',
};

export function isPresetFirstQuestion(
  question: StructuredQuestion | null | undefined
): boolean {
  return question?.id === PRESET_FIRST_QUESTION_ID;
}
