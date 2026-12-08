// Types for sourceMaps.mjs, for the tests.
import type { Plugin } from 'vite';

export const MAPS_ROOT: string;
export function buildFolder(build: string): string;
export function iosTarget(bundle?: string): string;
export function mapsDir(root: string, build: string, target: string): string;
export function moveMaps(outDir: string, files: string[], dest: string, info: Record<string, unknown>): number;
export function entryChunk(bundle: Record<string, unknown>): string;
export function keepMaps(target: string, build?: string): Plugin;
