// The little of node the generator touches, by path from the repo root. There is no @types/node
// here (tsconfig types are vite/client only), so fs comes from process.getBuiltinModule, as in
// scripts/economy.test.ts.

interface Fs {
  readFileSync(p: URL, enc: 'utf8'): string;
  writeFileSync(p: URL, s: string): void;
}
const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined>; getBuiltinModule(id: string): unknown } }).process;
const fs = proc.getBuiltinModule('node:fs') as Fs;
const ROOT = new URL('../../', import.meta.url);

/** The process environment. */
export const env = proc.env;

/** A repo file as text, line ends made `\n`. */
export const readText = (path: string): string => fs.readFileSync(new URL(path, ROOT), 'utf8').replace(/\r\n/g, '\n');

/** Write `text` (line ends `\n`) to a repo file, keeping `\r\n` if the file on disk has it. */
export const writeText = (path: string, text: string): void => {
  const crlf = fs.readFileSync(new URL(path, ROOT), 'utf8').includes('\r\n');
  fs.writeFileSync(new URL(path, ROOT), crlf ? text.replace(/\n/g, '\r\n') : text);
};
