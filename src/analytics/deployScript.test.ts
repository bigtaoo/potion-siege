// server/ci-deploy.sh run for real under `sh`, with a stand-in `docker` that keeps the containers'
// state in files: the new modules replace the old ones, only the collector is rebuilt, and a
// collector that does not come up healthy is replaced by the one before.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasSh, runSh, tarGz, tempDir, writeScript } from './realProcess.mjs';
import dockerfile from '../../server/Dockerfile?raw';
import compose from '../../server/docker-compose.yml?raw';
import deployScript from '../../server/ci-deploy.sh?raw';

// docker as far as the script uses it: inspect reads state files, `compose up` writes them.
// A collector.mjs that says BROKEN never turns healthy.
const DOCKER = `
s="$HOME/state"; mkdir -p "$s"
echo "$*" >> "$s/calls"
case "$1" in
  inspect)
    case "$3" in *Health*) cat "$s/$4.health" 2>/dev/null ;; *) cat "$s/$4.status" 2>/dev/null ;; esac ;;
  compose)
    case "$*" in
      *" collector")
        if grep -q BROKEN collector.mjs; then echo unhealthy > "$s/ps-collector.health"
        else echo healthy > "$s/ps-collector.health"; fi
        cat collector.mjs > "$s/built" ;;
      *" tunnel backup")
        echo running > "$s/ps-tunnel.status"; echo running > "$s/ps-backup.status" ;;
    esac ;;
esac
exit 0
`;

let box: { dir: string; drop: () => void };
let read: (path: string) => string;
let exists: (path: string) => boolean;

const sh = hasSh();

beforeEach(async () => {
  const fs = await import('node:fs' as string);
  box = tempDir('deploy');
  read = (p) => fs.readFileSync(`${box.dir}/${p}`, 'utf8');
  exists = (p) => fs.existsSync(`${box.dir}/${p}`);
  const home = (p: string, text: string): void => {
    fs.mkdirSync(`${box.dir}/home/potion-siege`, { recursive: true });
    fs.writeFileSync(`${box.dir}/home/${p}`, text.replace(/\r\n/g, '\n'));
  };
  home('potion-siege/Dockerfile', dockerfile);
  home('potion-siege/docker-compose.yml', compose);
  home('potion-siege/.env', 'PS_TUNNEL_TOKEN=abc\n');
  home('potion-siege/collector.mjs', 'v1');
  home('potion-siege/gone.mjs', 'old');
  home('ci-deploy.sh', deployScript);
  writeScript(`${box.dir}/bin/docker`, DOCKER);
  writeScript(`${box.dir}/bin/sleep`, 'exit 0');
});

afterEach(() => box.drop());

function deploy(files: Record<string, string>) {
  return runSh(`${box.dir}/home/ci-deploy.sh`, { bin: `${box.dir}/bin`, home: `${box.dir}/home`, stdin: tarGz(files) });
}

const NEW = { 'collector.mjs': 'v2', 'saveVault.mjs': 'vault' };

describe.skipIf(!sh)('the deploy script on the box', () => {
  it('puts the new modules in place, keeps the old ones in .prev and rebuilds the collector alone', () => {
    const r = deploy({ ...NEW, 'README.md': 'not a module', 'Dockerfile': 'FROM evil' });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(read('home/potion-siege/collector.mjs')).toBe('v2');
    expect(read('home/potion-siege/saveVault.mjs')).toBe('vault');
    expect(exists('home/potion-siege/gone.mjs')).toBe(false);
    expect(exists('home/potion-siege/README.md')).toBe(false);
    expect(read('home/potion-siege/Dockerfile')).not.toContain('evil');
    expect(read('home/potion-siege/.prev/collector.mjs')).toBe('v1');
    expect(read('home/potion-siege/.prev/gone.mjs')).toBe('old');
    expect(exists('home/potion-siege/.next')).toBe(false);
    const calls = read('home/state/calls');
    expect(calls).toContain('compose up -d --build --no-deps collector');
    expect(calls).toContain('compose up -d --no-recreate tunnel backup');
    expect(calls).not.toContain('force-recreate');
  });

  it('restarts nothing when the same modules come again', () => {
    expect(deploy(NEW).status).toBe(0);
    const before = read('home/state/calls');
    const r = deploy(NEW);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('unchanged');
    expect(read('home/state/calls').replace(before, '')).not.toContain('compose');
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

  it('refuses a payload without the collector, and a Dockerfile not installed by hand', async () => {
    let r = deploy({ 'saveVault.mjs': 'vault', 'sub.mjs.txt': 'x' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('payload has no collector.mjs');
    const fs = await import('node:fs' as string);
    fs.appendFileSync(`${box.dir}/home/potion-siege/Dockerfile`, 'RUN evil\n');
    r = deploy(NEW);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('is not the one installed by hand');
    expect(read('home/potion-siege/collector.mjs')).toBe('v1');
    expect(exists('home/state/calls')).toBe(false);
  });

  it('takes only names it can trust', () => {
    const r = deploy({ ...NEW, 'bad-name.mjs': 'x', '.hidden.mjs': 'x' });
    expect(r.status).toBe(0);
    expect(exists('home/potion-siege/bad-name.mjs')).toBe(false);
    expect(exists('home/potion-siege/.hidden.mjs')).toBe(false);
  });
});
