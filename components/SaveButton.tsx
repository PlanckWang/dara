'use client';

import { useState } from 'react';
import type { SaveResult } from '@/lib/types';

interface SaveButtonProps {
  sessionId: string;
  savesRemaining: number;
  onSave: (result: SaveResult) => void;
}

export default function SaveButton({ sessionId, savesRemaining, onSave }: SaveButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saveResult, setSaveResult] = useState<SaveResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (savesRemaining <= 0 || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/sessions/${sessionId}/save`, {
        method: 'POST',
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to save session');
      }

      const result: SaveResult = await res.json();
      setSaveResult(result);
      setShowModal(true);
      onSave(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!saveResult) return;
    const fullUrl = `${window.location.origin}${saveResult.url}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text
    }
  };

  const isDisabled = savesRemaining <= 0;

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={handleSave}
          disabled={isDisabled || isLoading}
          title={isDisabled ? 'No saves remaining' : `Save session (${savesRemaining} remaining)`}
          className={`
            inline-flex items-center gap-3 rounded-[0.875rem] px-2 py-1 transition-opacity
            ${isDisabled ? 'cursor-not-allowed text-black/30' : 'cursor-pointer text-black hover:text-primary'}
            ${isLoading ? 'cursor-wait opacity-70' : ''}
          `}
        >
          <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
            SAVE
          </span>
          <svg
            width="38"
            height="38"
            viewBox="0 0 38 38"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
          >
            <path
              d="M19 0L22.6355 10.2231L32.435 5.56497L27.7769 15.3645L38 19L27.7769 22.6355L32.435 32.435L22.6355 27.7769L19 38L15.3645 27.7769L5.56497 32.435L10.2231 22.6355L0 19L10.2231 15.3645L5.56497 5.56497L15.3645 10.2231L19 0Z"
              fill="currentColor"
            />
          </svg>
        </button>

        {error && (
          <div className="absolute bottom-full left-0 mb-3 rounded-[1rem] border border-red-200 bg-red-50 px-4 py-3 text-[0.8125rem] text-red-700 shadow-sm">
            {error}
          </div>
        )}
      </div>

      {showModal && saveResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="mx-4 w-full max-w-md rounded-[2rem] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[2rem] leading-none tracking-[0.01em] text-primary">
                SAVED
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-text-secondary hover:text-foreground transition-colors cursor-pointer"
                aria-label="Close"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M6 6L14 14M14 6L6 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <p className="mt-4 text-[14px] text-text-secondary">
              Use the link below to resume your session. This link expires in 6 hours.
            </p>

            <div className="mt-4 flex items-center gap-2">
              <div className="flex-1 truncate rounded-[1rem] border border-border bg-chat-bg px-3 py-2 font-mono text-[13px] text-foreground">
                {typeof window !== 'undefined' ? `${window.location.origin}${saveResult.url}` : saveResult.url}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="flex-shrink-0 rounded-[1rem] border border-border px-3 py-2 text-[13px] font-semibold transition-colors hover:bg-primary-light"
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            <div className="mt-4 space-y-1 text-[13px] text-text-secondary">
              <p>Saves remaining: <span className="font-semibold text-foreground">{saveResult.saves_remaining}</span></p>
              <p>Expires: <span className="font-semibold text-foreground">{new Date(saveResult.expires_at).toLocaleString()}</span></p>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-5 w-full rounded-[1rem] bg-primary py-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
