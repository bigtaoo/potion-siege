// Types for lineWidth.mjs, for the tests.

export const MAX_WIDTH: number;
export function wideLines(text: string, max?: number): number;
export function widthErrors(counts: Iterable<[string, number]>, baseline: Record<string, number>, max?: number): string[];
export function lowered(counts: Iterable<[string, number]>, baseline: Record<string, number>): Record<string, number>;
