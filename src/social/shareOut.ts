// Sends the share picture out the way the device can: the system share sheet with the file where
// the browser offers it (phones, Safari, Edge); otherwise the picture full size in a sheet, to
// press and hold on a phone (the app shells until they carry a share plugin) or to save with a
// download link on a computer.

import { Sheet } from './sheet';
import { st } from './text';

export type Shared = 'shared' | 'cancelled' | 'shown';

/** What shareOut needs of the browser (the tests' stand-ins). */
export interface ShareEnv {
  nav: { canShare?(data: ShareData): boolean; share?(data: ShareData): Promise<void> } | null;
  doc: Document;
  url: { createObjectURL(b: Blob): string; revokeObjectURL(u: string): void };
  /** A file from the bytes; null where File is missing (old webviews). */
  file(png: Blob, name: string): File | null;
}

const browser = (): ShareEnv => ({
  nav: typeof navigator === 'undefined' ? null : navigator,
  doc: document,
  url: URL,
  file: (png, name) => (typeof File === 'undefined' ? null : new File([png], name, { type: 'image/png' })),
});

/** Shares `png` as `name` with the line `text`; `download`: the sheet offers a download link (a computer). */
export async function shareOut(png: Blob, name: string, text: string, download: boolean, env: ShareEnv = browser()): Promise<Shared> {
  const file = env.file(png, name);
  const data: ShareData = file ? { files: [file], text } : { text };
  if (file && env.nav?.share && env.nav.canShare?.(data)) {
    try {
      await env.nav.share(data);
      return 'shared';
    } catch (e) {
      if ((e as { name?: unknown } | null)?.name === 'AbortError') return 'cancelled';
      // a refused share (no user gesture left, a webview's policy) falls back to the picture
    }
  }
  const src = env.url.createObjectURL(png);
  const sheet = new Sheet(st('share'), () => env.url.revokeObjectURL(src), env.doc);
  const img = sheet.el('img');
  img.setAttribute('src', src);
  img.setAttribute('alt', text);
  const parts: (HTMLElement | string)[] = [img, sheet.el('p', 'ps-so-soft', st('hold'))];
  if (download) {
    const a = sheet.el('a', '', '⬇ PNG');
    a.setAttribute('href', src);
    a.setAttribute('download', name);
    a.className = 'ps-so-go';
    parts.push(sheet.row('ps-so-row', a));
  }
  sheet.show(parts);
  return 'shown';
}
