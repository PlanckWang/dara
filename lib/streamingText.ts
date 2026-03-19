export function getTypeDelay(character: string, baseDelayMs: number): number {
  if (/[.!?]/.test(character)) {
    return baseDelayMs * 8;
  }

  if (/[,;:]/.test(character)) {
    return baseDelayMs * 4;
  }

  if (/\s/.test(character)) {
    return Math.max(12, Math.round(baseDelayMs * 0.9));
  }

  return baseDelayMs;
}
