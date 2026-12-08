// Types for remoteConfig.mjs, for the tests.

export interface Envelope {
  body: string;
  sig: string;
}
export function generateKeys(): Promise<{ privateJwk: JsonWebKey; publicJwk: JsonWebKey }>;
export function signTable(raw: unknown, privateJwk: JsonWebKey): Promise<Envelope>;
export function checkEnvelope(text: string, publicJwk: JsonWebKey): Promise<string[]>;
export function insideRepo(dir: string, root?: string): boolean;
