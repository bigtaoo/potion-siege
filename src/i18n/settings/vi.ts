// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Đang bật chặn quảng cáo: không nhận được thưởng từ quảng cáo',
  tab: {
    elsewhere: 'Trò chơi đang mở ở một thẻ khác, tiến trình của bạn được lưu ở đó.',
    playHere: 'Chơi ở đây',
  },
  lang: { name: 'Tiếng Việt' },
  sound: { language: 'Ngôn ngữ', settings: 'Cài đặt', music: 'Nhạc', sfx: 'Âm thanh', shake: 'Giảm rung màn hình', haptics: 'Rung máy', hints: 'Gợi ý', hintsEarly: 'Luôn bật trong {n} trận đầu', on: 'BẬT', off: 'TẮT', privacy: 'Quyền riêng tư quảng cáo', policy: 'Chính sách bảo mật', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Điều khoản', imprint: 'Thông tin nhà phát hành' },
  rotate: 'Hãy xoay điện thoại dọc',
  privacy: {
    title: 'Thống kê chơi',
    ask: 'Chúng tôi có thể thống kê cách bạn chơi không? Trò chơi gửi dữ liệu ẩn danh (đợt đã đến, thời lượng trận, số lần trộn) kèm một ID ngẫu nhiên để cân bằng game. Không có tên, không có hồ sơ quảng cáo. Bạn có thể đổi trong Cài đặt bất cứ lúc nào.',
    allow: 'Cho phép',
    decline: 'Không, cảm ơn',
    setting: 'Chia sẻ dữ liệu',
    id: 'ID người chơi: {id}',
    noId: 'Chưa có ID người chơi: thiết bị này chưa gửi gì.',
    idHelp: 'Để xem hoặc xóa dữ liệu, hãy gửi ID này tới support@gamestao.com.',
    copy: 'Sao chép',
    copied: 'Đã chép',
    copyFailed: 'Không chép được',
  },
  update: {
    title: 'Có bản cập nhật',
    body: 'Phiên bản mới của trò chơi đã sẵn sàng. Tải về chỉ mất một lát, sau đó trò chơi sẽ khởi động lại.',
    version: 'Phiên bản {v}',
    now: 'Cập nhật',
    later: 'Để sau',
    downloading: 'Đang tải…',
    wait: 'Hãy giữ ứng dụng mở. Trò chơi tự khởi động lại khi tải xong.',
    percent: '{n}%',
    restarting: 'Đang khởi động lại…',
    failedTitle: 'Tải về thất bại',
    failed: 'Hãy kiểm tra kết nối và thử lại. Bạn vẫn có thể chơi phiên bản hiện tại.',
    retry: 'Thử lại',
    close: 'Đóng',
  },
};
