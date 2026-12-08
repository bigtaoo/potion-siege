// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Nóng vội: nóng lòng chờ cú ném tiếp theo',
    ice: 'Nhút nhát và điềm tĩnh: chớp mắt chậm, thỉnh thoảng run lên',
    lightning: 'Hiếu động: giật giật, chẳng bao giờ ngồi yên',
    poison: 'Ranh mãnh: liếc xéo và cười khúc khích',
    wind: 'Bay bổng: lơ lửng và xoay vòng',
    arcane: 'Tự mãn: lơ lửng trên tất cả',
    light: 'Kiêu hãnh: ưỡn ngực, nháy mắt với bạn',
    metal: 'Nặng nề và vững chãi: dậm chân và gật đầu',
    vine: 'Lười biếng: đung đưa trong gió và ngáp',
  },
};
