// Types for otaSign.mjs, for the tests.

export interface Sealed {
  checksum: string;
  sessionKey?: string;
}
export function configKey(source: string): string;
export function sameKey(privatePem: string, publicPem: string): boolean;
export function signBundle(zip: Uint8Array, privatePem: string): { data: Uint8Array; checksum: string; sessionKey: string };
export function openBundle(data: Uint8Array, manifest: Partial<Sealed>, publicPem: string): Uint8Array;
export function sealFor(zip: Uint8Array, configSource: string, privatePem?: string): { data: Uint8Array; fields: Sealed; sealed: boolean };
export function checkFor(data: Uint8Array, manifest: Partial<Sealed>, configSource: string): void;
