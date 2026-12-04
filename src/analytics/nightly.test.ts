// The nightly workflow (.github/workflows/nightly.yml): the long reports ci.yml leaves out, on a
// schedule, every one an npm script that exists, and nothing that deploys or needs a secret.

import { describe, expect, it } from 'vitest';
import nightlyRaw from '../../.github/workflows/nightly.yml?raw';
import pkg from '../../package.json';

// a Windows checkout has CRLF
const nightly = nightlyRaw.replace(/\r\n/g, '\n');
const NIGHTLY = ['coverage', 'late', 'stars', 'replays', 'spells', 'onboard', 'gaps', 'targeting', 'check:balance:slow'];

describe('nightly workflow', () => {
  it('runs each long report in its own job', () => {
    const list = /^\s+script: \[(.*)\]$/m.exec(nightly)?.[1] ?? '';
    const scripts = list.split(',').map((s) => s.trim().replace(/^'|'$/g, ''));
    expect(scripts).toEqual(NIGHTLY);
    const known = (pkg as { scripts: Record<string, string> }).scripts;
    for (const s of scripts) expect(known[s], s).toBeDefined();
    expect(nightly).toContain('fail-fast: false');
    expect(nightly).toContain('npm run "$SCRIPT"');
  });

  it('runs on a schedule and by hand, on main, with nothing to deploy with', () => {
    expect(nightly).toMatch(/^on:\n {2}schedule:\n {4}- cron: '[\d* ]+'\n {2}workflow_dispatch: \{\}\n/m);
    expect(nightly).toContain("if: github.ref == 'refs/heads/main'");
    expect(nightly).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    expect(nightly).not.toMatch(/secrets\.|vars\.|wrangler|ssh |deploy@/);
  });
});
