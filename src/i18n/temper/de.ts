// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Ungeduldig: kann den nächsten Wurf kaum erwarten',
    ice: 'Scheu und ruhig: blinzelt langsam, fröstelt ab und zu',
    lightning: 'Hibbelig: zuckt und hält nie still',
    poison: 'Gerissen: Seitenblicke und ein Kichern',
    wind: 'Luftig: schwebt umher und dreht sich',
    arcane: 'Selbstgefällig: schwebt über allem',
    light: 'Stolz: Brust raus, ein Zwinkern für dich',
    metal: 'Schwer und standfest: ein Stampfen, ein Nicken',
    vine: 'Faul: wiegt sich im Wind und gähnt',
  },
};
