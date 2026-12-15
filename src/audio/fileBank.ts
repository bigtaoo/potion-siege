// Fetches and decodes the sound files (audioFiles.ts), the most wanted first, a few at a time.
// Nothing is fetched before open() (game_ready); an effect's bytes come in before the audio
// context exists (fileAudio.ts holds the loops back until it does) and are decoded once it does
// (the first tap). A loop's bytes are kept, so a loop let go to save
// memory decodes again without another fetch. A file that fails is given up: the engine then
// synthesizes it where it may, or leaves it silent.

export type FileKey = `sfx:${string}` | `music:${string}`;

/** At most this many fetches at once. */
export const FETCH_MAX = 4;

export class FileBank {
  private opened = false;
  private ctx: BaseAudioContext | null = null;
  private out = 0;
  /** Fetched or on the way. */
  private readonly asked = new Set<FileKey>();
  private readonly bytes = new Map<FileKey, ArrayBuffer>();
  private readonly decoding = new Set<FileKey>();
  private readonly failed = new Set<FileKey>();

  constructor(
    /** The files wanted now, most wanted first, leaving out those already decoded and held. */
    private readonly wants: () => readonly FileKey[],
    /** The url a key is served at. */
    private readonly url: (key: FileKey) => string,
    private readonly got: (key: FileKey, buf: AudioBuffer) => void,
    /** A file was given up. */
    private readonly lost: (key: FileKey) => void,
  ) {}

  /** game_ready has gone out: fetching may start. */
  open(): void {
    this.opened = true;
    this.kick();
  }

  /** The context exists: what is in can be decoded. */
  attach(ctx: BaseAudioContext): void {
    this.ctx = ctx;
    this.kick();
  }

  /** The file failed (it is synthesized or silent from now on). */
  gaveUp(key: FileKey): boolean {
    return this.failed.has(key);
  }

  /** Something new may be wanted: decode what is in, fetch what is not, up to FETCH_MAX at once. */
  kick(): void {
    if (!this.opened) return;
    for (const key of this.wants()) {
      if (this.failed.has(key) || this.decoding.has(key)) continue;
      const data = this.bytes.get(key);
      if (data) {
        if (this.ctx) this.decode(this.ctx, key, data);
      } else if (!this.asked.has(key) && this.out < FETCH_MAX) {
        this.fetch(key);
      }
    }
  }

  private fetch(key: FileKey): void {
    this.asked.add(key);
    this.out++;
    let req: Promise<Response>;
    try {
      req = fetch(this.url(key));
    } catch {
      req = Promise.reject(new Error('fetch'));
    }
    req
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(
        (data) => {
          this.out--;
          this.bytes.set(key, data);
          this.kick();
        },
        () => {
          this.out--;
          this.fail(key);
        },
      );
  }

  /** Decodes a copy (decoding takes the bytes it is given); an effect's bytes go once decoded. */
  private decode(ctx: BaseAudioContext, key: FileKey, data: ArrayBuffer): void {
    this.decoding.add(key);
    let job: Promise<AudioBuffer>;
    try {
      job = ctx.decodeAudioData(data.slice(0));
    } catch {
      job = Promise.reject(new Error('decode'));
    }
    job.then(
      (buf) => {
        this.decoding.delete(key);
        if (key.startsWith('sfx:')) this.bytes.delete(key);
        this.got(key, buf);
        this.kick();
      },
      () => {
        this.decoding.delete(key);
        this.fail(key);
      },
    );
  }

  private fail(key: FileKey): void {
    this.failed.add(key);
    this.bytes.delete(key);
    this.lost(key);
    this.kick();
  }
}
