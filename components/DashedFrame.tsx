'use client';

import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';

interface DashedFrameProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

const FRAME_RADIUS = 54;
const STROKE_WIDTH = 4;
const STROKE_INSET = 6;
const FALLBACK_VIEWBOX = '0 0 1296 884';

function getPathRadius(width: number, height: number) {
  return Math.max(
    0,
    Math.min(
      FRAME_RADIUS - STROKE_INSET,
      (width - STROKE_INSET * 2) / 2,
      (height - STROKE_INSET * 2) / 2
    )
  );
}

export default function DashedFrame({
  children,
  className = '',
  contentClassName = '',
}: DashedFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rectRef = useRef<SVGRectElement>(null);

  useLayoutEffect(() => {
    const node = containerRef.current;
    const svg = svgRef.current;
    const rect = rectRef.current;

    if (!node || !svg || !rect) {
      return;
    }

    const syncFrameSize = (width: number, height: number) => {
      const nextWidth = Math.max(Math.round(width), STROKE_INSET * 2 + STROKE_WIDTH);
      const nextHeight = Math.max(Math.round(height), STROKE_INSET * 2 + STROKE_WIDTH);
      const rectWidth = Math.max(nextWidth - STROKE_INSET * 2, 0);
      const rectHeight = Math.max(nextHeight - STROKE_INSET * 2, 0);
      const pathRadius = getPathRadius(nextWidth, nextHeight);

      svg.setAttribute('viewBox', `0 0 ${nextWidth} ${nextHeight}`);
      rect.setAttribute('width', `${rectWidth}`);
      rect.setAttribute('height', `${rectHeight}`);
      rect.setAttribute('rx', `${pathRadius}`);
      rect.setAttribute('ry', `${pathRadius}`);
    };

    syncFrameSize(node.clientWidth, node.clientHeight);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) {
        return;
      }

      syncFrameSize(entry.contentRect.width, entry.contentRect.height);
    });

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-[3.375rem] ${className}`.trim()}
    >
      <svg
        aria-hidden="true"
        ref={svgRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={FALLBACK_VIEWBOX}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <rect
          ref={rectRef}
          x={STROKE_INSET}
          y={STROKE_INSET}
          width={1296 - STROKE_INSET * 2}
          height={884 - STROKE_INSET * 2}
          rx={getPathRadius(1296, 884)}
          ry={getPathRadius(1296, 884)}
          stroke="#2F00FF"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="30 18"
        />
      </svg>

      <div className={`relative z-10 h-full ${contentClassName}`.trim()}>
        {children}
      </div>
    </div>
  );
}
