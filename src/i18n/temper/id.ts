// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Tak sabaran: tak sabar menunggu lemparan berikutnya',
    ice: 'Pemalu dan tenang: berkedip pelan, sesekali menggigil',
    lightning: 'Hiperaktif: berkedut dan tak pernah diam',
    poison: 'Licik: melirik ke samping dan terkikik',
    wind: 'Ringan: melayang-layang dan berputar',
    arcane: 'Sombong: melayang di atas segalanya',
    light: 'Bangga: dada membusung, satu kedipan untukmu',
    metal: 'Berat dan mantap: entakan kaki dan anggukan',
    vine: 'Malas: bergoyang ditiup angin dan menguap',
  },
};
