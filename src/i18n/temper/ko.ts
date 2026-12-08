// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: '성급함: 다음 투척을 못 기다려요',
    ice: '수줍고 차분함: 천천히 눈을 깜빡이고 가끔 떨어요',
    lightning: '산만함: 움찔거리며 가만히 있지 못해요',
    poison: '교활함: 곁눈질하며 킥킥 웃어요',
    wind: '가벼움: 둥실 떠다니며 빙글 돌아요',
    arcane: '거만함: 모든 것 위에 떠 있어요',
    light: '당당함: 가슴을 펴고 윙크해요',
    metal: '묵직함: 쿵 하고 밟고 고개를 끄덕여요',
    vine: '느긋함: 바람에 흔들리며 하품해요',
  },
};
