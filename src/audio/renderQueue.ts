// Renders the synthesized sounds one job at a time, the most wanted first: a worker does it off
// the page's thread and stays only while there is work; without one (or when it fails) the jobs
// run here, one per task. The queue asks `next` for the job to do each time one finishes, so a
// loop wanted later jumps ahead of the ones only rendered in case.

import type { RenderDone, RenderJob } from './render.worker';

export class RenderQueue {
  private worker: Worker | null = null;
  /** The job out at the worker (or on a timer here). */
  private busy: RenderJob | null = null;
  /** Workers failed or are blocked: everything runs here from now on. */
  private here = false;

  constructor(
    /** The next job to do, or null when there is nothing left. */
    private readonly next: () => RenderJob | null,
    private readonly done: (d: RenderDone) => void,
  ) {}

  /** Something new may be wanted: start on it if idle. */
  kick(): void {
    if (this.busy) return;
    const j = this.next();
    if (!j) {
      this.worker?.terminate();
      this.worker = null;
      return;
    }
    this.busy = j;
    const w = this.here ? null : this.open();
    if (w) w.postMessage(j);
    else this.runHere(j);
  }

  private open(): Worker | null {
    if (this.worker) return this.worker;
    let w: Worker;
    try {
      w = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      this.here = true;
      return null;
    }
    w.onmessage = (e: MessageEvent<RenderDone>) => this.finish(e.data);
    w.onerror = () => {
      w.terminate();
      this.worker = null;
      this.here = true;
      // the job it had goes to this thread
      const j = this.busy;
      if (j) this.runHere(j);
    };
    this.worker = w;
    return w;
  }

  /** One job on this thread, on a task of its own. The recipes load only now (the worker has its
   *  own copy), which keeps them out of the page's first chunk; a chunk that fails to load drops
   *  the job, and the next want asks for it again. */
  private runHere(j: RenderJob): void {
    setTimeout(() => {
      const job =
        j.kind === 'sfx' ? import('./sfx').then((m) => m.renderSfx(j.id, j.sr)) : import('./music').then((m) => m.renderMusic(j.id, j.sr));
      job.then(
        (data) => this.finish({ ...j, data } as RenderDone),
        () => {
          this.busy = null;
        },
      );
    }, 0);
  }

  private finish(d: RenderDone): void {
    this.busy = null;
    this.done(d);
    this.kick();
  }
}
