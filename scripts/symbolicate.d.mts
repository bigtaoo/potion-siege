// Types for symbolicate.mjs, for the tests.
import type { Original } from './sourceMapLookup.mjs';

export interface Target {
  name: string;
  dir: string;
  info: { build?: string; target?: string; entry?: string; maps?: number };
}
export function targetsOf(buildDir: string): Target[];
export function mapFor(target: Target, file: string): string | null;
export function lookup(targets: Target[], text: string): { target: string; map: string; at: Original | null }[];
export function artifactOf(name: string, folder: string): boolean;
export function mergeArtifacts(fromDir: string, build: string, buildDir: string): string[];
export function main(argv: string[], opts?: { root?: string; fetch?: (build: string, dir: string) => boolean }): number;
