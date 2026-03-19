'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import DashedFrame from '@/components/DashedFrame';
import MarkdownRenderer from '@/components/MarkdownRenderer';

type StatusTone = 'loading' | 'live' | 'ready' | 'error';
type ReportDownloadFormat = 'pdf' | 'docx';

function countWords(content: string) {
  const plainText = content.replace(/[`#>*_[\]()\-]/g, ' ');
  return plainText.split(/\s+/).filter(Boolean).length;
}

function countSections(content: string) {
  return content.match(/^#{1,6}\s+/gm)?.length ?? 0;
}

function getReadingMinutes(wordCount: number) {
  return Math.max(1, Math.ceil(wordCount / 220));
}

function formatSessionLabel(sessionId: string) {
  return sessionId.slice(0, 8).toUpperCase();
}

async function downloadReport(sessionId: string, format: ReportDownloadFormat) {
  const response = await fetch(`/api/sessions/${sessionId}/report/download?format=${format}`);

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Download failed (${response.status})`
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `dara-evaluation-report-${sessionId}.${format}`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function getStatusMeta({
  hasContent,
  isLoading,
  isStreaming,
  error,
}: {
  hasContent: boolean;
  isLoading: boolean;
  isStreaming: boolean;
  error: string | null;
}): { tone: StatusTone; label: string; detail: string; pulseLabel: string } {
  if (error) {
    return {
      tone: 'error',
      label: 'Issue detected',
      detail:
        'The report could not be generated. You can reopen the interview session or start a fresh assessment.',
      pulseLabel: 'Attention required',
    };
  }

  if (isLoading && !hasContent) {
    return {
      tone: 'loading',
      label: 'Preparing',
      detail:
        'Checking for an existing evaluation and preparing the report stream for this session.',
      pulseLabel: 'Stand by',
    };
  }

  if (isStreaming) {
    return {
      tone: 'live',
      label: 'Streaming now',
      detail: hasContent
        ? 'The evaluator is still writing. You can read the finished sections while the rest streams in.'
        : 'The evaluator is generating your report now. The first section will appear here shortly.',
      pulseLabel: 'Live generation',
    };
  }

  if (hasContent) {
    return {
      tone: 'ready',
      label: 'Ready to read',
      detail:
        'Your evaluation report is complete. Read it here, download it as PDF or Word, or jump back to the interview. This AI-generated report may contain mistakes and should be used as a reference only, but we hope it is helpful.',
      pulseLabel: 'Generation complete',
    };
  }

  return {
    tone: 'loading',
    label: 'Waiting',
    detail: 'The report workspace is ready and waiting for content.',
    pulseLabel: 'Pending',
  };
}

function StatusCard({
  status,
  className = '',
}: {
  status: ReturnType<typeof getStatusMeta>;
  className?: string;
}) {
  const pulseClass =
    status.tone === 'error'
      ? 'bg-red-500'
      : status.tone === 'ready'
        ? 'bg-emerald-500'
        : status.tone === 'live'
          ? 'bg-primary animate-pulse'
          : 'bg-black/40';

  return (
    <section className={`rounded-[2rem] border-[3px] border-black bg-chat-bg p-5 ${className}`.trim()}>
      <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
        Status
      </p>
      <p className="mt-4 font-mono text-[1rem] font-semibold leading-7 tracking-[-0.02em] text-foreground">
        {status.detail}
      </p>
      <div className="mt-5 inline-flex items-center gap-3 rounded-full bg-white px-3 py-2 text-[0.8rem] font-semibold text-foreground shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
        <span className={`h-2.5 w-2.5 rounded-full ${pulseClass}`} />
        <span>{status.pulseLabel}</span>
      </div>
    </section>
  );
}

function InfoCard({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[2rem] border-[3px] border-black bg-chat-bg p-5 ${className}`.trim()}>
      <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
        {title}
      </p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M7 17L17 7M17 7H9M17 7V15"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M12 4V14M12 14L16 10M12 14L8 10M5 18H19"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ActionLink({
  href,
  children,
  primary = false,
  compact = false,
  centered = false,
  disabled = false,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
  compact?: boolean;
  centered?: boolean;
  disabled?: boolean;
}) {
  const className = primary
    ? 'border-primary bg-primary text-white hover:-translate-y-0.5 hover:bg-primary-hover'
    : 'border-black bg-white text-foreground hover:-translate-y-0.5 hover:text-primary';
  const sizeClass = compact
    ? 'rounded-[1rem] px-4 py-3.5'
    : 'rounded-[1.25rem] px-5 py-4';
  const textClass = compact
    ? 'text-[1.12rem]'
    : 'text-[1.45rem]';
  const layoutClass = centered
    ? 'relative justify-center'
    : 'justify-between';
  const iconClass = centered
    ? 'pointer-events-none absolute right-4 top-1/2 -translate-y-1/2'
    : undefined;
  const disabledClassName = primary
    ? 'border-primary bg-primary text-white'
    : 'border-black bg-white text-foreground';
  const sharedClassName = `inline-flex w-full items-center gap-3 border-[3px] transition-all duration-150 ${layoutClass} ${sizeClass} ${
    disabled
      ? `${disabledClassName} cursor-not-allowed opacity-40`
      : className
  }`;

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className={sharedClassName}
      >
        <span className={`font-display leading-none tracking-[0.01em] ${centered ? 'text-center' : ''} ${textClass}`}>
          {children}
        </span>
        <span className={iconClass}>
          <ArrowIcon />
        </span>
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={sharedClassName}
    >
      <span className={`font-display leading-none tracking-[0.01em] ${centered ? 'text-center' : ''} ${textClass}`}>
        {children}
      </span>
      <span className={iconClass}>
        <ArrowIcon />
      </span>
    </Link>
  );
}

function ActionButton({
  onClick,
  children,
  disabled = false,
  compact = false,
  centered = false,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  compact?: boolean;
  centered?: boolean;
}) {
  const sizeClass = compact
    ? 'rounded-[1rem] px-4 py-3.5'
    : 'rounded-[1.25rem] px-5 py-4';
  const textClass = compact
    ? 'text-[1.12rem]'
    : 'text-[1.45rem]';
  const layoutClass = centered
    ? 'relative justify-center'
    : 'justify-between';
  const iconClass = centered
    ? 'pointer-events-none absolute right-4 top-1/2 -translate-y-1/2'
    : undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex w-full items-center gap-3 border-[3px] border-black bg-white text-foreground transition-all duration-150 ${layoutClass} ${sizeClass} ${
        disabled
          ? 'cursor-not-allowed opacity-40'
          : 'cursor-pointer hover:-translate-y-0.5 hover:text-primary'
      }`}
    >
      <span className={`font-display leading-none tracking-[0.01em] ${centered ? 'text-center' : ''} ${textClass}`}>
        {children}
      </span>
      <span className={iconClass}>
        <DownloadIcon />
      </span>
    </button>
  );
}

function ReportShell({
  sessionId,
  status,
  headerAside,
  children,
}: {
  sessionId: string;
  status: ReturnType<typeof getStatusMeta>;
  headerAside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-primary p-3 sm:p-5 lg:p-12">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[84rem] rounded-[3.9375rem] border-[5px] border-primary bg-white p-4 sm:min-h-[calc(100vh-2.5rem)] sm:p-6 lg:min-h-[58.25rem]">
        <DashedFrame className="flex-1" contentClassName="flex h-full flex-col">
          <header className="px-6 pt-8 sm:px-10 lg:px-16 lg:pt-10">
            <div className="border-b border-black/10 pb-5 sm:pb-6">
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)] xl:items-start xl:gap-8">
                <div className="max-w-3xl">
                  <div className="flex min-h-[8.75rem] items-start sm:min-h-[9.5rem]">
                    <Link
                      href="/"
                      className="font-display text-[clamp(5.5rem,10vw,8.5rem)] leading-none tracking-[0.01em] text-primary transition-colors hover:text-primary-hover"
                    >
                      DARA
                    </Link>
                  </div>

                  <div className="max-w-[34rem]">
                    <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-text-secondary">
                      Session {formatSessionLabel(sessionId)}
                    </p>

                    <h1 className="font-display text-[clamp(3.25rem,9vw,6.2rem)] leading-[0.86] tracking-[0.01em] text-primary">
                      READING REPORT
                    </h1>

                    <p className="mt-4 font-mono text-[0.96rem] font-medium leading-7 tracking-[-0.02em] text-foreground/80">
                      {status.detail}
                    </p>
                  </div>
                </div>

                <div className="w-full xl:self-stretch xl:justify-self-end xl:flex xl:flex-col xl:justify-center">
                  {headerAside ?? <StatusCard status={status} className="stream-reveal-scale" />}
                </div>
              </div>
            </div>
          </header>

          {children}
        </DashedFrame>
      </div>
    </div>
  );
}

function ReportLoadingView() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <section className="stream-reveal-up w-full max-w-[52rem] rounded-[2.25rem] border-[3px] border-black bg-white px-6 py-10 text-center sm:px-10 sm:py-14">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-black bg-chat-bg">
          <div className="flex gap-1.5">
            {Array.from({ length: 3 }, (_, index) => (
              <span
                key={index}
                className="motion-dot h-3 w-3 rounded-full bg-primary"
                style={{ animationDelay: `${index * 140}ms` }}
              />
            ))}
          </div>
        </div>

        <h2 className="mt-8 font-display text-[clamp(2.5rem,5vw,4rem)] leading-[0.9] tracking-[0.01em] text-primary">
          PREPARING REPORT
        </h2>
        <p className="mx-auto mt-4 max-w-[36rem] font-mono text-[0.98rem] font-medium leading-7 tracking-[-0.02em] text-foreground/80">
          Checking whether this session already has a saved evaluation report and opening the reading workspace.
        </p>
      </section>
    </main>
  );
}

function ReportErrorView({ error, sessionId }: { error: string; sessionId: string }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <section className="stream-reveal-up w-full max-w-[52rem] rounded-[2.25rem] border-[3px] border-black bg-white px-6 py-10 sm:px-10 sm:py-14">
        <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
          Report generation failed
        </p>
        <h2 className="mt-4 font-display text-[clamp(2.5rem,5vw,4rem)] leading-[0.9] tracking-[0.01em] text-primary">
          REPORT ISSUE
        </h2>
        <p className="mt-5 max-w-[36rem] font-mono text-[0.98rem] font-medium leading-7 tracking-[-0.02em] text-foreground/80">
          {error}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="w-full sm:max-w-[16rem]">
            <ActionLink href="/" primary>
              START NEW
            </ActionLink>
          </div>
          <div className="w-full sm:max-w-[16rem]">
            <ActionLink href={`/session/${sessionId}`}>
              REVIEW SESSION
            </ActionLink>
          </div>
        </div>
      </section>
    </main>
  );
}

function ReportStreamingEmptyState() {
  return (
    <div className="rounded-[2rem] border border-primary/15 bg-primary/5 px-6 py-8">
      <div className="inline-flex items-center gap-3 text-primary">
        <span className="flex gap-1">
          {Array.from({ length: 3 }, (_, index) => (
            <span
              key={index}
              className="motion-dot h-2.5 w-2.5 rounded-full bg-primary/80"
              style={{ animationDelay: `${index * 120}ms` }}
            />
          ))}
        </span>
        <span className="font-mono text-[0.86rem] font-bold uppercase tracking-[0.18em]">
          Initializing stream
        </span>
      </div>
      <p className="mt-4 max-w-[38rem] font-mono text-[0.98rem] font-medium leading-7 tracking-[-0.02em] text-foreground/80">
        The report is being assembled from your interview responses. The first completed sections will appear here
        automatically.
      </p>
    </div>
  );
}

export default function ReportPage() {
  const params = useParams();
  const id = params.id as string;

  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<ReportDownloadFormat>('pdf');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasStarted = useRef(false);

  async function handleDownload() {
    try {
      setIsDownloading(true);
      setDownloadError(null);
      await downloadReport(id, downloadFormat);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Failed to download the report.'
      );
    } finally {
      setIsDownloading(false);
    }
  }

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    async function loadReport() {
      try {
        // 1. Check if a report already exists
        const existingRes = await fetch(`/api/sessions/${id}/report`);
        if (existingRes.ok) {
          const data = await existingRes.json();
          setContent(data.content);
          setIsLoading(false);
          return;
        }

        // 2. No existing report — trigger evaluation
        setIsStreaming(true);
        setIsLoading(false);

        const response = await fetch(`/api/sessions/${id}/evaluate`, {
          method: 'POST',
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          throw new Error(
            errorText || `Evaluation failed (${response.status})`
          );
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            setContent((prev) => prev + chunk);
          }
        }

        setIsStreaming(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Something went wrong.'
        );
        setIsLoading(false);
        setIsStreaming(false);
      }
    }

    loadReport();
  }, [id]);

  const hasContent = content.trim().length > 0;
  const status = getStatusMeta({
    hasContent,
    isLoading,
    isStreaming,
    error,
  });
  const wordCount = countWords(content);
  const sectionCount = countSections(content);
  const readingMinutes = getReadingMinutes(wordCount);
  const canReviewQa = hasContent && !isLoading && !isStreaming && !error;
  const headerAside = (
    <div className="space-y-4">
      <InfoCard title="Overview" className="stream-reveal-up">
        <dl className="grid grid-cols-3 gap-2">
          <div className="rounded-[1.25rem] border-[2px] border-black bg-white px-3 py-3 text-center">
            <dt className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-text-secondary">
              Words
            </dt>
            <dd className="mt-3 font-display text-[1.55rem] leading-none tracking-[0.01em] text-primary">
              {wordCount.toLocaleString()}
            </dd>
          </div>

          <div className="rounded-[1.25rem] border-[2px] border-black bg-white px-3 py-3 text-center">
            <dt className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-text-secondary">
              Sections
            </dt>
            <dd className="mt-3 font-display text-[1.55rem] leading-none tracking-[0.01em] text-primary">
              {sectionCount}
            </dd>
          </div>

          <div className="rounded-[1.25rem] border-[2px] border-black bg-white px-3 py-3 text-center">
            <dt className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-text-secondary">
              Read Time
            </dt>
            <dd className="mt-3 font-display text-[1.55rem] leading-none tracking-[0.01em] text-primary">
              {readingMinutes}M
            </dd>
          </div>
        </dl>
      </InfoCard>

      <InfoCard title="Actions" className="stream-reveal-scale">
        <div className="flex flex-col gap-3">
          <div className="rounded-[1.25rem] border-[3px] border-black bg-white p-2">
            <p className="px-2 pb-2 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-text-secondary">
              Export format
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDownloadFormat('pdf')}
                className={`rounded-[0.95rem] border-[3px] px-3 py-2.5 font-display text-[0.95rem] leading-none tracking-[0.01em] transition-all duration-150 ${
                  downloadFormat === 'pdf'
                    ? 'border-primary bg-primary text-white'
                    : 'border-black bg-chat-bg text-foreground hover:text-primary'
                }`}
              >
                PDF
              </button>
              <button
                type="button"
                onClick={() => setDownloadFormat('docx')}
                className={`rounded-[0.95rem] border-[3px] px-3 py-2.5 font-display text-[0.95rem] leading-none tracking-[0.01em] transition-all duration-150 ${
                  downloadFormat === 'docx'
                    ? 'border-primary bg-primary text-white'
                    : 'border-black bg-chat-bg text-foreground hover:text-primary'
                }`}
              >
                WORD
              </button>
            </div>
          </div>

          <ActionButton
            onClick={handleDownload}
            disabled={!hasContent || isDownloading}
            compact
            centered
          >
            {isDownloading
              ? `DOWNLOADING ${downloadFormat === 'pdf' ? 'PDF' : 'WORD'}`
              : `DOWNLOAD ${downloadFormat === 'pdf' ? 'PDF' : 'WORD'}`}
          </ActionButton>

          {downloadError && (
            <p className="rounded-[1.25rem] border border-red-200 bg-red-50 px-4 py-3 font-mono text-[0.8rem] font-semibold leading-6 tracking-[-0.02em] text-red-700">
              {downloadError}
            </p>
          )}

          {!canReviewQa && (
            <p className="rounded-[1.25rem] border border-black/10 bg-chat-bg px-4 py-3 font-mono text-[0.8rem] font-semibold leading-6 tracking-[-0.02em] text-text-secondary">
              REVIEW Q&amp;A becomes available after the report finishes generating.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <ActionLink href={`/session/${id}`} compact centered disabled={!canReviewQa}>
              REVIEW Q&A
            </ActionLink>
            <ActionLink href="/" primary compact centered>
              START NEW
            </ActionLink>
          </div>
        </div>
      </InfoCard>
    </div>
  );

  if (error) {
    return (
      <ReportShell sessionId={id} status={status}>
        <ReportErrorView error={error} sessionId={id} />
      </ReportShell>
    );
  }

  if (isLoading && !content) {
    return (
      <ReportShell sessionId={id} status={status}>
        <ReportLoadingView />
      </ReportShell>
    );
  }

  return (
    <ReportShell
      sessionId={id}
      status={status}
      headerAside={headerAside}
    >
      <main className="flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <section className="stream-reveal-up rounded-[2.25rem] border-[3px] border-black bg-chat-bg px-6 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-[96ch]">
            <div className="flex flex-col gap-5 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-text-secondary">
                  Assessment output
                </p>
                <h2 className="mt-3 font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.9] tracking-[0.01em] text-primary">
                  REPORT
                </h2>
              </div>

              {isStreaming && (
                <p className="max-w-[20rem] font-mono text-[0.82rem] font-medium leading-6 tracking-[-0.02em] text-text-secondary">
                  Read while the evaluation continues streaming. New sections will appear automatically.
                </p>
              )}
            </div>

            <div className="pt-8">
              {hasContent ? (
                <MarkdownRenderer content={content} variant="report" />
              ) : (
                <ReportStreamingEmptyState />
              )}
            </div>

            {isStreaming && (
              <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-primary/15 bg-primary/5 px-4 py-2 text-primary">
                <span className="flex gap-1">
                  {Array.from({ length: 3 }, (_, index) => (
                    <span
                      key={index}
                      className="motion-dot h-2.5 w-2.5 rounded-full bg-primary/80"
                      style={{ animationDelay: `${index * 120}ms` }}
                    />
                  ))}
                </span>
                <span className="font-mono text-[0.8rem] font-bold uppercase tracking-[0.18em]">
                  Updating live
                </span>
              </div>
            )}
          </div>
        </section>
      </main>
    </ReportShell>
  );
}
