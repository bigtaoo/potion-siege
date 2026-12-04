// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Quà chào mừng: mỗi ngày chơi một phần, tổng cộng 7',
    upgrade: 'Dùng pha lê nâng cấp bình thuốc: đánh mạnh hơn',
    toBattle1: 'Thử màn {n} với bình thuốc mạnh hơn!',
    toBattle: 'Tiến lên màn {n}!',
    login: 'Vào mỗi ngày: ngày 7 có quà lớn',
    tasks: 'Làm nhiệm vụ ngày để nhận pha lê',
    workshop: 'Nâng cấp xưởng giúp mọi bình thuốc',
    codex: 'Thành tựu luôn cho thêm pha lê',
    shop: 'Cửa hàng tặng rương miễn phí mỗi ngày',
    challenge: 'Thử thách ngày: luật đặc biệt, thưởng lớn hơn',
    skip: 'Bỏ qua',
    upgrade2: 'Nâng cấp một lần để có kỹ năng mới',
    stars: 'Tường còn 50%: 2 sao, 80%: 3 sao. Sao dùng để mở rương',
    pickTip: 'Lựa chọn đề xuất hợp nhất với bình thuốc của bạn',
    lineup: 'Thuốc mới: chạm để đưa vào đội hình',
    chapterChest: 'Qua chương: mở rương chương',
    starChest: 'Sao đã đầy một rương: mở nó ra',
    endless: 'Chế độ vô tận đã mở: bạn trụ được mấy đợt?',
    hard: 'Chế độ khó đã mở: màn khó hơn, thêm sao',
    sieve: 'Rây Pha Lê: thêm pha lê mỗi trận',
    castTip: 'Kéo chỉ huy vào đám đông để tự nhắm phép',
    flyerTip: 'Lửa và sét gây sát thương mạnh nhất lên kẻ bay, từ màn 10 có thêm gió',
    speedTip: 'Đã thắng màn này: chạm ×1 để chạy 1,5×',
  },
  tutorial: {
    step: 'Hướng dẫn {n}/{total}',
    skip: 'Bỏ qua',
    skipSure: 'Chắc chưa? Chạm lần nữa',
    summon: 'Chạm Triệu hồi để pha một bình thuốc',
    merge: 'Hai bình giống nhau! Kéo bình này vào bình kia để trộn thành một bình mạnh hơn',
    more: 'Chưa có cặp giống nhau: chạm Triệu hồi thêm một bình',
    upgrade: 'Đủ vàng để nâng cấp: chạm Nâng cấp để học kỹ năng',
    pick: 'Chọn một trong ba thẻ kỹ năng. Kỹ năng có hiệu lực cả trận, chọn lại kỹ năng đó sẽ tăng cấp nó',
  },
};
