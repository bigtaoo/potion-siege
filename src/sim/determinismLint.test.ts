import { describe, expect, it } from 'vitest';

// Keeps the battle deterministic (after standing's determinismLint.test.ts): no call whose
// result can differ between JS engines or between runs, and nothing from the host. Comments
// and strings are blanked before scanning, so prose quoting a rule does not trip it. The
// allowlist carries a reason per entry and must stay minimal: an exception that stops being
// needed fails the test. Every non-test file under src/sim is scanned, so a new module cannot
// slip past it; the few setup rules that may use the host or pow are allowlisted by rule.

const BANNED: readonly { pattern: RegExp; why: string }[] = [
  { pattern: /\bMath\.random\s*\(/, why: 'use the battle Prng' },
  { pattern: /\bMath\.sqrt\s*\(/, why: 'use isqrt (math/fixed.ts)' },
  { pattern: /\bMath\.(?:sin|cos|tan|asin|acos|atan2?)\s*\(/, why: 'use sinB/cosB/atan2B (math/trig.ts)' },
  { pattern: /\bMath\.hypot\s*\(/, why: 'use dist (math/fixed.ts)' },
  { pattern: /\bMath\.(?:log2?|log10|exp|pow|cbrt)\s*\(/, why: 'transcendental: not bit-identical across engines' },
  { pattern: /\*\*/, why: 'exponentiation goes through pow: multiply instead' },
  { pattern: /\bDate\b|\bperformance\b|\bsetTimeout\b|\brequestAnimationFrame\b/, why: 'clocks: the battle advances on ticks' },
  { pattern: /\bwindow\b|\bdocument\b|\bnavigator\b/, why: 'browser: the battle knows nothing of the host' },
];

const ALLOWED: readonly { file: string; pattern: RegExp; why: string }[] = [
  { file: 'math/fixed.ts', pattern: /\bMath\.sqrt\s*\(/, why: 'first guess of isqrt, corrected to the exact integer root' },
  { file: 'battleSetup.ts', pattern: /\*\*/, why: 'stage hit points: worked out before the battle, the replay records the setup' },
  { file: 'roster.ts', pattern: /\*\*/, why: 'potion upgrade prices, outside the battle' },
  { file: 'economy.ts', pattern: /\*\*/, why: 'workshop prices, outside the battle' },
  { file: 'daily.ts', pattern: /\bDate\b/, why: "the day's key picks the daily before the battle, the replay records its setup" },
  { file: 'challenge.ts', pattern: /\bDate\b/, why: "the challenge's day and the countdown to the next one, outside the battle" },
  { file: 'calendar.ts', pattern: /\bDate\b/, why: "the device's day as the saves key it (dateOf), outside the battle" },
];

/** Modules from outside src/sim the sim may import, each with a reason: dependency-free, imported
 *  only from the file named (as `spec`; `path` from this test), and scanned for banned calls like the sim's own. */
const SHARED: readonly { file: string; spec: string; path: string; why: string }[] = [
  {
    file: 'remote.ts',
    spec: '../../server/remoteKeys.mjs',
    path: '../../server/remoteKeys.mjs',
    why: "the remote config's rules, one copy for the server, the signing script and the game",
  },
  {
    file: 'live/events.ts',
    spec: '../../../server/eventKeys.mjs',
    path: '../../server/eventKeys.mjs',
    why: "the limited-time events' rules, one copy for the server, the signing script and the live chunk",
  },
];
const sharedText = import.meta.glob<string>(['../../server/remoteKeys.mjs', '../../server/eventKeys.mjs'], { query: '?raw', import: 'default', eager: true });

/** Blanks comments and string literals, keeping line breaks so line numbers stay true. */
export function strip(src: string): string {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && n === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) out += src[i++] === '\n' ? '\n' : ' ';
      i++;
    } else if (c === "'" || c === '"' || c === '`') {
      out += c;
      for (i++; i < src.length && src[i] !== c; i++) {
        if (src[i] === '\\') i++;
        out += src[i] === '\n' ? '\n' : ' ';
      }
      out += c;
    } else out += c;
  }
  return out;
}

const sources = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });
const files = Object.entries(sources)
  .map(([path, text]) => ({ rel: path.slice(2), text }))
  .filter((f) => !f.rel.endsWith('.test.ts'))
  .map((f) => ({ ...f, code: strip(f.text) }));

/** Whether `spec`, imported by the sim file `rel`, stays inside src/sim (a sub-folder may step up). */
function inSim(rel: string, spec: string): boolean {
  const depth = rel.split('/').length - 1;
  const ups = /^(\.\.\/)*/.exec(spec)![0].length / 3;
  if (spec.startsWith('./')) return true;
  return ups > 0 && (ups <= depth || (ups === depth + 1 && spec.slice(ups * 3).startsWith('sim/')));
}

describe('determinism lint', () => {
  it('scans every sim source, tests aside', () => {
    const rels = files.map((f) => f.rel);
    for (const f of ['battle.ts', 'waves.ts', 'skills.ts', 'horde.ts', 'fixedMods.ts', 'rng.ts', 'math/fixed.ts', 'math/trig.ts']) expect(rels).toContain(f);
  });

  it('finds no banned call outside the allowlist', () => {
    const found: string[] = [];
    for (const f of files) {
      f.code.split('\n').forEach((line, i) => {
        for (const b of BANNED) {
          if (!b.pattern.test(line)) continue;
          if (ALLOWED.some((a) => a.file === f.rel && a.pattern.test(line))) continue;
          found.push(`${f.rel}:${i + 1} ${line.trim()}  (${b.why})`);
        }
      });
    }
    expect(found).toEqual([]);
  });

  it('imports nothing from outside the sim (no Pixi, no view code)', () => {
    const outside = files.flatMap((f) =>
      [...f.text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((m) => !inSim(f.rel, m) && !SHARED.some((s) => s.file === f.rel && s.spec === m))
        .map((m) => `${f.rel}: ${m}`),
    );
    expect(outside).toEqual([]);
  });

  it('lets in only shared modules that import nothing, call nothing banned and are still used', () => {
    for (const s of SHARED) {
      expect(files.find((f) => f.rel === s.file)?.text).toContain(`'${s.spec}'`);
      const code = strip(sharedText[s.path] ?? '');
      expect(code.length).toBeGreaterThan(0);
      expect(code).not.toMatch(/^\s*import\b|\bimport\(|\brequire\(/m);
      for (const b of BANNED) expect(code, `${s.spec}: ${b.why}`).not.toMatch(b.pattern);
    }
  });

  it('keeps every allowlist entry in use', () => {
    for (const a of ALLOWED) expect(files.find((f) => f.rel === a.file)?.code).toMatch(a.pattern);
  });

  it('strips comments and strings but keeps code', () => {
    expect(strip("a(); // Math.random()\nb('Math.sqrt(')")).toBe("a(); \nb('          ')");
  });
});
