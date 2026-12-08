// The collector's deploy (server/ci-deploy.sh): CI sends all of server/, the box takes the
// modules alone and builds with the Dockerfile and compose file installed there by hand, which
// the payload's copies must match. This keeps the workflow, the script and the image in step.

import { describe, expect, it } from 'vitest';
import ciRaw from '../../.github/workflows/ci.yml?raw';
import scriptRaw from '../ci-deploy.sh?raw';
import dockerRaw from '../Dockerfile?raw';
import composeRaw from '../docker-compose.yml?raw';

/** As committed (a Windows checkout may have CRLF). */
const lf = (text: string): string => text.replace(/\r\n/g, '\n');
const [ciWorkflow, deployScript, dockerfile, compose] = [ciRaw, scriptRaw, dockerRaw, composeRaw].map(lf);

const modules = import.meta.glob('../*.mjs', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** `file` and every server/ module it imports, near or far, sorted. */
function closure(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return [...seen].sort();
  seen.add(file);
  const text = modules[`../${file}`];
  if (text === undefined) throw new Error(`server/${file} not found`);
  for (const m of text.matchAll(/^import [^;]*?from '\.\/([^']+)'/gm)) closure(m[1], seen);
  return [...seen].sort();
}

const deployStep = /- name: deploy over ssh[\s\S]*?(?=\n {6}- name:)/.exec(ciWorkflow)?.[0] ?? '';

describe('collector deploy', () => {
  it('sends every server/ module and the hand-installed files to check, and fails on a hash the box does not hold', () => {
    expect(deployStep).toContain('cd server');
    expect(deployStep).toContain('FILES="$(ls *.mjs) Dockerfile docker-compose.yml ci-deploy.sh"');
    expect(deployStep).toMatch(/tar czf - \$FILES \| ssh /);
    expect(deployStep).toContain('set -euo pipefail');
    // as fixed text: in a pattern the dots of the names would match any character
    expect(deployStep).toContain('grep -Fqx "box-sha256 $(sha256sum < "$f" | cut -d\' \' -f1) $f"');
    expect(deployScript).toContain('echo "box-sha256 $s $f"');
    expect(deployScript).toContain("HAND='Dockerfile docker-compose.yml ci-deploy.sh'");
  });

  it('runs on node alone: every module the collector, the backup and the restore need is in server/, importing nothing else', () => {
    for (const entry of ['collector.mjs', 'backup.mjs', 'restore.mjs']) {
      for (const f of closure(entry)) {
        expect(f).toMatch(/^[A-Za-z][A-Za-z0-9]*\.mjs$/);
        for (const m of modules[`../${f}`].matchAll(/^import [^;]*?from '([^']+)'/gm)) expect(m[1]).toMatch(/^(node:|\.\/)/);
      }
    }
    expect(dockerfile).toMatch(/^COPY \*\.mjs \.\/$/m);
  });

  it('never takes the files that decide what runs from the payload', () => {
    expect(deployScript).toContain("NAME='^[A-Za-z][A-Za-z0-9]*\\.mjs$'");
    expect(deployScript).not.toMatch(/(cp|mv|install) [^\n]*\$STAGE\/in\/\$h/);
    expect(deployScript).not.toMatch(/(cp|mv|install) [^\n]*(Dockerfile|docker-compose|ci-deploy)/);
    expect(deployScript).toContain('docker compose up -d --build --no-deps collector');
    expect(deployScript).not.toContain('--force-recreate');
  });

  it('runs the backup on the collector image, never pulled, with the live data read-only', () => {
    const backup = /\n {2}backup:\n([\s\S]*?)(?=\n {2}\S|\n?$)/.exec(compose)?.[1] ?? '';
    expect(backup).toMatch(/image: potion-siege-collector/);
    expect(backup).toMatch(/pull_policy: never/);
    expect(backup).toContain('- ./data:/data:ro');
    expect(backup).toContain('command: ["node", "backup.mjs"]');
    expect(backup).toContain('test: ["CMD", "node", "backup.mjs", "--check"]');
    // the bucket's settings come from .env, never from the file: every PS_R2_* a module reads
    // (an EU bucket needs PS_R2_ENDPOINT, so one left out here sends nothing off-site)
    const read = new Set(Object.values(modules).flatMap((src) => src.match(/\bPS_R2_[A-Z_]+/g) ?? []));
    expect([...read].sort()).toEqual(['PS_R2_ACCESS_KEY_ID', 'PS_R2_ACCOUNT_ID', 'PS_R2_BUCKET', 'PS_R2_ENDPOINT', 'PS_R2_REGION', 'PS_R2_SECRET_ACCESS_KEY']);
    for (const v of read) expect(backup).toContain(`${v}: \${${v}:-}`);
  });

  it('pins every image to one release', () => {
    for (const image of [...dockerfile.matchAll(/^FROM (\S+)/gm), ...compose.matchAll(/^\s+image: (\S+)/gm)].map((m) => m[1])) {
      if (image === 'potion-siege-collector') continue;
      expect(image).toMatch(/:\d+\.\d+\.\d+(-[a-z]+)?$/);
    }
  });
});
