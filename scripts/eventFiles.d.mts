// The collector's event files (eventFiles.mjs), as its tests use them.

export const MAX_FILE: number;
export const MAX_TOTAL: number;
export const KEEP_MONTHS: number;

export class EventFiles {
  constructor(dir: string | undefined, single: string, o?: { maxFile?: number; maxTotal?: number; log?: (line: string) => void });
  /** The bytes of all event files, as counted and appended. */
  total: number;
  fileFor(now: number): string;
  recount(): number;
  prune(now: number): void;
  append(now: number, text: string): 'kept' | 'full';
}
