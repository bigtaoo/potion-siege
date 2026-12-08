// The story's words in Vietnamese. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Ta là Merrick, nhà giả kim của lâu đài. Lỡ tay làm đổ một giọt thuốc sự sống, thế là cả kệ bình thuốc đều sống dậy!',
      b: 'Vua Bánh Răng trong tháp đồng hồ muốn cả thế gian chỉ chạy theo nhịp của hắn.',
      c: 'Quân đoàn Dây cót của hắn sẽ không dừng ở một đợt. Pha chế, trộn và giữ vững tường thành!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Kẻ địch mới',
      skip: 'Chạm để bỏ qua',
      line: {
        outskirts: 'Lính thiếc ùn ùn kéo ra từ cổng nhà máy.',
        snowfield: 'Ngoài đồng tuyết, một tháp đồng hồ đã học được cách đi.',
        railyard: 'Ở đây tàu chạy đúng giờ, và quân đội cũng vậy.',
        foundry: 'Nơi quân đoàn được rèn ra. Coi chừng những cái đe: chúng biết nhảy.',
        clocktower: 'Tháp của chính Vua Bánh Răng. Phá tan nhịp của hắn mãi mãi!',
      },
    },
    boss: {
      boss: 'Hết tốc lực! Tường thành sinh ra là để bị san phẳng.',
      clock: 'Tích, tắc. Thời gian của các ngươi đã hết.',
      tripod: 'Dưới chuông kính của ta, chẳng gì chạm được ta.',
      anvil: 'Búa và đe, còn các ngươi kẹt ở giữa!',
      gear: 'Vạn vật phải xoay theo nhịp của ta!',
    },
    trait: {
      grunt: 'Đi theo đàn: một mình thì yếu, đông thì nguy hiểm',
      runner: 'Nhanh: lao lên trước đám đông nhưng dễ vỡ',
      brute: 'Lì đòn: chậm, chịu đòn giỏi và đánh tường rất mạnh',
      boss: 'Hơi nước và giáp: không mánh khóe, chỉ nhiều máu và đòn đánh tường nặng',
    },
  },
};
