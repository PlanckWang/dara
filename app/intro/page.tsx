'use client';

import DashedFrame from '@/components/DashedFrame';
import NextIndicator from '@/components/NextIndicator';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const IntroTypewriter = dynamic(() => import('@/components/IntroTypewriter'), {
  ssr: false,
  loading: () => (
    <div className="mx-auto flex w-full max-w-[58.1875rem] flex-1 flex-col items-start pt-[clamp(2rem,8vh,7rem)] text-left">
      <div className="min-h-[6.1rem] w-full sm:min-h-[4.4rem] lg:min-h-[6.25rem]" />
      <div className="mt-8 w-full" />
    </div>
  ),
});

export default function IntroPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleStart() {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const res = await fetch('/api/sessions', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to create session');
      const data = await res.json();
      router.push(`/session/${data.id}`);
    } catch {
      setIsLoading(false);
      alert('Something went wrong. Please try again.');
    }
  }

  return (
    <main className="min-h-screen bg-primary p-3 sm:p-5 lg:p-12">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[84rem] rounded-[3.9375rem] border-[5px] border-primary bg-white p-4 sm:min-h-[calc(100vh-2.5rem)] sm:p-6 lg:min-h-[58.25rem]">
        <DashedFrame
          className="flex-1"
          contentClassName="flex h-full flex-col px-6 py-12 sm:px-10 sm:py-16 lg:px-16 lg:py-20"
        >
          <IntroTypewriter />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleStart}
              disabled={isLoading}
              className={`inline-flex items-center gap-4 rounded-[0.875rem] px-2 py-1 transition-colors duration-150 ${
                isLoading
                  ? 'cursor-wait text-black/30'
                  : 'cursor-pointer text-black hover:text-primary'
              }`}
            >
              <span className="font-display text-[clamp(2rem,4vw,3.75rem)] leading-none tracking-[0.01em]">
                NEXT
              </span>
              <NextIndicator />
            </button>
          </div>
        </DashedFrame>
      </div>
    </main>
  );
}
