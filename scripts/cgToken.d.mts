// CrazyGames token checks on the collector (cgToken.mjs), as its tests use them.

export const CG_GAME_ID: string;
export const JWKS_URL: string;
export const REFETCH_MS: number;
export const MAX_TOKEN: number;

export function accountHash(id: string): string;

export class CgTokens {
  constructor(opts?: { gameId?: string; fetchKeys?: () => Promise<unknown>; now?: () => number; log?: (line: string) => void });
  userOf(token: unknown): Promise<string | null>;
  proves(token: unknown, acct: unknown): Promise<boolean>;
}
