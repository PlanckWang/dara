'use client';

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message }: LoadingStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6">
      {/* Spinner */}
      <div className="relative mb-8">
        <div className="h-12 w-12 rounded-full border-[3px] border-gray-200" />
        <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-[3px] border-transparent border-t-primary" />
      </div>

      {/* Main message */}
      <p className="text-center text-[15px] font-semibold text-foreground">
        {message ?? 'Generating your evaluation report...'}
      </p>

      {/* Animated progress bar (cosmetic) */}
      <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-gray-100">
        <div className="loading-bar h-full rounded-full bg-primary" />
      </div>

      {/* Subtitle */}
      <p className="mt-4 text-[13px] text-text-secondary">
        Analyzing your interview responses
      </p>

      <style jsx>{`
        .loading-bar {
          width: 40%;
          animation: loading-slide 1.8s ease-in-out infinite;
        }
        @keyframes loading-slide {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(200%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
      `}</style>
    </div>
  );
}
