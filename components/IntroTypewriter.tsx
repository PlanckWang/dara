'use client';

import { useCallback, useEffect, useState } from 'react';
import StreamingCaret from '@/components/StreamingCaret';
import { getTypeDelay } from '@/lib/streamingText';

const INTRO_TITLE = 'WHAT IS DARA?';
const INTRO_BODY =
  "Behind every dataset are dozens of decisions. Who collected it. How. What. Why. What it could be used for, and what it shouldn't. DARA is here to help you work through them together, and in your own words. Guided by the Datasheets for Datasets framework by Timnit Gebru and colleagues, DARA walks you through the questions that matter, in plain language, in a form that works for you. No jargon. No judgment. Just the kind of honest reflection that makes AI systems better for everyone.";

function useTypewriter({
  text,
  start,
  baseDelayMs,
  initialDelayMs = 0,
  onDone,
}: {
  text: string;
  start: boolean;
  baseDelayMs: number;
  initialDelayMs?: number;
  onDone?: () => void;
}) {
  const [visibleText, setVisibleText] = useState('');

  useEffect(() => {
    if (!start) {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const reducedMotionTimeout = setTimeout(() => {
        setVisibleText(text);
        onDone?.();
      }, 0);

      return () => {
        clearTimeout(reducedMotionTimeout);
      };
    }

    let active = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let index = 0;

    const revealNextCharacter = () => {
      if (!active) {
        return;
      }

      index += 1;
      setVisibleText(text.slice(0, index));

      if (index >= text.length) {
        onDone?.();
        return;
      }

      timeoutId = setTimeout(
        revealNextCharacter,
        getTypeDelay(text[index], baseDelayMs)
      );
    };

    timeoutId = setTimeout(revealNextCharacter, initialDelayMs);

    return () => {
      active = false;

      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [baseDelayMs, initialDelayMs, onDone, start, text]);

  return visibleText;
}

export default function IntroTypewriter() {
  const [titleComplete, setTitleComplete] = useState(false);

  const handleTitleDone = useCallback(() => {
    setTitleComplete(true);
  }, []);

  const visibleTitle = useTypewriter({
    text: INTRO_TITLE,
    start: true,
    baseDelayMs: 42,
    initialDelayMs: 140,
    onDone: handleTitleDone,
  });

  const visibleBody = useTypewriter({
    text: INTRO_BODY,
    start: titleComplete,
    baseDelayMs: 9,
    initialDelayMs: 120,
  });
  const showTitleCaret = visibleTitle.length < INTRO_TITLE.length;
  const showBodyCaret = titleComplete;

  return (
    <div className="mx-auto flex w-full max-w-[58.1875rem] flex-1 flex-col items-start pt-[clamp(2rem,8vh,7rem)] text-left">
      <div className="min-h-[6.1rem] w-full sm:min-h-[4.4rem] lg:min-h-[6.25rem]">
        <h1 className="font-display text-[clamp(3rem,8vw,6.25rem)] leading-[0.98] tracking-[0.01em] text-primary">
          {visibleTitle}
          {showTitleCaret && <StreamingCaret className="bg-primary" />}
        </h1>
      </div>

      <div className="mt-8 w-full">
        <p className="font-mono text-[clamp(1rem,2.2vw,1.25rem)] font-semibold leading-[1.8] tracking-[-0.015em] text-foreground">
          {visibleBody}
          {showBodyCaret && <StreamingCaret className="bg-foreground" />}
        </p>
      </div>
    </div>
  );
}
