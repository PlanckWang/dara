'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
  variant?:
    | 'default'
    | 'chat'
    | 'display'
    | 'supporting'
    | 'question'
    | 'answer'
    | 'report';
  className?: string;
}

function joinClasses(...classes: Array<string | undefined>) {
  return classes.filter(Boolean).join(' ');
}

function getComponents(variant: NonNullable<MarkdownRendererProps['variant']>): Components {
  const isDefault = variant === 'default';
  const isChat = variant === 'chat';
  const isDisplay = variant === 'display';
  const isSupporting = variant === 'supporting';
  const isQuestion = variant === 'question';
  const isAnswer = variant === 'answer';
  const isReport = variant === 'report';

  const bodyClass = isReport
    ? 'font-mono text-[clamp(0.98rem,1.35vw,1.05rem)] font-medium leading-[1.9] tracking-[-0.02em] text-foreground'
    : isDisplay
    ? 'font-mono text-[clamp(0.9375rem,1.35vw,1rem)] font-semibold leading-[1.65] tracking-[-0.02em] text-foreground'
    : isQuestion
      ? 'font-mono text-[clamp(1.25rem,2.2vw,1.625rem)] font-bold leading-[1.5] tracking-[-0.03em] text-foreground'
      : isAnswer
        ? 'font-mono text-[clamp(0.95rem,1.6vw,1.125rem)] font-semibold leading-[1.65] tracking-[-0.02em] text-foreground'
    : isSupporting
      ? 'font-mono text-[clamp(1rem,2vw,1.25rem)] font-semibold leading-[1.8] tracking-[-0.015em] text-foreground'
      : isChat
        ? 'text-[15px] font-semibold leading-relaxed text-foreground'
        : 'text-[15px] leading-relaxed text-foreground';

  const headingClass = isReport
    ? 'font-mono font-semibold leading-[1.28] tracking-[-0.03em] text-foreground'
    : isDisplay
    ? 'font-mono text-[clamp(1.75rem,2.2vw,2rem)] font-semibold leading-[1.25] tracking-[-0.03em] text-foreground'
    : isQuestion
      ? 'font-mono text-[clamp(1.6rem,3vw,2.35rem)] font-bold leading-[1.2] tracking-[-0.04em] text-foreground'
      : isAnswer
        ? 'font-mono text-[clamp(1.05rem,1.9vw,1.3rem)] font-semibold leading-[1.45] tracking-[-0.02em] text-foreground'
    : isSupporting
      ? 'font-mono text-[clamp(1.15rem,2.1vw,1.4rem)] font-semibold leading-[1.6] tracking-[-0.02em] text-foreground'
      : 'font-semibold leading-tight text-foreground';

  const listClass = isReport
    ? joinClasses('mb-5 ml-4 space-y-3 pl-6', bodyClass)
    : isDisplay || isSupporting || isQuestion || isAnswer
    ? joinClasses(
        'mx-auto max-w-full text-left',
        isDisplay ? 'mb-4 space-y-2 pl-6' : 'mb-4 space-y-2 pl-6',
        bodyClass,
        'last:mb-0'
      )
    : joinClasses(
        'mb-4 ml-6',
        isChat ? 'space-y-1.5' : 'space-y-1.5',
        bodyClass
      );

  return {
    h1: ({ children }) => (
      <h1
        className={joinClasses(
          isReport
            ? 'font-display mt-0 mb-6 text-[clamp(2.4rem,4.6vw,3.9rem)] leading-[0.92] tracking-[0.01em] text-primary'
            : isDefault
              ? 'mt-8 mb-4 text-[28px] sm:text-[32px]'
              : 'mt-6 mb-4',
          !isReport ? headingClass : undefined,
          'first:mt-0 break-words'
        )}
      >
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        className={joinClasses(
          isReport
            ? 'font-display mt-10 mb-4 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[0.95] tracking-[0.01em] text-primary first:mt-0'
            : isDefault
              ? 'mt-7 mb-3 text-[22px] sm:text-[24px]'
              : 'mt-5 mb-3',
          !isReport ? headingClass : undefined,
          'break-words'
        )}
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        className={joinClasses(
          isReport
            ? 'mt-8 mb-3 font-mono text-[clamp(1.05rem,1.75vw,1.2rem)] font-bold uppercase tracking-[0.18em] text-primary'
            : isDefault
              ? 'mt-6 mb-3 text-[18px] sm:text-[20px]'
              : 'mt-5 mb-3',
          !isReport ? headingClass : undefined,
          'break-words'
        )}
      >
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4
        className={joinClasses(
          isReport ? 'mt-7 mb-3 text-[1.05rem]' : isDefault ? 'mt-5 mb-2 text-[16px]' : 'mt-4 mb-2',
          headingClass,
          'break-words'
        )}
      >
        {children}
      </h4>
    ),
    h5: ({ children }) => (
      <h5
        className={joinClasses(
          isReport ? 'mt-6 mb-2 text-[1rem]' : isDefault ? 'mt-4 mb-2 text-[15px]' : 'mt-4 mb-2',
          headingClass,
          'break-words'
        )}
      >
        {children}
      </h5>
    ),
    h6: ({ children }) => (
      <h6
        className={joinClasses(
          isReport
            ? 'mt-6 mb-2 text-[0.92rem] uppercase tracking-[0.14em] text-text-secondary'
            : isDefault
              ? 'mt-4 mb-2 text-[14px] text-text-secondary'
              : 'mt-4 mb-2',
          headingClass,
          !isDefault && !isReport ? 'text-foreground/70' : undefined,
          'break-words'
        )}
      >
        {children}
      </h6>
    ),
    p: ({ children }) => (
      <p
        className={joinClasses(
          isReport ? 'mb-5' : 'mb-4',
          bodyClass,
          'last:mb-0'
        )}
      >
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className={joinClasses(listClass, 'list-disc')}>
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className={joinClasses(listClass, 'list-decimal')}>
        {children}
      </ol>
    ),
    li: ({ children }) => (
      <li className="pl-1">{children}</li>
    ),
    blockquote: ({ children }) => (
      <blockquote
        className={joinClasses(
          isReport
            ? 'mb-5 rounded-[1.5rem] border border-primary/15 bg-primary/5 px-5 py-4 text-left'
            : isDisplay || isSupporting || isQuestion || isAnswer
            ? 'mx-auto max-w-full text-left'
            : undefined,
          isReport ? undefined : isDisplay ? 'mb-4 pl-4' : 'mb-4 pl-4',
          isReport
            ? 'text-foreground/80'
            : 'border-l-4 border-primary italic text-text-secondary'
        )}
      >
        {children}
      </blockquote>
    ),
    code: ({ className, children }) => {
      const isBlock = className?.includes('language-');
      if (isBlock) {
        return (
          <code className={`block text-[13px] ${className ?? ''}`}>
            {children}
          </code>
        );
      }
      return (
        <code
          className={joinClasses(
            isReport
              ? 'rounded-[0.55rem] border border-black/10 bg-chat-bg px-2 py-1 text-[0.85em] text-foreground'
              : 'rounded bg-gray-100 px-1.5 py-0.5 text-[0.85em] text-foreground'
          )}
        >
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre
        className={joinClasses(
          isReport
            ? 'mb-5 overflow-x-auto rounded-[1.75rem] border border-black/10 bg-chat-bg p-5 text-[13px] leading-relaxed'
            : 'mb-4 overflow-x-auto rounded-xl bg-gray-100 p-4 text-[13px] leading-relaxed'
        )}
      >
        {children}
      </pre>
    ),
    table: ({ children }) => (
      <div
        className={joinClasses(
          isReport
            ? 'mb-5 overflow-x-auto rounded-[1.5rem] border border-black/10'
            : 'mb-4 overflow-x-auto'
        )}
      >
        <table className={joinClasses('w-full border-collapse text-[14px]', isReport ? 'overflow-hidden' : undefined)}>
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead
        className={joinClasses(
          isReport ? 'border-b border-black/10 bg-primary/5' : 'border-b-2 border-border bg-gray-50'
        )}
      >
        {children}
      </thead>
    ),
    tbody: ({ children }) => (
      <tbody className={joinClasses(isReport ? 'divide-y divide-black/10' : 'divide-y divide-border')}>
        {children}
      </tbody>
    ),
    tr: ({ children }) => (
      <tr className={joinClasses(isReport ? 'even:bg-primary/5' : 'even:bg-gray-50')}>
        {children}
      </tr>
    ),
    th: ({ children }) => (
      <th
        className={joinClasses(
          isReport
            ? 'px-4 py-3 text-left font-mono text-[0.78rem] font-bold uppercase tracking-[0.14em] text-foreground'
            : 'px-4 py-2.5 text-left font-semibold text-foreground'
        )}
      >
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className={joinClasses(isReport ? 'px-4 py-3 text-foreground' : 'px-4 py-2.5 text-foreground')}>
        {children}
      </td>
    ),
    a: ({ href, children }) => (
      <a
        href={href}
        className="text-primary underline-offset-2 hover:underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    ),
    strong: ({ children }) => (
      <strong className="font-bold text-foreground">{children}</strong>
    ),
    em: ({ children }) => (
      <em className="italic">{children}</em>
    ),
    hr: () => (
      <hr className={joinClasses(isReport ? 'my-8 border-black/10' : 'my-6 border-border')} />
    ),
  };
}

export default function MarkdownRenderer({
  content,
  variant = 'default',
  className,
}: MarkdownRendererProps) {
  return (
    <div className={joinClasses(variant === 'default' ? 'markdown-content' : undefined, className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={getComponents(variant)}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
