import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { bundleBudget, gzipBudgetKB, gzipKB, MAIN_GZIP_BUDGET_KB, mainChunk, overBudget } from '../../scripts/bundleBudget.mjs';

// The main chunk's gzip budget (scripts/bundleBudget.mjs): every build fails past it.

type Hook = (this: { error: (m: string) => never }, ...args: unknown[]) => void;
const hook = (plugin: object, name: string) => (plugin as Record<string, Hook>)[name];
const ctx = { error: (m: string): never => { throw new Error(m); } };
const chunk = (code: string, isEntry = true) => ({ type: 'chunk', isEntry, fileName: isEntry ? 'assets/index-1.js' : 'assets/lazy-2.js', code });

describe('gzipBudgetKB', () => {
  it('is 310 KB unless PS_GZIP_BUDGET_KB names a smaller positive number', () => {
    expect(MAIN_GZIP_BUDGET_KB).toBe(310);
    expect(gzipBudgetKB({})).toBe(310);
    expect(gzipBudgetKB({ PS_GZIP_BUDGET_KB: '100' })).toBe(100);
    expect(gzipBudgetKB({ PS_GZIP_BUDGET_KB: 'lots' })).toBe(310);
    expect(gzipBudgetKB({ PS_GZIP_BUDGET_KB: '0' })).toBe(310);
    expect(gzipBudgetKB({ PS_GZIP_BUDGET_KB: '400' })).toBe(310);
  });

  it("reads the process's environment by default", () => {
    vi.stubEnv('PS_GZIP_BUDGET_KB', '42');
    expect(gzipBudgetKB()).toBe(42);
    vi.unstubAllEnvs();
  });
});

describe('sizes', () => {
  it('counts gzipped bytes in KB of 1000', () => {
    const noise = randomBytes(30_000).toString('hex');
    expect(gzipKB(noise)).toBeGreaterThan(30);
    expect(gzipKB('a'.repeat(100_000))).toBeLessThan(1);
  });

  it('measures the entry chunk only', () => {
    expect(mainChunk({ a: chunk('x', false), b: { type: 'asset', fileName: 'a.png' } })).toBeNull();
    expect(mainChunk({ a: chunk('x', false), b: chunk('y') })?.file).toBe('assets/index-1.js');
  });

  it('names the file, its size and the budget when over', () => {
    expect(overBudget(null, 1)).toBe('');
    expect(overBudget({ file: 'a.js', kb: 310 }, 310)).toBe('');
    expect(overBudget({ file: 'a.js', kb: 325.63 }, 310)).toBe('a.js is 325.6 KB gzipped, over the 310 KB budget (scripts/bundleBudget.mjs)');
  });
});

describe('bundleBudget', () => {
  const logger = { info: vi.fn(), warn: vi.fn() };
  const run = (budget: number, bundle: object, build?: object) => {
    const p = bundleBudget(budget);
    logger.info.mockClear();
    logger.warn.mockClear();
    hook(p, 'configResolved').call(ctx, { logger, build });
    hook(p, 'generateBundle').call(ctx, {}, bundle);
    return logger.info;
  };
  const padded = () => `const a = 1;\nglobalThis.pad = "${randomBytes(20_000).toString('base64')}";`;

  it('lets a build under budget through and reports the size', () => {
    const info = run(10, { a: chunk('const a = 1;') });
    expect(info).toHaveBeenCalledWith(expect.stringMatching(/^assets\/index-1\.js: 0\.\d KB gzipped of a 10 KB budget$/));
  });

  it('fails a build whose main chunk was made bigger than the budget', () => {
    expect(() => run(10, { a: chunk(padded()) })).toThrow(/assets\/index-1\.js is 2\d\.\d KB gzipped, over the 10 KB budget/);
    expect(() => run(10, { a: chunk(padded()) }, { minify: 'esbuild' })).toThrow(/over the 10 KB budget/);
  });

  it('only warns for an unminified build (the framecost dev build)', () => {
    expect(run(10, { a: chunk(padded()) }, { minify: false })).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(expect.stringMatching(/over the 10 KB budget .*; not held to it, the build is unminified$/));
  });

  it('says nothing for a bundle without an entry chunk', () => {
    expect(run(10, { a: chunk('x', false) })).not.toHaveBeenCalled();
    expect(bundleBudget().apply).toBe('build');
  });
});
