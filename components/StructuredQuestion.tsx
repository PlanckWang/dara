'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import NextIndicator from '@/components/NextIndicator';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import StreamingCaret from '@/components/StreamingCaret';
import type { StructuredQuestion as StructuredQuestionType } from '@/lib/types';

export interface StructuredQuestionHandle {
  proceed: () => void;
}

export interface StructuredQuestionStepState {
  currentQuestion: StructuredQuestionType | null;
  currentQuestionIndex: number;
  questionCount: number;
  canProceed: boolean;
  isLastQuestion: boolean;
}

interface StructuredQuestionProps {
  intro?: string | null;
  questions: StructuredQuestionType[];
  onSubmit: (answers: Record<string, { selected: string[]; custom: string | null }>) => void;
  onAnswersChange?: (
    answers: Record<string, { selected: string[]; custom: string | null }>
  ) => void;
  onStepStateChange?: (state: StructuredQuestionStepState) => void;
  disabled?: boolean;
  showInlineSubmit?: boolean;
  animated?: boolean;
  showCustomOption?: boolean;
  showStreamingCaret?: boolean;
  streamingQuestionReserveText?: string | null;
}

const OTHER_OPTION_VALUE = 'other';

function StreamingTextBlock({
  content,
  variant,
  align = 'left',
  reserveContent,
}: {
  content: string;
  variant: 'display' | 'question';
  align?: 'left' | 'center';
  reserveContent?: string | null;
}) {
  const textClass =
    variant === 'display'
      ? 'font-mono text-[clamp(0.9375rem,1.35vw,1rem)] font-semibold leading-[1.65] tracking-[-0.02em] text-foreground'
      : 'font-mono text-[clamp(1.25rem,2.2vw,1.625rem)] font-bold leading-[1.5] tracking-[-0.03em] text-foreground';

  if (align === 'center' && reserveContent) {
    return (
      <div className="text-center">
        <span className="relative inline-grid max-w-full text-left">
          <span
            aria-hidden="true"
            className={`${textClass} invisible col-start-1 row-start-1 whitespace-pre-wrap`}
          >
            {reserveContent}
          </span>
          <span
            className={`${textClass} col-start-1 row-start-1 whitespace-pre-wrap`}
          >
            {content}
            <StreamingCaret className="bg-foreground" />
          </span>
        </span>
      </div>
    );
  }

  return (
    <p
      className={`${textClass} whitespace-pre-wrap ${
        align === 'center' ? 'text-center' : 'text-left'
      }`}
    >
      {content}
      <StreamingCaret className="bg-foreground" />
    </p>
  );
}

const StructuredQuestion = forwardRef<StructuredQuestionHandle, StructuredQuestionProps>(function StructuredQuestion({
  intro = null,
  questions,
  onSubmit,
  onAnswersChange,
  onStepStateChange,
  disabled = false,
  showInlineSubmit = true,
  animated = false,
  showCustomOption = true,
  showStreamingCaret = false,
  streamingQuestionReserveText = null,
}, ref) {
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [customTexts, setCustomTexts] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const lastStepStateKeyRef = useRef<string | null>(null);

  const handleOptionClick = (questionId: string, value: string, type: 'single' | 'multiple') => {
    if (disabled) return;

    setSelections((prev) => {
      const current = prev[questionId] || [];
      if (type === 'single') {
        return { ...prev, [questionId]: current.includes(value) ? [] : [value] };
      } else {
        if (current.includes(value)) {
          return { ...prev, [questionId]: current.filter((v) => v !== value) };
        }
        return { ...prev, [questionId]: [...current, value] };
      }
    });
  };

  const handleCustomTextChange = (
    questionId: string,
    value: string,
    otherValue?: string
  ) => {
    setCustomTexts((prev) => ({ ...prev, [questionId]: value }));

    if (!otherValue) return;

    setSelections((prev) => {
      const current = prev[questionId] || [];
      if (value.trim()) {
        return { ...prev, [questionId]: [otherValue] };
      }
      if (current.includes(otherValue)) {
        return { ...prev, [questionId]: [] };
      }
      return prev;
    });
  };

  const activateCustomOption = useCallback(
    (questionId: string, type: 'single' | 'multiple', otherValue: string) => {
      if (disabled) return;

      setSelections((prev) => {
        const current = prev[questionId] || [];
        if (current.includes(otherValue)) {
          return prev;
        }

        if (type === 'single') {
          return { ...prev, [questionId]: [otherValue] };
        }

        return { ...prev, [questionId]: [...current, otherValue] };
      });
    },
    [disabled]
  );

  const currentAnswers = useMemo(() => {
    const answers: Record<string, { selected: string[]; custom: string | null }> = {};
    for (const q of questions) {
      const customVal = (customTexts[q.id] || '').trim();
      answers[q.id] = {
        selected: selections[q.id] || [],
        custom: customVal || null,
      };
    }
    return answers;
  }, [customTexts, questions, selections]);

  const currentAnswersKey = useMemo(
    () => JSON.stringify(currentAnswers),
    [currentAnswers]
  );

  const currentQuestion = questions[currentQuestionIndex] ?? null;
  const currentQuestionCustomText = currentQuestion
    ? (customTexts[currentQuestion.id] || '')
    : '';
  const currentQuestionSelections = currentQuestion
    ? (selections[currentQuestion.id] || [])
    : [];
  const showIntroStreamingCaret = showStreamingCaret && !currentQuestion;
  const showQuestionStreamingCaret = showStreamingCaret && Boolean(currentQuestion);
  const currentQuestionOtherOption = currentQuestion?.options.find(
    (option) => option.value === OTHER_OPTION_VALUE
  );
  const currentQuestionOtherValue = currentQuestionOtherOption?.value ?? OTHER_OPTION_VALUE;
  const currentQuestionMainOptions = currentQuestion
    ? currentQuestion.options.filter((option) => option.value !== OTHER_OPTION_VALUE)
    : [];
  const currentQuestionCustomInputSelected =
    currentQuestionCustomText.trim().length > 0 ||
    currentQuestionSelections.includes(currentQuestionOtherValue);

  const isQuestionAnswered = (question: StructuredQuestionType | null) => {
    if (!question) return false;

    const hasSelection = (selections[question.id] || []).length > 0;
    const hasCustomText = (customTexts[question.id] || '').trim().length > 0;
    return hasSelection || hasCustomText;
  };

  const isLastQuestion = questions.length > 0 && currentQuestionIndex === questions.length - 1;
  const canProceed = isQuestionAnswered(currentQuestion);
  const allQuestionsAnswered =
    questions.length > 0 && questions.every((question) => isQuestionAnswered(question));
  const currentQuestionSignature = useMemo(
    () =>
      currentQuestion
        ? JSON.stringify({
            id: currentQuestion.id,
            question: currentQuestion.question,
            type: currentQuestion.type,
            options: currentQuestion.options,
          })
        : 'null',
    [currentQuestion]
  );
  const stepStateKey = useMemo(
    () =>
      JSON.stringify({
        currentQuestion: currentQuestionSignature,
        currentQuestionIndex,
        questionCount: questions.length,
        canProceed,
        isLastQuestion,
      }),
    [
      canProceed,
      currentQuestionIndex,
      currentQuestionSignature,
      isLastQuestion,
      questions.length,
    ]
  );

  useEffect(() => {
    if (!onAnswersChange) return;
    onAnswersChange(
      JSON.parse(currentAnswersKey) as Record<
        string,
        { selected: string[]; custom: string | null }
      >
    );
  }, [currentAnswersKey, onAnswersChange]);

  useEffect(() => {
    if (!onStepStateChange) return;
    if (lastStepStateKeyRef.current === stepStateKey) return;

    lastStepStateKeyRef.current = stepStateKey;

    onStepStateChange({
      currentQuestion,
      currentQuestionIndex,
      questionCount: questions.length,
      canProceed,
      isLastQuestion,
    });
  }, [
    canProceed,
    currentQuestion,
    currentQuestionIndex,
    isLastQuestion,
    onStepStateChange,
    questions.length,
    stepStateKey,
  ]);

  const handleProceed = useCallback(() => {
    if (disabled || !canProceed) return;

    if (!isLastQuestion) {
      setCurrentQuestionIndex((prev) => Math.min(prev + 1, questions.length - 1));
      return;
    }

    if (!allQuestionsAnswered) return;

    onSubmit(currentAnswers);
  }, [allQuestionsAnswered, canProceed, currentAnswers, disabled, isLastQuestion, onSubmit, questions.length]);

  useImperativeHandle(
    ref,
    () => ({
      proceed: handleProceed,
    }),
    [handleProceed]
  );

  return (
    <div className="space-y-8">
      {intro && (
        <div
          className={`mx-auto max-w-[54rem] text-left ${
            animated ? 'stream-reveal-static' : ''
          }`}
        >
          {showIntroStreamingCaret ? (
            <StreamingTextBlock content={intro} variant="display" />
          ) : (
            <MarkdownRenderer content={intro} variant="display" />
          )}
        </div>
      )}

      {currentQuestion && (
        <div
          key={currentQuestion.id}
          className={`space-y-5 ${animated ? 'stream-reveal-static' : ''}`}
        >
          <>
            <div className="mx-auto max-w-[54rem] text-center">
              {showQuestionStreamingCaret ? (
                <StreamingTextBlock
                  content={currentQuestion.question}
                  variant="question"
                  align="center"
                  reserveContent={streamingQuestionReserveText}
                />
              ) : (
                <MarkdownRenderer content={currentQuestion.question} variant="question" />
              )}
            </div>

            <div className="mx-auto flex w-full max-w-[54rem] flex-wrap justify-center gap-4">
              {currentQuestionMainOptions.map((opt, optionIndex) => {
                const isSelected = currentQuestionSelections.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      handleOptionClick(currentQuestion.id, opt.value, currentQuestion.type)
                    }
                    style={animated ? { animationDelay: `${optionIndex * 90}ms` } : undefined}
                    className={`inline-flex min-h-[3.875rem] max-w-full flex-none items-center justify-center rounded-[0.875rem] border-[3px] px-6 py-3 text-center font-mono text-[clamp(0.95rem,1.6vw,1.125rem)] font-semibold leading-[1.65] tracking-[-0.02em] whitespace-normal break-words transition-colors ${
                      animated ? 'stream-reveal-scale' : ''
                    } ${
                      disabled ? 'cursor-default opacity-50' : 'cursor-pointer'
                    } ${
                      isSelected
                        ? 'border-primary bg-primary text-white'
                        : 'border-black bg-white text-black hover:border-primary hover:text-primary'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              {showCustomOption && (
                <label
                  style={
                    animated ? { animationDelay: `${currentQuestionMainOptions.length * 90}ms` } : undefined
                  }
                  onClick={() =>
                    activateCustomOption(
                      currentQuestion.id,
                      currentQuestion.type,
                      currentQuestionOtherValue
                    )
                  }
                  className={`group inline-flex min-h-[3.875rem] max-w-full flex-none items-center rounded-[0.875rem] border-[3px] px-4 py-3 font-mono text-[clamp(0.95rem,1.6vw,1.125rem)] font-semibold tracking-[-0.02em] transition-colors ${
                    animated ? 'stream-reveal-scale' : ''
                  } ${
                    disabled ? 'cursor-default opacity-50' : 'cursor-text'
                  } ${
                    currentQuestionCustomInputSelected
                      ? 'border-primary bg-primary text-white'
                      : 'border-black bg-white text-black hover:border-primary hover:text-primary'
                  }`}
                >
                  <span className="shrink-0">other</span>
                  <span className="relative ml-4 flex min-w-[8ch] flex-none items-center self-stretch">
                    {!currentQuestionCustomText.trim() && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-[68%] border-t-[4px] border-dashed ${
                          currentQuestionCustomInputSelected
                            ? 'border-white/75'
                            : 'border-black group-hover:border-primary'
                        }`}
                      />
                    )}
                    <input
                      type="text"
                      disabled={disabled}
                      value={currentQuestionCustomText}
                      onFocus={() => {
                        activateCustomOption(
                          currentQuestion.id,
                          currentQuestion.type,
                          currentQuestionOtherValue
                        );
                      }}
                      onChange={(e) =>
                        handleCustomTextChange(
                          currentQuestion.id,
                          e.target.value,
                          currentQuestionOtherValue
                        )
                      }
                      size={Math.max(8, currentQuestionCustomText.length + 1)}
                      className="w-auto min-w-[8ch] max-w-[18rem] overflow-hidden bg-transparent font-mono text-[clamp(0.95rem,1.6vw,1.125rem)] font-semibold tracking-[-0.02em] outline-none"
                    />
                  </span>
                </label>
              )}
            </div>
          </>
        </div>
      )}

      {showInlineSubmit && !disabled && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleProceed}
            disabled={!canProceed}
            className={`inline-flex items-center gap-4 rounded-[0.875rem] px-2 py-1 transition-colors duration-150 ${
              canProceed
                ? 'cursor-pointer text-black hover:text-primary'
                : 'cursor-not-allowed text-black/30'
            }`}
          >
            <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
              NEXT
            </span>
            <NextIndicator />
          </button>
        </div>
      )}
    </div>
  );
});

export default StructuredQuestion;
