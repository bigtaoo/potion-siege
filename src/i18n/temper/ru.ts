// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Нетерпеливое: не может дождаться следующего броска',
    ice: 'Застенчивое и спокойное: медленно моргает, иногда дрожит',
    lightning: 'Неугомонное: дёргается и не сидит на месте',
    poison: 'Хитрое: косые взгляды и смешок',
    wind: 'Воздушное: парит и кружится',
    arcane: 'Самодовольное: парит над всеми',
    light: 'Гордое: грудь колесом, подмигивает тебе',
    metal: 'Тяжёлое и надёжное: топает и кивает',
    vine: 'Ленивое: качается на ветру и зевает',
  },
};
