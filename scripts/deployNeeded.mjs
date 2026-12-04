// Whether a push to main needs the deploys (.github/workflows/ci.yml, job `changes`): not when
// every file that differs from the commit last deployed is a note, a doc or a store text
// (DOC_ONLY). The base is the last commit whose run put the web build out (its `deploy-web` job's
// "deploy to Cloudflare" step succeeded), not the push's parent: a run waiting behind another is
// dropped when a newer push comes, and so is a deploy whose commit was no longer main's tip, so
// the commits before a docs-only push may never have gone out. Anything unclear (no such run in
// the last RUNS_PAGE, an API or git error, an event other than a push) deploys.
//
//   GITHUB_EVENT_NAME=push GITHUB_REPOSITORY=o/r GITHUB_SHA=… GITHUB_TOKEN=… node scripts/deployNeeded.mjs
//
// prints `deploy=1` or `deploy=0` (for $GITHUB_OUTPUT) and says why on stderr.

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Paths that change nothing that is deployed. */
export const DOC_ONLY = [/^docs\//, /\.md$/i, /^ref\//, /^store\//, /^telemetry\//];
/** How many of main's latest finished runs are looked through for the last deploy. */
export const RUNS_PAGE = 30;
export const WEB_JOB = 'deploy-web';
export const WEB_STEP = 'deploy to Cloudflare';

/** Whether every one of `files` (repo paths) is in DOC_ONLY. An empty list is not: it deploys. */
export function docsOnly(files) {
  return files.length > 0 && files.every((f) => DOC_ONLY.some((re) => re.test(f)));
}

/** The commit of main's latest run that deployed the web build, or null. `api(path)` answers a
 *  GitHub REST path (under /repos/<repo>) with its JSON. */
export async function deployedSha(api) {
  const { workflow_runs: runs = [] } = await api(`/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&per_page=${RUNS_PAGE}`);
  for (const run of runs) {
    const { jobs = [] } = await api(`/actions/runs/${run.id}/jobs`);
    const web = jobs.find((j) => j.name === WEB_JOB);
    if (web?.steps?.some((s) => s.name === WEB_STEP && s.conclusion === 'success')) return run.head_sha;
  }
  return null;
}

/** 'deploy=1' or 'deploy=0', and why. `diff(base)` lists the files that differ from `base`. */
export async function decide({ event, api, diff }) {
  if (event !== 'push') return { deploy: true, why: `a ${event} always deploys` };
  const base = await deployedSha(api);
  if (!base) return { deploy: true, why: `no deploy among main's last ${RUNS_PAGE} runs` };
  const files = diff(base);
  if (!docsOnly(files)) return { deploy: true, why: `${files.length || 'no'} files differ from ${base.slice(0, 7)}, the last deploy` };
  return { deploy: false, why: `only docs and notes differ from ${base.slice(0, 7)}, the last deploy: ${files.join(' ')}` };
}

async function main() {
  const env = process.env;
  const api = async (p) => {
    const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}${p}`, {
      headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`GitHub API ${p}: ${res.status}`);
    return res.json();
  };
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const diff = (base) => {
    git('fetch', '-q', '--depth=1', 'origin', base);
    return git('diff', '--name-only', base, env.GITHUB_SHA).split('\n').filter(Boolean);
  };
  let out;
  try {
    out = await decide({ event: env.GITHUB_EVENT_NAME, api, diff });
  } catch (err) {
    out = { deploy: true, why: `could not tell (${err instanceof Error ? err.message : err})` };
  }
  console.error(out.deploy ? `deploy: ${out.why}` : `no deploy: ${out.why}`);
  console.log(`deploy=${out.deploy ? 1 : 0}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
