import { describe, expect, it } from 'vitest';

// Which top-level folder of src/ may import which (after sim/determinismLint.test.ts): the battle
// and the shared bottom know nothing of the screens or the hosts above them. Every non-test file
// is scanned (static, re-export and dynamic imports); a folder new to src/ fails until it has a
// row. `import type` edges are listed apart, as they leave nothing in the bundle and make no load
// order. The exceptions carry a reason each and must stay used: one that stops being needed fails.

type Layer =
  | 'core' | 'sim' | 'i18n' | 'audio' | 'analytics' | 'board' | 'save' | 'platform' | 'remote' | 'view' | 'game' | 'social' | 'live' | 'shop' | 'entry';

/** What each folder may import, besides itself. The entry files (app.ts, boot.ts, main*.ts) wire all. */
const MAY: Record<Layer, { value: readonly Layer[]; type?: readonly Layer[] }> = {
  core: { value: [] },
  sim: { value: ['core'] },
  i18n: { value: ['core'] },
  audio: { value: ['core', 'sim'] },
  analytics: { value: ['core', 'sim'], type: ['platform'] },
  board: { value: ['core', 'sim'], type: ['platform'] },
  save: { value: ['core', 'sim'], type: ['platform'] },
  platform: { value: ['core', 'sim', 'save', 'board', 'analytics'] },
  remote: { value: ['core', 'sim'], type: ['analytics', 'platform'] },
  view: { value: ['core', 'sim', 'i18n', 'audio', 'board'], type: ['platform'] },
  game: { value: ['core', 'sim', 'i18n', 'audio', 'analytics', 'board', 'save', 'platform', 'view'], type: ['entry'] },
  social: { value: ['core', 'sim', 'i18n', 'audio', 'analytics', 'board', 'save', 'platform', 'view', 'game'], type: ['entry'] },
  live: { value: ['core', 'sim', 'i18n', 'audio', 'analytics', 'board', 'save', 'platform', 'remote', 'view', 'game', 'social', 'shop'], type: ['entry'] },
  shop: { value: ['core', 'sim', 'i18n', 'board'], type: ['platform', 'view', 'entry'] },
  entry: { value: ['core', 'sim', 'i18n', 'audio', 'analytics', 'board', 'save', 'platform', 'remote', 'view', 'game', 'social', 'live', 'shop'] },
};

/** Why a host's platform may load its payment adapter from the shop chunk. */
const HOST_PAY = 'payments load the adapter from the shop chunk; it imports only platform types';

const EXCEPTIONS: readonly { file: string; to: string; why: string }[] = [
  { file: 'save/saveKeeper.ts', to: 'platform/web', why: "the browser's own storage as the keeper's fallback; web.ts imports nothing from save" },
  { file: 'view/updatePrompt.ts', to: 'game/updateFlow', why: "the panel steps the update's state machine; updateFlow.ts imports only platform types" },
  { file: 'game/flowHelpers.ts', to: 'app', why: 'test helper: builds the real Game for the app-flow tests' },
  { file: 'game/homeScreen.ts', to: 'social/lazy', why: "the friends button and invite links load the social chunk; lazy.ts only import()s it" },
  { file: 'game/resultScreen.ts', to: 'social/lazy', why: "the share/duel strip loads the social chunk; lazy.ts only import()s it" },
  { file: 'game/homeScreen.ts', to: 'live/lazy', why: "the pass medal and event pill load the live chunk; lazy.ts only import()s it" },
  { file: 'game/homeScreen.ts', to: 'shop/lazy', why: "the shop tab and settle load the shop chunk; lazy.ts only import()s it" },
  { file: 'platform/playgama/PlaygamaPlatform.ts', to: 'shop/hosts/playgamaPay', why: HOST_PAY },
  { file: 'platform/yandex/YandexPlatform.ts', to: 'shop/hosts/yandexPay', why: HOST_PAY },
];

/** Non-test helpers that only tests import: they may reach anywhere, as tests do. */
const TEST_HELPERS = /(^|\/)(testWorld|testSaves|testNotifier|testSetup)\.ts$/;

const sources = new Map(
  Object.entries(
    import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts', '!../**/*.d.ts'], { query: '?raw', import: 'default', eager: true }),
  ).map(([path, text]) => [path.slice(3), text]),
);

function layerOf(file: string): Layer {
  const parts = file.split('/');
  if (parts.length === 1) return 'entry';
  if (!(parts[0] in MAY)) throw new Error(`src/${parts[0]}/ has no row in MAY (layers.test.ts)`);
  return parts[0] as Layer;
}

export interface Edge {
  file: string;
  to: string;
  type: boolean;
}

/** `spec` from `file`, both relative to src/; leaves a leading '..' when it climbs out. */
function resolve(file: string, spec: string): string {
  const out = file.split('/').slice(0, -1);
  for (const part of spec.split('/')) {
    if (part === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else out.push('..');
    } else if (part !== '.') out.push(part);
  }
  return out.join('/');
}

/** Imports of one file that land in src/, as paths from src/ (no extension). */
export function importsOf(file: string, src: string): Edge[] {
  const edges: Edge[] = [];
  const add = (spec: string, type: boolean) => {
    if (!spec.startsWith('.')) return;
    const to = resolve(file, spec);
    if (!to.startsWith('..')) edges.push({ file, to: to.replace(/\.ts$/, ''), type });
  };
  for (const m of src.matchAll(/^\s*(?:import|export)\s+(type\s+)?(?:[^'"]*?\sfrom\s+)?(['"])([^'"]+)\2/gm)) add(m[3], !!m[1]);
  for (const m of src.matchAll(/\bimport\(\s*(['"])([^'"]+)\1\s*\)/g)) add(m[2], false);
  return edges;
}

function targetLayer(to: string): Layer {
  const top = to.split('/')[0];
  if (to.includes('/') || top in MAY) return layerOf(to.includes('/') ? to : `${to}/index.ts`);
  return 'entry';
}

const files = [...sources.keys()];

function breaches(): string[] {
  const used = new Set<string>();
  const out: string[] = [];
  for (const file of files) {
    if (TEST_HELPERS.test(file)) continue;
    const from = layerOf(file);
    for (const e of importsOf(file, sources.get(file)!)) {
      const to = targetLayer(e.to);
      if (to === from) continue;
      const rule = MAY[from];
      if (rule.value.includes(to) || (e.type && rule.type?.includes(to))) continue;
      const ex = EXCEPTIONS.find((x) => x.file === file && x.to === e.to);
      if (ex) {
        used.add(`${ex.file}>${ex.to}`);
        continue;
      }
      out.push(`${file} -> ${e.to}${e.type ? ' (type)' : ''}: ${from} may not import ${to}`);
    }
  }
  for (const ex of EXCEPTIONS) if (!used.has(`${ex.file}>${ex.to}`)) out.push(`exception no longer needed: ${ex.file} -> ${ex.to}`);
  return out;
}

describe('layers', () => {
  it('every folder imports only the folders below it', () => {
    expect(breaches()).toEqual([]);
  });

  it('scans the whole tree', () => {
    expect(files.length).toBeGreaterThan(300);
    for (const l of ['core', 'sim', 'view', 'game', 'platform'] as const) expect(files.some((f) => layerOf(f) === l)).toBe(true);
  });

  it('reads static, type-only, re-export and dynamic imports, in either quote', () => {
    const src = [
      "import { a } from '../sim/meta';",
      "import type { B } from '../platform/types';",
      "export { c } from './kit';",
      "const later = () => import('./homeBuild');",
      "import 'pixi.js';",
      'import { d } from "../sim/rng";',
      'const soon = () => import("./codex");',
    ].join('\n');
    expect(importsOf('view/Home.ts', src)).toEqual([
      { file: 'view/Home.ts', to: 'sim/meta', type: false },
      { file: 'view/Home.ts', to: 'platform/types', type: true },
      { file: 'view/Home.ts', to: 'view/kit', type: false },
      { file: 'view/Home.ts', to: 'sim/rng', type: false },
      { file: 'view/Home.ts', to: 'view/homeBuild', type: false },
      { file: 'view/Home.ts', to: 'view/codex', type: false },
    ]);
  });

  it('would catch the battle reaching up', () => {
    const edges = importsOf('sim/battle.ts', "import { Hud } from '../view/Hud';");
    expect(edges.map((e) => targetLayer(e.to))).toEqual(['view']);
    expect(MAY.sim.value).not.toContain('view');
  });
});
