// The collector's save copies (saveVault.mjs), as its tests use them.

export const KEEP_MONTHS: number;
export const MAX_SAVE: number;
export const NEW_IDS: number;
export const MAX_BYTES: number;

/** What names one subscriber in an address: IPv4 whole, IPv6 by its /64. */
export function subscriberOf(from: string): string;

/** A posted copy as the vault takes it. */
export interface VaultCopy {
  id: string;
  token: string;
  acct?: string;
  /** A CrazyGames token proving the account. */
  cg?: string;
  save: string;
}

/** What POST /s/get takes. */
export interface VaultRead {
  acct: string;
  key: { id: string; token: string } | null;
  cg?: string;
}

export function cleanSave(body: unknown): VaultCopy | null;
export function cleanRead(body: unknown): VaultRead | null;

export class SaveVault {
  constructor(dir: string, log?: (line: string) => void, maxBytes?: number);
  /** The bytes of all save files. */
  bytes: number;
  /** New copies started today by each address (salted hash). */
  fresh: { day: string; counts: Map<string, number> };
  put(copy: VaultCopy, now: number, from?: string, proven?: boolean): 'kept' | 'refused' | 'busy' | 'full';
  get(acct: string, key: { id: string; token: string } | null, proven?: boolean): { at: number; save: string } | null;
  copyOf(id: string, token: string): { at: number; save: string } | null;
  saveOf(id: string, token: string): string | null;
  prune(now: number): number;
}
