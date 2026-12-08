// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'せっかち：次の投げが待ちきれない',
    ice: '内気でおだやか：ゆっくりまばたき、ときどき震える',
    lightning: '落ち着きがない：ピクピク動いてじっとしない',
    poison: 'ずる賢い：横目でニヤリ',
    wind: 'ふわふわ：ただよってくるくる回る',
    arcane: '得意げ：すべての上に浮かぶ',
    light: '誇り高い：胸を張って、きみにウインク',
    metal: 'どっしり：足踏みしてうなずく',
    vine: 'のんびり：風にゆれてあくび',
  },
};
