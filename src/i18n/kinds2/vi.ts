// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Bình Thủy Triều', stone: 'Bình Đá', umbra: 'Bình Bóng Tối' },
  role: { tide: 'Sóng · làm ướt', stone: 'Chấn động · choáng', umbra: 'Nguyền · xử tử' },
  temper: {
    tide: 'Tinh nghịch: sủi bọt, khúc khích và hắt nước vào bạn',
    stone: 'Bướng bỉnh: cau mày, gật đầu chậm rãi, thích ngồi yên hơn',
    umbra: 'Lạnh nhạt: chập chờn lúc ẩn lúc hiện, liếc xéo, cười nhếch chậm rãi',
  },
  skill: {
    tideDamage: { name: 'Triều Cường', desc: 'Bình Thủy Triều +40% sát thương' },
    tideReach: { name: 'Sóng Lan', desc: 'Sóng rộng hơn 15%' },
    tideSurge: { name: 'Sóng Thần', desc: 'Cứ mỗi đợt sóng thứ 4 to gấp đôi' },
    tideRiptide: { name: 'Dòng Xoáy', desc: 'Địch bị ướt chết đi sẽ làm ướt mọi thứ gần đó' },
    tideStorm: { name: 'Bão Triều', desc: 'Truyền Điện bỏ qua thời gian hồi và chạm 12 địch' },
    stoneDamage: { name: 'Nền Đá', desc: 'Bình Đá +40% sát thương' },
    stoneReach: { name: 'Chấn Rộng', desc: 'Chấn động rộng hơn 15%' },
    stoneTremor: { name: 'Rung Chuyển', desc: 'Chấn động làm choáng cả Boss 0,2s (4s một lần)' },
    stoneShatter: { name: 'Nghiền Nát', desc: 'Một chấn động phá vỡ khiên rùa; tinh anh nhận thêm 50% sát thương' },
    stoneVolcano: { name: 'Núi Lửa', desc: 'Vũng dung nham rộng hơn 50% và kéo dài gấp đôi' },
    umbraDamage: { name: 'Hoàng Hôn', desc: 'Bình Bóng Tối +40% sát thương' },
    umbraHex: { name: 'Lời Nguyền Sâu', desc: 'Địch bị nguyền nhận thêm 4% sát thương' },
    umbraReap: { name: 'Gặt Hái', desc: 'Xử tử địch ở mức máu cao hơn 3%' },
    umbraNight: { name: 'Màn Đêm', desc: 'Mỗi lần xử tử sẽ nguyền mọi thứ gần đó' },
    umbraTwilight: { name: 'Chạng Vạng', desc: 'Nhật Thực dừng Boss 1s; tia sáng xuyên địch bị nguyền với sức mạnh trọn vẹn' },
  },
  perk: {
    tidePlus: 'Làm ướt làm chậm thêm 5%',
    stonePlus: 'Choáng lâu hơn 0,1s',
    umbraPlus: 'Bình Bóng Tối +15% sát thương',
  },
  talent: {
    tide: {
      a: { name: 'Sóng Xa', desc: 'Sóng rộng hơn 25%' },
      b: { name: 'Ướt Lâu', desc: 'Trạng thái ướt kéo dài thêm 2s' },
      c: { name: 'Triều Rút', desc: 'Đợt sóng trúng 5 địch trở lên sẽ hồi một ít máu cho tường' },
      d: { name: 'Dòng Ngầm', desc: 'Địch bị ướt bị kéo lùi một bước' },
    },
    stone: {
      a: { name: 'Dư Chấn', desc: 'Mặt đất rung lại sau 0,5s, ở mức 40%' },
      b: { name: 'Đứt Gãy', desc: 'Choáng lâu hơn 0,2s' },
      c: { name: 'Thành Lũy', desc: 'Làm rung chuyển địch ở chân tường sẽ hồi một ít máu cho tường' },
      d: { name: 'Đá Lăn', desc: 'Cứ mỗi lần ném thứ 5 là một tảng đá lăn xuống đường' },
    },
    umbra: {
      a: { name: 'Thu Hoạch', desc: 'Xử tử địch ở mức máu cao hơn 4%' },
      b: { name: 'Nguyền Dài', desc: 'Lời nguyền kéo dài thêm 3s' },
      c: { name: 'Tử Thần Đêm', desc: 'Mỗi lần xử tử nạp cho chỉ huy thêm 1' },
      d: { name: 'Bóng Chẻ Đôi', desc: 'Cứ mỗi lần ném thứ 6 trúng 3 mục tiêu' },
    },
  },
  codex: {
    rx: {
      conduct: 'Truyền điện',
      flashFreeze: 'Đóng băng tức thì',
      overgrow: 'Mọc dại',
      mud: 'Bùn lầy',
      magma: 'Dung nham',
      sandstorm: 'Bão cát',
      eclipse: 'Nhật thực',
      blight: 'Tàn lụi',
    },
    rxDo: {
      conduct: 'Dòng điện chạy qua nước: mọi địch bị ướt xung quanh đều bị giật',
      flashFreeze: 'Địch bị ướt đóng băng cứng ngắc',
      overgrow: 'Rễ bò theo nước: rễ dài hơn, lan sang địch bị ướt ở gần',
      mud: 'Vũng bùn trên mặt đất làm chậm mọi thứ trong đó',
      magma: 'Dung nham trào lên từ vết nứt và thiêu cháy mặt đất',
      sandstorm: 'Gió cuốn bụi lên: địch xung quanh bị mù và bỏ qua tường',
      eclipse: 'Ánh sáng tắt: địch xung quanh dừng lại, bị mù',
      blight: 'Địch bị nguyền và nhiễm độc khi chết sẽ lan độc ra',
    },
  },
};
