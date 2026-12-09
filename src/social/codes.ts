// Friend codes as the server makes them (server/socialStore.mjs): 8 of 32 letters and digits with
// no I, L, O or U. What a player types is read the server's way: any case, spaces and dashes
// dropped, O for 0 and I or L for 1. Shown in two halves, ABCD-EF12.

export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;

/** The code in `text`, or null if it cannot be one. */
export function cleanCode(text: string): string | null {
  if (text.length > 20) return null;
  const code = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return CODE.test(code) ? code : null;
}

/** ABCDEF12 as ABCD-EF12. */
export const showCode = (code: string): string => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

/** The friend code an invite carries (`?payload=f-CODE`, or a portal's invite parameter), if any. */
export function inviteCode(payload: unknown): string | null {
  if (typeof payload !== 'string' || payload.length > 64) return null;
  const m = /^f-(.{8,9})$/.exec(payload.trim());
  return m?.[1] ? cleanCode(m[1]) : null;
}
