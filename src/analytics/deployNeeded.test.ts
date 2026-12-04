// Docs-only pushes deploy nothing (scripts/deployNeeded.mjs, ci.yml job `changes`), measured from
// the commit last deployed, so a code commit whose own run was dropped still goes out with the next.

import { describe, expect, it } from 'vitest';
import ciRaw from '../../.github/workflows/ci.yml?raw';
import { decide, deployedSha, docsOnly, WEB_JOB, WEB_STEP } from '../../scripts/deployNeeded.mjs';

// a Windows checkout has CRLF
const ciWorkflow = ciRaw.replace(/\r\n/g, '\n');

type Step = { name: string; conclusion: string };
/** A fake GitHub API over main's finished runs, newest first: [sha, the web deploy step's conclusion]. */
function apiOf(runs: [string, string | null][]) {
  const asked: string[] = [];
  const api = async (p: string) => {
    asked.push(p);
    if (p.startsWith('/actions/workflows/ci.yml/runs?')) return { workflow_runs: runs.map(([sha], id) => ({ id, head_sha: sha })) };
    const id = Number(/^\/actions\/runs\/(\d+)\/jobs$/.exec(p)?.[1]);
    const step = runs[id][1];
    const steps: Step[] = [{ name: 'still main\'s tip?', conclusion: 'success' }];
    if (step) steps.push({ name: WEB_STEP, conclusion: step });
    return { jobs: [{ name: 'check', steps: [] }, { name: WEB_JOB, steps }] };
  };
  return { api, asked };
}

describe('deploy needed', () => {
  it('counts notes, docs and store texts as docs only', () => {
    expect(docsOnly(['docs/ios.md', 'ref/design/long-term-plan.md', 'store/de/description.txt', 'telemetry/x.ndjson', 'README.md', 'server/README.md', 'CLAUDE.md'])).toBe(true);
    for (const f of ['src/app.ts', 'scripts/collector.mjs', 'server/Dockerfile', 'package.json', 'public/privacy.html', '.github/workflows/ci.yml', 'docs.ts', 'storefront/a.png']) {
      expect(docsOnly(['docs/a.md', f]), f).toBe(false);
    }
    expect(docsOnly([])).toBe(false);
  });

  it('measures from the last run whose web deploy step went out', async () => {
    const { api, asked } = apiOf([
      ['ccc', 'skipped'],
      ['bbb', null],
      ['aaa', 'success'],
      ['zzz', 'success'],
    ]);
    expect(await deployedSha(api)).toBe('aaa');
    expect(asked[0]).toBe('/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&per_page=30');
    expect(asked).toHaveLength(4);
    expect(await deployedSha(apiOf([['ccc', 'failure']]).api)).toBeNull();
    expect(await deployedSha(async () => ({}))).toBeNull();
  });

  it('deploys anything but a push of docs alone', async () => {
    const { api } = apiOf([['aaa1111', 'success']]);
    const bases: string[] = [];
    const diff = (files: string[]) => (base: string) => (bases.push(base), files);
    expect(await decide({ event: 'push', api, diff: diff(['docs/a.md', 'ref/b.png']) })).toEqual({
      deploy: false,
      why: 'only docs and notes differ from aaa1111, the last deploy: docs/a.md ref/b.png',
    });
    expect(bases).toEqual(['aaa1111']);
    expect((await decide({ event: 'push', api, diff: diff(['docs/a.md', 'src/app.ts']) })).deploy).toBe(true);
    expect((await decide({ event: 'push', api, diff: diff([]) })).deploy).toBe(true);
    expect((await decide({ event: 'push', api: apiOf([]).api, diff: diff(['docs/a.md']) })).deploy).toBe(true);
    expect(await decide({ event: 'workflow_dispatch', api, diff: diff(['docs/a.md']) })).toEqual({ deploy: true, why: 'a workflow_dispatch always deploys' });
  });

  it('gates both deploys on job changes, which runs on main alone', () => {
    const job = (name: string) => new RegExp(`^  ${name}:\\n((?: {4}.*\\n|\\n)+)`, 'm').exec(ciWorkflow)?.[1] ?? '';
    expect(job('changes')).toContain('run: node scripts/deployNeeded.mjs >> "$GITHUB_OUTPUT"');
    expect(job('changes')).toContain('actions: read');
    expect(job('changes')).toContain("github.ref == 'refs/heads/main'");
    for (const name of ['deploy-server', 'deploy-web']) {
      expect(job(name), name).toMatch(/needs: \[[^\]]*\bchanges\b/);
      expect(job(name), name).toContain("needs.changes.outputs.deploy == '1'");
    }
    // the step deployedSha looks for
    expect(job(WEB_JOB)).toContain(`- name: ${WEB_STEP}\n`);
  });
});
