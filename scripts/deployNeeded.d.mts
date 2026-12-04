// Types for deployNeeded.mjs, for the tests.

export const DOC_ONLY: RegExp[];
export const RUNS_PAGE: number;
export const WEB_JOB: string;
export const WEB_STEP: string;
export function docsOnly(files: string[]): boolean;
export function deployedSha(api: (path: string) => Promise<any>): Promise<string | null>;
export function decide(opts: {
  event: string;
  api: (path: string) => Promise<any>;
  diff: (base: string) => string[];
}): Promise<{ deploy: boolean; why: string }>;
