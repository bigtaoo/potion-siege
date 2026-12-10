// Opening the live panels from the home screen: the chunk's words first (lang/<locale>.ts), then
// the panel in its own sheet over the home screen.

import { Sheet } from '../social/sheet';
import { openEventPanel, type EventPanel, type EventPanelHost } from './eventPanel';
import type { LiveHost } from './flow';
import { openPassPanel, type PassPanel } from './passPanel';
import { loadLiveText, lt } from './text';

/** The events panel, with the player's words loaded. */
export async function showEvents(h: EventPanelHost, onClose: () => void = () => {}, doc: Document = document): Promise<EventPanel> {
  await loadLiveText();
  return openEventPanel(h, new Sheet(lt('events'), onClose, doc));
}

/** The pass panel, with the player's words loaded. */
export async function showPass(h: LiveHost, onClose: () => void = () => {}, doc: Document = document): Promise<PassPanel> {
  await loadLiveText();
  return openPassPanel(h, new Sheet(lt('pass'), onClose, doc));
}
