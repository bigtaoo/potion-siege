// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/vi';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Pha lê',
  stage: 'Màn {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Tháp {n}',
  play: 'Chơi',
  potions: 'Bình thuốc',
  workshop: 'Xưởng',
  tabs: { potions: 'Bình thuốc', workshop: 'Xưởng', battle: 'Chiến đấu', codex: 'Đồ giám', shop: 'Cửa hàng' },
  start: 'Xuất chiến!',
  lineup: 'Đội hình',
  bench: 'Dự bị',
  lineupHint: 'Chạm một bình trong đội hình để đổi với bình dự bị',
  lineupPick: 'Giờ chạm vào bình muốn rút ra',
  unlockAt: 'Qua màn {n} để mở khóa',
  unlockFloor: 'Lên tầng {n} của tháp để mở khóa',
  rust: 'Đòn đánh làm máy móc gỉ sét: mỗi tầng +{p}% sát thương nhận từ mọi nguồn, tối đa {n} tầng',
  soon: 'Sắp ra mắt',
  damageNow: 'Sát thương +{p}%',
  heroDamage: 'Sát thương +{p}% mỗi cấp, hiện tại +{n}%',
  heroNext: 'Lv {n}: sát thương +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'Không đủ pha lê',
  paceHeld: 'Nâng cấp thêm sau trận tiếp theo',
  baseCards: 'Thẻ kỹ năng khởi đầu',
  unlockSkill: 'Mở khóa thẻ {name}',
  unlockRecipe: 'Mở khóa công thức {name}',
  recipeNeeds: 'Cần {with} cùng ra trận',
  perk: {
    fireBurnPlus: 'Thiêu Đốt +60% sát thương',
    arcaneMarkPlus: 'Ấn Bí Thuật +50% hiệu quả',
    iceFreezePlus: 'Mọi hiệu ứng đóng băng lâu hơn 50%',
    lightningStaticPlus: 'Tĩnh Điện +50% sát thương',
    poisonRustPlus: 'Mỗi tầng gỉ +50% hiệu quả',
    windPushPlus: 'Đẩy lùi +50%, Golem Nồi Hơi cũng bay xa như Lính Thiếc',
    ...potions.perk,
  },
  perkLate: { sharp: 'Sát thương +{p}%', deep: 'Thưởng Lv 10 mạnh hơn {p}%', keen: 'Thêm {p}% sát thương', aura: 'Mọi bình thuốc +{p}% sát thương' },
  role: { arcane: 'Một mục tiêu', fire: 'Diện rộng', ice: 'Làm chậm', lightning: 'Dây chuyền', poison: 'Sát thương theo thời gian', wind: 'Đẩy lùi', ...potions.role },
  nextUnlock: 'Lv {n}: {what}',
  maxed: 'TỐI ĐA',
  shop: {
    wall: { name: 'Tường Dày', desc: 'HP tường +{p}%' },
    startGold: { name: 'Tiền Túi', desc: 'Bắt đầu với +{n} vàng' },
    crystals: { name: 'Rây Pha Lê', desc: 'Pha lê +{p}% mỗi trận' },
    lab: { name: 'Phòng giả kim', desc: 'Mọi bình thuốc +{p}% sát thương' },
    now: 'Hiện tại: {text}',
    next: 'Tiếp theo: {text}',
    none: 'chưa có thưởng',
  },
};
