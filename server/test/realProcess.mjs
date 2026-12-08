// Real processes for the tests that need them (no mocks): a shell script with a stand-in
// `docker` on its PATH (server/ci-deploy.sh), and the collector itself on a temp directory.
// Plain .mjs, typed by its JSDoc (server/tsconfig.json checks it).

import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

/** A fresh temp directory; `drop()` removes it. @param {string} name */
export function tempDir(name) {
  const dir = mkdtempSync(join(tmpdir(), `${name}-`));
  return { dir, drop: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Whether a POSIX `sh` can be run here (Windows without Git's tools has none). */
export function hasSh() {
  return spawnSync('sh', ['-c', 'exit 0']).status === 0;
}

/** Writes an executable `sh` script at `path`. @param {string} path @param {string} body */
export function writeScript(path, body) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `#!/bin/sh\n${body.replace(/\r\n/g, '\n')}`);
  chmodSync(path, 0o755);
}

/**
 * Runs `sh script` with `bin` first on PATH, `home` as HOME and `stdin` piped in.
 * @param {string} script @param {{ bin: string, home: string, stdin: Uint8Array }} o
 * @returns {{ status: number, stdout: string, stderr: string }}
 */
export function runSh(script, { bin, home, stdin }) {
  mkdirSync(bin, { recursive: true });
  const env = { ...process.env, HOME: home, PATH: `${bin}${delimiter}${process.env.PATH ?? ''}` };
  const r = spawnSync('sh', [script], { env, input: stdin, encoding: 'buffer' });
  return { status: r.status ?? -1, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
}

/** A gzipped tar of `files` (name → text) at the archive's root, made with the system tar. @param {Record<string, string>} files @returns {Uint8Array} */
export function tarGz(files) {
  const { dir, drop } = tempDir('tgz');
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    const r = spawnSync('tar', ['czf', '-', '-C', dir, ...Object.keys(files)], { encoding: 'buffer' });
    if (r.status !== 0) throw new Error(`tar failed: ${r.stderr}`);
    return r.stdout;
  } finally {
    drop();
  }
}

/** Starts `node server/collector.mjs` on a free port; resolves once it listens. @param {Record<string, string>} env */
export function startCollector(env) {
  const child = spawn(process.execPath, ['server/collector.mjs'], {
    env: { ...process.env, PORT: '0', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  child.stderr.on('data', (d) => (out += d));
  /** @type {Promise<number>} */
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`collector did not start: ${out}`)), 10_000);
    child.stdout.on('data', (d) => {
      out += d;
      const m = /collector on :(\d+)/.exec(out);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    child.on('exit', (code) => reject(new Error(`collector exited ${code}: ${out}`)));
  });
  /** The exit code once the process is gone. @type {Promise<number>} */
  const exited = new Promise((resolve) => child.on('exit', (code) => resolve(code ?? -1)));
  // a caller that waits on `exited` alone must not see `ready` reject unhandled
  ready.catch(() => {});
  return {
    ready,
    exited,
    output: () => out,
    alive: () => child.exitCode === null && child.signalCode === null,
    stop: () => /** @type {Promise<void>} */ (new Promise((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) return resolve(undefined);
      child.once('exit', () => resolve(undefined));
      child.kill();
    })),
  };
}
