import { describe, expect, it, vi } from 'vitest';
import { MOVES, SCREENS, ScreenFlow, type Screen } from './screen';

/** A flow standing on `at`, and the calls its `enter` got. */
function flowAt(at: Screen) {
  const enter = vi.fn();
  const flow = new ScreenFlow(enter);
  flow['at'] = at;
  return { flow, enter };
}

const pairs = SCREENS.flatMap((from) => SCREENS.map((to) => [from, to] as const));
const legal = pairs.filter(([from, to]) => MOVES[from].includes(to));
const illegal = pairs.filter(([from, to]) => !MOVES[from].includes(to));

describe('the screen flow', () => {
  it('starts on boot', () => {
    const flow = new ScreenFlow(() => undefined);
    expect(flow.is('boot')).toBe(true);
    expect(flow.home).toBe(false);
  });

  it('has a row for every screen, naming only screens', () => {
    expect(Object.keys(MOVES).sort()).toEqual([...SCREENS].sort());
    for (const to of Object.values(MOVES).flat()) expect(SCREENS).toContain(to);
  });

  it.each(legal)('goes from %s to %s', (from, to) => {
    const { flow, enter } = flowAt(from);
    enter.mockImplementation(() => expect(flow.is(to), 'the new screen is set when enter runs').toBe(true));
    flow.go(to);
    expect(flow.is(to)).toBe(true);
    expect(enter).toHaveBeenCalledTimes(1);
  });

  it.each(illegal)('refuses to go from %s to %s', (from, to) => {
    const { flow, enter } = flowAt(from);
    expect(() => flow.go(to)).toThrow(`screen: ${from} -> ${to}`);
    expect(flow.is(from)).toBe(true);
    expect(enter).not.toHaveBeenCalled();
  });

  it('reaches the home screen from every screen, and every screen from boot', () => {
    for (const from of SCREENS) expect(MOVES[from]).toContain('home');
    const seen = new Set<Screen>(['boot']);
    const todo: Screen[] = ['boot'];
    while (todo.length) {
      for (const to of MOVES[todo.pop()!]) {
        if (seen.has(to)) continue;
        seen.add(to);
        todo.push(to);
      }
    }
    expect([...seen].sort()).toEqual([...SCREENS].sort());
  });

  it('says which screen it is on, the home screen with a panel or without', () => {
    const { flow } = flowAt('panel');
    expect(flow.is('panel')).toBe(true);
    expect(flow.is('home', 'panel')).toBe(true);
    expect(flow.is('battle', 'paused')).toBe(false);
    expect(flow.home).toBe(true);
    flow.go('home');
    expect(flow.home).toBe(true);
    flow.go('battle');
    expect(flow.home).toBe(false);
  });
});
