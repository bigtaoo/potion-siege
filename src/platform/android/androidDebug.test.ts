import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findHome } from '../../../scripts/androidDebug.mjs';

describe('findHome', () => {
  const dirs: string[] = [];
  const base = () => {
    const d = mkdtempSync(join(tmpdir(), 'ps-android-'));
    dirs.push(d);
    return d;
  };
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  it("takes the variable's folder when it exists", () => {
    const b = base();
    mkdirSync(join(b, 'jdk-21.0.1'));
    expect(findHome(b, b, 'jdk-21')).toBe(b);
  });

  it('else the newest matching folder under the base', () => {
    const b = base();
    for (const n of ['jdk-17.0.9', 'jdk-21.0.1', 'jdk-21.0.13', 'other']) mkdirSync(join(b, n));
    expect(findHome(join(b, 'missing'), b, 'jdk-21')).toBe(join(b, 'jdk-21.0.13'));
    expect(findHome(undefined, b, 'sdk')).toBeNull();
  });

  it('is null without the base', () => {
    expect(findHome('', join(base(), 'none'), 'sdk')).toBeNull();
  });
});
