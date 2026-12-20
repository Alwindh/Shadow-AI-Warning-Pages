import type { Palette } from './schema';

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2.x contrast ratio between two hex colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Pairs that must reach WCAG AA for normal text (4.5:1). Returns readable problems, empty when fine. */
export function paletteProblems(name: string, p: Palette): string[] {
  const pairs: [string, string, string][] = [
    ['text', p.text, p.background],
    ['text on surface', p.text, p.surface],
    ['mutedText on surface', p.mutedText, p.surface],
    ['primaryText on primary', p.primaryText, p.primary],
    ['primary (links) on surface', p.primary, p.surface],
    ['warn on surface', p.warn, p.surface],
    ['block on surface', p.block, p.surface],
  ];
  return pairs
    .map(([label, fg, bg]) => [label, contrast(fg, bg)] as const)
    .filter(([, ratio]) => ratio < 4.5)
    .map(([label, ratio]) => `${name} palette: ${label} has contrast ${ratio.toFixed(2)}:1, needs at least 4.5:1`);
}
