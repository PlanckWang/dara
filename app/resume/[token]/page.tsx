'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

type PageState = 'loading' | 'not_found' | 'expired' | 'error';

export default function ResumePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [state, setState] = useState<PageState>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    async function resumeSession() {
      try {
        const res = await fetch(`/api/sessions/resume/${token}`);

        if (res.ok) {
          const data = await res.json();
          router.replace(`/session/${data.session_id}`);
          return;
        }

        if (res.status === 404) {
          setState('not_found');
          return;
        }

        if (res.status === 410) {
          setState('expired');
          return;
        }

        // Other errors
        const errorText = await res.text().catch(() => '');
        setErrorMessage(
          errorText || `Something went wrong (${res.status})`
        );
        setState('error');
      } catch {
        setErrorMessage('Unable to connect. Please check your network and try again.');
        setState('error');
      }
    }

    resumeSession();
  }, [token, router]);

  // Loading / redirecting state
  if (state === 'loading') {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6">
        {/* Spinner */}
        <div className="relative mb-6">
          <div className="h-10 w-10 rounded-full border-[3px] border-gray-200" />
          <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-[3px] border-transparent border-t-primary" />
        </div>
        <p className="text-[15px] font-semibold text-foreground">
          Resuming your session...
        </p>
      </main>
    );
  }

  // Not found
  if (state === 'not_found') {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mx-auto max-w-md">
          <div className="mb-5 flex justify-center">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-text-secondary"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M15 9L9 15M9 9L15 15"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <h1 className="text-[22px] font-semibold text-foreground">
            Session Not Found
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">
            This resume link is invalid or the session no longer exists.
            Please start a new assessment.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex items-center rounded-lg bg-primary px-8 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Start New Assessment
          </Link>
        </div>
      </main>
    );
  }

  // Expired
  if (state === 'expired') {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mx-auto max-w-md">
          <div className="mb-5 flex justify-center">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-text-secondary"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M12 7V12L15 15"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="text-[22px] font-semibold text-foreground">
            Session Expired
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">
            This session has expired. Resume links are valid for 6 hours
            after saving. Please start a new assessment.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex items-center rounded-lg bg-primary px-8 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Start New Assessment
          </Link>
        </div>
      </main>
    );
  }

  // Generic error
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex justify-center">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-text-secondary"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M12 8V13"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="12" cy="16" r="1" fill="currentColor" />
          </svg>
        </div>
        <h1 className="text-[22px] font-semibold text-foreground">
          Something Went Wrong
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">
          {errorMessage}
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center rounded-lg bg-primary px-8 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          Start New Assessment
        </Link>
      </div>
    </main>
  );
}
