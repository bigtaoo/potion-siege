// server/ci-deploy.sh run for real under `sh`, with a stand-in `docker` that keeps the containers'
// state in files: the new modules replace the old ones, only the collector is rebuilt, a payload
// whose Dockerfile, compose file or script differs from the installed ones touches nothing, and a
// collector that does not come up healthy, or whose image lacks a module, is replaced by the one before.

import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasSh, runSh, tarGz, tempDir, writeScript } from './realProcess.mjs';
import dockerfile from '../Dockerfile?raw';
import compose from '../docker-compose.yml?raw';
import deployScript from '../ci-deploy.sh?raw';

// docker as far as the script uses it: inspect reads state files, `compose up` writes them and
// copies the modules into the "image", `exec` hashes them there. A collector.mjs that says BROKEN
// never turns healthy; with state/old-dockerfile the build leaves cgToken.mjs out (2026-12-04).
const DOCKER = `
s="$HOME/state"; mkdir -p "$s"
echo "$*" >> "$s/calls"
case "$1" in
  inspect)
    case "$3" in *Health*) cat "$s/$4.health" 2>/dev/null ;; *) cat "$s/$4.status" 2>/dev/null ;; esac ;;
  exec)
    cd "$s/image" 2>/dev/null && sha256sum *.mjs ;;
  compose)
    case "$*" in
      *" collector")
        if grep -q BROKEN collector.mjs; then echo unhealthy > "$s/ps-collector.health"
        else echo healthy > "$s/ps-collector.health"; fi
        rm -rf "$s/image"; mkdir "$s/image"; cp ./*.mjs "$s/image/"
        [ -f "$s/old-dockerfile" ] && rm -f "$s/image/cgToken.mjs"
        cat collector.mjs > "$s/built" ;;
      *" tunnel backup")
        echo running > "$s/ps-tunnel.status"; echo running > "$s/ps-backup.status" ;;
    esac ;;
esac
exit 0
`;

const lf = (text: string): string => text.replace(/\r\n/g, '\n');
const HAND = { 'Dockerfile': lf(dockerfile), 'docker-compose.yml': lf(compose), 'ci-deploy.sh': lf(deployScript) };
const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

let box: { dir: string; drop: () => void };
let read: (path: string) => string;
let exists: (path: string) => boolean;
let touch: (path: string, text: string) => void;

const sh = hasSh();

beforeEach(async () => {
  const fs = await import('node:fs' as string);
  box = tempDir('deploy');
  read = (p) => fs.readFileSync(`${box.dir}/${p}`, 'utf8');
  exists = (p) => fs.existsSync(`${box.dir}/${p}`);
  touch = (p, text) => {
    fs.mkdirSync(`${box.dir}/home/potion-siege`, { recursive: true });
    fs.mkdirSync(`${box.dir}/home/state`, { recursive: true });
    fs.writeFileSync(`${box.dir}/${p}`, lf(text));
  };
  touch('home/potion-siege/Dockerfile', dockerfile);
  touch('home/potion-siege/docker-compose.yml', compose);
  touch('home/potion-siege/.env', 'PS_TUNNEL_TOKEN=abc\n');
  touch('home/potion-siege/collector.mjs', 'v1');
  touch('home/potion-siege/gone.mjs', 'old');
  touch('home/potion-siege-ci-deploy.sh', deployScript);
  fs.rmSync(`${box.dir}/home/state`, { recursive: true });
  writeScript(`${box.dir}/bin/docker`, DOCKER);
  writeScript(`${box.dir}/bin/sleep`, 'exit 0');
});

afterEach(() => box.drop());

/** Sends `files` with the hand-installed three of this commit, unless `files` names its own. */
function deploy(files: Record<string, string>, hand: Partial<Record<keyof typeof HAND, string | null>> = {}) {
  const payload: Record<string, string> = { ...files };
  for (const [name, text] of Object.entries({ ...HAND, ...hand })) if (text !== null) payload[name] = text;
  return runSh(`${box.dir}/home/potion-siege-ci-deploy.sh`, { bin: `${box.dir}/bin`, home: `${box.dir}/home`, stdin: tarGz(payload) });
}

const NEW = { 'collector.mjs': 'v2', 'saveVault.mjs': 'vault' };

// Each test runs the script under sh a few times; with the machine busy (several checks at once on
// Windows) one run can take tens of seconds, so these get more than the 30 s default.
describe.skipIf(!sh)('the deploy script on the box', { timeout: 180_000 }, () => {
  it('puts the new modules in place, keeps the old ones in .prev, rebuilds the collector alone and lists what the box holds', () => {
    const r = deploy({ ...NEW, 'README.md': 'not a module', 'evil.sh': 'rm -rf /' });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(read('home/potion-siege/collector.mjs')).toBe('v2');
    expect(read('home/potion-siege/saveVault.mjs')).toBe('vault');
    expect(exists('home/potion-siege/gone.mjs')).toBe(false);
    expect(exists('home/potion-siege/README.md')).toBe(false);
    expect(exists('home/potion-siege/evil.sh')).toBe(false);
    expect(read('home/potion-siege/.prev/collector.mjs')).toBe('v1');
    expect(read('home/potion-siege/.prev/gone.mjs')).toBe('old');
    expect(exists('home/potion-siege/.next')).toBe(false);
    const calls = read('home/state/calls');
    expect(calls).toContain('compose up -d --build --no-deps collector');
    expect(calls).toContain('compose up -d --no-deps tunnel backup');
    expect(calls).not.toContain('force-recreate');
    for (const [name, text] of Object.entries({ ...NEW, ...HAND })) expect(r.stdout).toContain(`box-sha256 ${sha(text)} ${name}\n`);
    expect(r.stdout).not.toContain('README.md');
  });

  it('restarts nothing when the same modules come again, and still lists them', () => {
    expect(deploy(NEW).status).toBe(0);
    const before = read('home/state/calls');
    const r = deploy(NEW);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('unchanged');
    expect(r.stdout).toContain(`box-sha256 ${sha('v2')} collector.mjs\n`);
    expect(read('home/state/calls').replace(before, '')).not.toContain('compose');
  });

  it('touches nothing when a hand-installed file differs from the payload, naming each', () => {
    touch('home/potion-siege/Dockerfile', `${dockerfile}RUN evil\n`);
    let r = deploy(NEW, { 'ci-deploy.sh': `${HAND['ci-deploy.sh']}# newer\n` });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('install by hand first, then rerun the job');
    expect(r.stderr).toMatch(/: Dockerfile ci-deploy\.sh, aborting/);
    expect(r.stderr).toContain(`Dockerfile: installed ${sha(`${lf(dockerfile)}RUN evil\n`)}, this commit's ${sha(HAND.Dockerfile)}`);
    expect(r.stdout).not.toContain('box-sha256');
    expect(read('home/potion-siege/collector.mjs')).toBe('v1');
    expect(exists('home/state/calls')).toBe(false);
    r = deploy(NEW, { 'docker-compose.yml': null });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('payload has no docker-compose.yml');
  });

  it('puts the collector before back when the new one does not come up healthy', () => {
    expect(deploy(NEW).status).toBe(0);
    const r = deploy({ 'collector.mjs': 'BROKEN', 'leaderboard.mjs': 'board' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('putting back the one before');
    expect(r.stderr).toContain('the collector before is back, healthy');
    expect(read('home/potion-siege/collector.mjs')).toBe('v2');
    expect(read('home/potion-siege/saveVault.mjs')).toBe('vault');
    expect(exists('home/potion-siege/leaderboard.mjs')).toBe(false);
    expect(read('home/state/built')).toBe('v2');
    expect(read('home/state/ps-collector.health').trim()).toBe('healthy');
    // 30 health checks through Git Bash on a busy Windows box take a while
  }, 120_000);

  it('puts the collector before back when its image lacks a module sent, as the old Dockerfile did on 2026-12-04', () => {
    touch('home/state/old-dockerfile', '');
    const r = deploy({ ...NEW, 'cgToken.mjs': 'token' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('its image lacks the modules sent');
    expect(r.stderr).toContain('the collector before is back, healthy');
    expect(read('home/potion-siege/collector.mjs')).toBe('v1');
    expect(exists('home/potion-siege/cgToken.mjs')).toBe(false);
    expect(r.stdout).not.toContain('box-sha256');
  }, 120_000);

  it('leaves the live modules and the last .prev as they were when the new ones cannot be laid out', () => {
    expect(deploy(NEW).status).toBe(0);
    const calls = read('home/state/calls');
    // a full disk, say: copying into .next fails
    const fullDisk = 'case "$*" in */.next/*) echo "cp: No space left on device" >&2; exit 1 ;; esac';
    writeScript(`${box.dir}/bin/cp`, `${fullDisk}\nPATH="\${PATH#*:}" exec cp "$@"`);
    const r = deploy({ 'collector.mjs': 'v3' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('No space left');
    expect(read('home/potion-siege/collector.mjs')).toBe('v2');
    expect(read('home/potion-siege/saveVault.mjs')).toBe('vault');
    expect(read('home/potion-siege/.prev/collector.mjs')).toBe('v1');
    expect(exists('home/potion-siege/.next')).toBe(false);
    expect(exists('home/potion-siege/.prev.new')).toBe(false);
    expect(read('home/state/calls').replace(calls, '')).not.toContain('compose');
  });

  it('refuses a payload without the collector, and takes only names it can trust', () => {
    let r = deploy({ 'saveVault.mjs': 'vault', 'sub.mjs.txt': 'x' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('payload has no collector.mjs');
    r = deploy({ ...NEW, 'bad-name.mjs': 'x', '.hidden.mjs': 'x' });
    expect(r.status).toBe(0);
    expect(exists('home/potion-siege/bad-name.mjs')).toBe(false);
    expect(exists('home/potion-siege/.hidden.mjs')).toBe(false);
  });
});
