// Types for bundleBudget.mjs, for the tests.
import type { Plugin } from 'vite';

export const MAIN_GZIP_BUDGET_KB: number;
export function gzipBudgetKB(env?: Record<string, string | undefined>): number;
export function gzipKB(code: string): number;
export function mainChunk(bundle: Record<string, unknown>): { file: string; kb: number } | null;
export function overBudget(main: { file: string; kb: number } | null, budget: number): string;
export function bundleBudget(budget?: number): Plugin;
