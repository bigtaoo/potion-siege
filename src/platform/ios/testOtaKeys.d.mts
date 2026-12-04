// Types for testOtaKeys.mjs.

export function testKeys(): { publicPem: string; privatePem: string };
export function flip(bytes: Uint8Array, at: number): Uint8Array;
