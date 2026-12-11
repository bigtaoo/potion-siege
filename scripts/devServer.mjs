// Vite's dev server for the browser scripts that drive a DEV build (window.__game): the visual
// regression test (scripts/visual.mjs) and the store screenshots (scripts/storeShots.mjs).

import { spawn } from 'node:child_process';

/** Our own dev server, once it says it is up: with --strictPort it stops when PORT is taken (another
 *  checkout's `npm run visual`, say), and whatever answers there then is not this code. */
export async function startVite(root, port) {
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort'], { cwd: root });
  let said = '';
  let ready = false;
  let exit = null;
  vite.stdout.on('data', (d) => {
    if (!ready) said += d;
    ready ||= /ready in|Local:/.test(said);
  });
  vite.stderr.on('data', (d) => (said += d));
  vite.on('exit', (code) => (exit = code ?? 'signal'));
  const origin = `http://localhost:${port}`;
  for (let i = 0; ; i++) {
    if (exit !== null) {
      const why = said.split('\n').find((l) => /error/i.test(l))?.trim() ?? '';
      throw new Error(`the dev server stopped (exit ${exit}); is port ${port} taken by another one? ${why}`);
    }
    if (ready) {
      try {
        if ((await fetch(origin)).ok) return { vite, origin };
      } catch {
        // up but not answering yet: ask again
      }
    }
    if (i > 150) {
      vite.kill();
      throw new Error('the dev server never came up');
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}
