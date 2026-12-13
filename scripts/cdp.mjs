// A headless Chrome driven over the DevTools protocol, for the measuring scripts (memRuns.mjs).
// Starts Chrome with a throwaway profile, attaches to its first page and hands back `send` and
// `evaluate`; close() kills Chrome and removes the profile.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/** How long Chrome may take to say it listens before the run gives up: a guard against a hang, not the
 * signal (a cold start on a GitHub runner took over the old 10 s poll). */
const LAUNCH_GUARD_MS = 90_000;

export async function launchChrome({ port = 9338, args = [] } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'ps-cdp-'));
  const flags = [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check'];
  const chrome = spawn(CHROME, [...flags, '--autoplay-policy=no-user-gesture-required', ...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  await listening(chrome);
  let url;
  // DevTools is up; the first page follows it closely
  for (let i = 0; i < 100 && !url && chrome.exitCode === null; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      url = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
    } catch {
      // not answering yet
    }
    if (!url) await new Promise((r) => setTimeout(r, 100));
  }
  if (!url) throw new Error(chrome.exitCode === null ? 'Chrome listens but opened no page' : `Chrome exited (${chrome.exitCode})`);
  const ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(msg.error.message));
      else ok(msg.result);
    } else if (msg.method) for (const l of listeners) l(msg);
  });
  const send = (method, params = {}) =>
    new Promise((ok, fail) => {
      const id = ++seq;
      pending.set(id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params }));
    });
  /** The value of `expr` in the page, awaited if it is a promise. */
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description ?? ''}`);
    return r.result.value;
  };
  const close = async () => {
    ws.close();
    chrome.kill();
    await new Promise((r) => setTimeout(r, 500));
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // Chrome still holds a file; the temp folder can keep it
    }
  };
  return { send, evaluate, listeners, close };
}

/** Waits for Chrome's own "DevTools listening on" line on stderr; fails as soon as Chrome exits. */
function listening(chrome) {
  let said = '';
  return new Promise((ok, fail) => {
    const guard = setTimeout(() => fail(new Error(`Chrome never came up in ${LAUNCH_GUARD_MS / 1000} s: ${said.slice(-400)}`)), LAUNCH_GUARD_MS);
    const done = (err) => {
      clearTimeout(guard);
      if (err) fail(err);
      else ok();
    };
    // stderr is read to the end, so Chrome never blocks on a full pipe
    chrome.stderr.on('data', (d) => {
      if (said === null) return;
      said += d;
      if (!said.includes('DevTools listening on')) return;
      said = null;
      done();
    });
    chrome.once('error', done);
    chrome.once('exit', (code) => said !== null && done(new Error(`Chrome exited (${code}) before it listened: ${said.slice(-400)}`)));
  });
}
