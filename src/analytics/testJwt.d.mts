// testJwt.mjs's types.

export function jwtSigner(kid?: string): {
  jwks: { keys: Record<string, unknown>[] };
  sign(claims: Record<string, unknown>, header?: Record<string, unknown>): string;
};

/** A JSON object as one base64url part of a token. */
export function b64(o: unknown): string;
