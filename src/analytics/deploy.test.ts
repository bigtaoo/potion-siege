// The collector's deploy (server/ci-deploy.sh): CI sends the collector's own modules alone, and the box builds
// with the Dockerfile and compose file installed there by hand, which the script checks by
// hash. This keeps those hashes equal to server/'s copies (as committed: LF line ends).

import { describe, expect, it } from 'vitest';
import ciWorkflow from '../../.github/workflows/ci.yml?raw';
import deployScript from '../../server/ci-deploy.sh?raw';
import dockerfile from '../../server/Dockerfile?raw';
import compose from '../../server/docker-compose.yml?raw';

const scripts = import.meta.glob('../../scripts/*.mjs', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** `file` and every scripts/ module it imports, near or far, sorted. */
function closure(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return [...seen].sort();
  seen.add(file);
  const text = scripts[`../../scripts/${file}`];
  if (text === undefined) throw new Error(`scripts/${file} not found`);
  for (const m of text.matchAll(/^import [^;]*?from '\.\/([^']+)'/gm)) closure(m[1], seen);
  return [...seen].sort();
}

async function sha256(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text.replace(/\r\n/g, '\n'));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('collector deploy', () => {
  it('pins the hand-installed Dockerfile and compose file by hash', async () => {
    expect(deployScript).toContain(`DOCKERFILE_SHA256=${await sha256(dockerfile)}`);
    expect(deployScript).toContain(`COMPOSE_SHA256=${await sha256(compose)}`);
  });

  it("sends the collector's modules alone, every one it imports, and the box takes nothing else", () => {
    const sent = /tar czf - -C scripts ((?:\S+\.mjs ?)+) \|/.exec(ciWorkflow)?.[1].trim().split(' ') ?? [];
    expect(sent.sort()).toEqual(closure('collector.mjs'));
    expect(ciWorkflow).not.toMatch(/tar czf[^\n]*(Dockerfile|docker-compose)/);
    expect(dockerfile).toMatch(/^COPY \*\.mjs \.\/$/m);
    // the box takes plain root names only, and never the files that decide what runs
    expect(deployScript).toContain("NAME='^[A-Za-z][A-Za-z0-9]*\\.mjs$'");
    expect(sent.every((f) => /^[A-Za-z][A-Za-z0-9]*\.mjs$/.test(f))).toBe(true);
    expect(deployScript).not.toMatch(/cp "\$STAGE\/in\/(Dockerfile|docker-compose)/);
    expect(deployScript).toContain('docker compose up -d --build --no-deps collector');
    expect(deployScript).not.toContain('--force-recreate');
  });

  it('pins every image to one release', () => {
    for (const image of [...dockerfile.matchAll(/^FROM (\S+)/gm), ...compose.matchAll(/^\s+image: (\S+)/gm)].map((m) => m[1])) {
      if (image === 'potion-siege-collector') continue;
      expect(image).toMatch(/:\d+\.\d+\.\d+(-[a-z]+)?$/);
    }
  });
});
