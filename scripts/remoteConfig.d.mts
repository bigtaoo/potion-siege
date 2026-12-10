// Types for remoteConfig.mjs, for the tests.

export interface Envelope {
  body: string;
  sig: string;
}
export function generateKeys(): Promise<{ privateJwk: JsonWebKey; publicJwk: JsonWebKey }>;
export function signTable(raw: unknown, privateJwk: JsonWebKey): Promise<Envelope>;
export function checkEnvelope(text: string, publicJwk: JsonWebKey): Promise<string[]>;
export function insideRepo(dir: string, root?: string): boolean;
type LiveEvent = import('../server/eventKeys.mjs').LiveEvent;
export function usedIds(text: string): Map<string, string>;
export function reusedIds(events: LiveEvent[], used: Map<string, string>): string[];
export function newIdLines(events: LiveEvent[], used: Map<string, string>): string;
export function eventTimes(events: LiveEvent[]): string[];
