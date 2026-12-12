// After the first battle frame (boot.ts): the chunks the first battle's end and the first home
// screen want, fetched quietly so they are in before they are needed (resultLoad.ts and
// rewardFlow.ts wait for them, or do without, when they are not), and the note a failed fetch
// shows on a tap (view/netNote.ts), put up once.

import { onChunkFail } from '../core/lazyChunk';
import { installNetNote } from '../view/netNote';
import { resultCode } from './resultLoad';
import { showCode } from './rewardFlow';

let noted = false;

export function prefetchChunks(): void {
  if (!noted) installNetNote(onChunkFail);
  noted = true;
  void resultCode.load().catch(() => {});
  void showCode.load().catch(() => {});
}
