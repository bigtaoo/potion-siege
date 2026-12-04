export function tempDir(name: string): { dir: string; drop: () => void };
export function hasSh(): boolean;
export function writeScript(path: string, body: string): void;
export function runSh(script: string, o: { bin: string; home: string; stdin: Uint8Array }): { status: number; stdout: string; stderr: string };
export function tarGz(files: Record<string, string>): Uint8Array;
export function startCollector(env: Record<string, string>): {
  ready: Promise<number>;
  /** The exit code once the process is gone. */
  exited: Promise<number>;
  output: () => string;
  alive: () => boolean;
  stop: () => Promise<void>;
};
