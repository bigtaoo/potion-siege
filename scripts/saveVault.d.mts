// The collector's save copies (saveVault.mjs), as its tests use them.

export const KEEP_MONTHS: number;
export const MAX_SAVE: number;
export const NEW_IDS: number;

/** A posted copy as the vault takes it. */
export interface VaultCopy {
  id: string;
  token: string;
  acct?: string;
  save: string;
}

export function cleanSave(body: unknown): VaultCopy | null;
export function acctOfQuery(url: string): string | null;

export class SaveVault {
  constructor(dir: string, log?: (line: string) => void);
  /** New copies started today by each address (salted hash). */
  fresh: { day: string; counts: Map<string, number> };
  put(copy: VaultCopy, now: number, from?: string): 'kept' | 'refused' | 'busy';
  get(acct: string): { at: number; save: string } | null;
  saveOf(id: string, token: string): string | null;
  prune(now: number): number;
}
