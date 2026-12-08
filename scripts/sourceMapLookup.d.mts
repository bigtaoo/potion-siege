// Types for sourceMapLookup.mjs, for the tests.

export type Segment = number[];
export interface RawMap {
  version?: number;
  sources: string[];
  sourceRoot?: string;
  sourcesContent?: (string | null)[];
  names?: string[];
  mappings: string;
}
export interface Original {
  source: string;
  line: number;
  col: number;
  name: string | null;
  code: string | null;
}
export function decodeVlq(segment: string): number[];
export function decodeMappings(mappings: string): Segment[][];
export function cleanSource(source: string, sourceRoot?: string): string;
export function originalPosition(map: RawMap, line: number, col: number, decoded?: Segment[][]): Original | null;
export function parsePosition(text: string): { file: string; line: number; col: number } | null;
