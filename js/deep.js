// What keeps a hero growing: a skill tree per class, stickers picked up during a run, daily jobs and the sticker album.
// Data and small rules only. No DOM and no imports, so rpg.js can build on it and Node can test it.

/* ---------- skill trees ----------
   Every class has three branches of five skills. One point per level. A row opens once enough points sit in its branch.
   A skill: [id, name, icon, tip, key, amount per rank]. '#' in the tip becomes the total for the shown rank. The last skill has one rank. */
export const ROWS = [0, 2, 5, 8, 11], RANKS = [3, 3, 3, 3, 1];
export const TREES = {
  long: [
    { name: 'Tường Thành', tip: 'Đứng yên, chịu hết, trả lại hết', color: '#2f8fd8', nodes: [
      ['da', 'Da Dày', '🧱', 'Nhận ít hơn # sát thương', 'take', 0.03], ['gai', 'Gai Nhím', '🦔', 'Đỡ đòn: quái dính luôn # sức đánh của bạn', 'thorns', 0.35], ['tay', 'Tay Sắt', '🛡️', 'Phản đòn mạnh hơn #', 'parryd', 0.25], ['an', 'Hồi Sức', '💗', 'Phản đòn hồi # máu', 'parryheal', 0.02], ['lat', 'Con Lật Đật', '🪆', 'Mỗi phòng một lần: gục là bật dậy với 30% máu', 'undying', 1]] },
    { name: 'Bụng Bự', tip: 'Bổ một phát, rung cả phòng', color: '#ff8a1f', nodes: [
      ['bo', 'Nắm Tay To', '👊', 'Bổ hai tay và móc lên mạnh hơn #', 'slam', 0.1], ['du', 'Dư Chấn', '💥', 'Đòn bổ lan # sát thương ra cả phòng', 'splash', 0.15], ['trong', 'Da Trống Căng', '🥁', 'Trống Bụng hồi nhanh hơn #', 'cdvee', 0.12], ['lan', 'Đánh Lăn Quay', '💫', 'Quái đang choáng chịu thêm # sát thương', 'stunned', 0.1], ['dat', 'Động Đất', '🌋', 'Cứ đòn bổ thứ ba: cả phòng choáng', 'quake', 1]] },
    { name: 'Háu Ăn', tip: 'Còn bánh là còn đánh', color: '#e0528a', nodes: [
      ['hu', 'Hũ Mật', '🍯', 'Thêm # máu', 'hp', 0.05], ['khuya', 'Bữa Khuya', '🌙', 'Qua mỗi phòng hồi thêm # máu', 'feed', 0.03], ['sua', 'Sữa Đặc', '🥛', 'Hộp sữa hồi thêm # máu', 'sip', 0.1], ['cay', 'Tương Ớt', '🌶️', 'Máu dưới nửa: đánh mạnh hơn #', 'angry', 0.1], ['tiec', 'Tiệc Buffet', '🎂', 'Ăn Bánh: hồi gấp đôi và đánh mạnh hơn 25%', 'feast', 1]] },
  ],
  bon: [
    { name: 'Nguyên Tố', tip: 'Đúng hệ là nổ tung', color: '#ff5a43', nodes: [
      ['but', 'Bút Lông To', '🖌️', 'Phép mạnh hơn #', 'spell', 0.06], ['khac', 'Khắc Tinh', '🎯', 'Đánh trúng điểm yếu: thêm # sát thương', 'weak', 0.1], ['chay', 'Mực Cháy', '🔥', 'Vết cháy mạnh hơn #', 'burnd', 0.25], ['lanh', 'Lạnh Buốt', '❄️', 'Đóng băng và choáng lâu hơn # giây', 'stun', 0.25], ['ba', 'Tam Sắc', '🌈', 'Cứ phép thứ ba mạnh gấp đôi', 'third', 1]] },
    { name: 'Trí Nhớ', tip: 'Năng lượng không bao giờ cạn', color: '#4a86f0', nodes: [
      ['oc', 'Óc To', '🧠', 'Thêm # năng lượng', 'mana', 0.08], ['tho', 'Thở Đều', '🌬️', 'Năng lượng hồi nhanh hơn #', 'regen', 0.1], ['kiem', 'Tiết Kiệm', '🪙', 'Phép tốn ít hơn # năng lượng', 'cost', 0.06], ['luoi', 'Lưới Dày', '🕸️', 'Lưới Phép giữ lâu hơn # giây', 'net', 1.5], ['vo', 'Hồ Không Đáy', '♾️', 'Năng lượng dưới 30%: hồi nhanh gấp bốn', 'surge', 1]] },
    { name: 'Bạn Quái', tip: 'Quái giỏi nhất là quái phe mình', color: '#45b36b', nodes: [
      ['du', 'Dỗ Ngọt', '🍬', 'Thu phục sớm hơn # máu', 'tameAt', 0.05], ['tap', 'Huấn Luyện', '🦴', 'Quái đồng minh mạnh hơn #', 'ally', 0.25], ['o', 'Ở Lại Chơi', '🏠', 'Quái ở lại thêm # phòng', 'allyRooms', 1], ['yeu', 'Yêu Thương', '💞', 'Đồng minh đánh trúng: hồi # máu cho bạn', 'allyHeal', 0.01], ['than', 'Bạn Thân', '🤝', 'Đồng minh đánh nhanh gấp đôi', 'pal', 1]] },
  ],
  voi: [
    { name: 'Lưỡi Gió', tip: 'Càng đánh càng nhanh, càng đau', color: '#17b8a6', nodes: [
      ['bong', 'Bóng Dài', '👥', 'Nhát bóng mạnh thêm #', 'echo', 0.05], ['combo', 'Thuộc Bài', '🎼', 'Combo mạnh hơn #', 'combo', 0.08], ['da', 'Đà', '🏃', 'Đánh liên tiếp: mỗi nhát thêm #, tối đa 12 nhát', 'flow', 0.01], ['mai', 'Mài Lưỡi', '🗡️', 'Vũ khí mạnh hơn #', 'atk', 0.05], ['anh', 'Vô Ảnh', '🌪️', 'Mỗi nhát có hai nhát bóng', 'twice', 1]] },
    { name: 'Chí Tử', tip: 'Một chỗ hiểm là đủ', color: '#f0a51c', nodes: [
      ['mat', 'Mắt Voi', '👁️', 'Thêm # chí mạng', 'crit', 0.03], ['sau', 'Chỗ Hiểm', '💢', 'Chí mạng đau hơn #', 'critd', 0.15], ['vach', 'Đúng Vạch', '📏', 'Đánh đúng vạch sáng mạnh hơn #', 'aim', 0.1], ['duoi', 'Đuổi Cùng', '🐾', 'Quái dưới 30% máu chịu thêm #', 'low', 0.12], ['ket', 'Kết Liễu', '⚰️', 'Chí mạng lên quái thường dưới 25% máu: hạ luôn', 'finish', 1]] },
    { name: 'Bóng Ma', tip: 'Né xong mới đánh', color: '#7a6cf0', nodes: [
      ['cham', 'Mắt Chậm', '⏳', 'Né cực gắt: thời gian chậm lâu hơn #', 'slowmo', 0.2], ['xoay', 'Xoay Người', '🔄', 'Sau khi né: đòn kế mạnh hơn #', 'dodgeUp', 0.2], ['tho', 'Lấy Hơi', '🍃', 'Né cực gắt hồi # máu', 'dodgeHeal', 0.02], ['gat', 'Cổ Tay Dẻo', '🤺', 'Gạt đòn phá thế nhanh hơn #', 'deflect', 0.2], ['than', 'Phân Thân', '👤', 'Né cực gắt: phân thân chém năm nhát', 'clone', 1]] },
  ],
  tinzin: [
    { name: 'Vua Bẫy', tip: 'Quái ra đòn là sập', color: '#ff4f9a', nodes: [
      ['rang', 'Răng Nhọn', '🪤', 'Bẫy đau hơn #', 'trap', 0.2], ['keo', 'Keo Dính', '🍯', 'Bẫy giữ lâu hơn # giây', 'trapT', 0.4], ['re', 'Lò Xo Rẻ', '🏷️', 'Máy móc tốn ít hơn # năng lượng', 'machine', 0.08], ['them', 'Túi Bẫy', '🎒', 'Đặt thêm # bẫy cùng lúc', 'traps', 1], ['day', 'Dây Chuyền', '⛓️', 'Một bẫy sập: cả phòng dính đòn', 'chain', 1]] },
    { name: 'Tháp Canh', tip: 'Máy bắn, mình nghỉ', color: '#4a86f0', nodes: [
      ['nong', 'Nòng To', '🔫', 'Tháp bắn đau hơn #', 'turret', 0.18], ['pin', 'Pin Dự Phòng', '🔋', 'Tháp đứng lâu hơn # giây', 'turretT', 3], ['dau', 'Tra Dầu', '🛢️', 'Tháp bắn nhanh hơn #', 'turretV', 0.12], ['kinh', 'Kính Ngắm', '🔭', 'Tháp có thêm # chí mạng', 'turretC', 0.1], ['chan', 'Radar', '📡', 'Tháp bắn rơi đạn của quái', 'radar', 1]] },
    { name: 'Xưởng Độ', tip: 'Ốc vít đầy túi', color: '#ff9a1f', nodes: [
      ['xe', 'Xe Nhồi Thuốc', '🧨', 'Xe Bom mạnh hơn #', 'car', 0.18], ['nhat', 'Nhặt Nhạnh', '🔩', 'Đồ vỡ rơi thêm # vàng', 'gold', 0.12], ['nhanh', 'Thợ Lành Nghề', '🔧', 'Chiêu hồi nhanh hơn #', 'cdr', 0.06], ['ao', 'Áo Bảo Hộ', '🦺', 'Nhận ít hơn # sát thương', 'take', 0.03], ['tai', 'Quá Tải Kép', '⚙️', 'Máy quá tải mạnh gấp ba thay vì gấp đôi', 'over', 1]] },
  ],
  bisoc: [
    { name: 'Thỏ Sấm', tip: 'Sét nhảy từ con này sang con kia', color: '#e0b400', nodes: [
      ['lan', 'Sét Lan', '⚡', 'Sét của thỏ mạnh hơn #', 'tho', 0.25], ['tai', 'Tai Thính', '🐰', 'Hình thỏ: thêm # chí mạng', 'thoCrit', 0.06], ['nhay', 'Chân Nhảy', '🦘', 'Thêm # sét lên mọi phép Sét', 'zap', 0.1], ['lau', 'Giữ Hình', '⏱️', 'Hình biến lâu hơn # giây', 'formT', 1.5], ['bao', 'Bão Sấm', '🌩️', 'Hóa thỏ: sét đánh cả phòng', 'storm', 1]] },
    { name: 'Rồng Lửa', tip: 'Đốt trước, hỏi sau', color: '#ff6a2b', nodes: [
      ['hoi', 'Hơi Dài', '🔥', 'Lửa của rồng mạnh hơn #', 'rong', 0.25], ['than', 'Than Hồng', '🌶️', 'Vết cháy mạnh hơn #', 'burnd', 0.25], ['mau', 'Máu Rồng', '🩸', 'Hình rồng: hút # sát thương thành máu', 'rongLeech', 0.015], ['bien', 'Biến Hóa Lớn', '💥', 'Đổi hình liên hoàn nổ mạnh hơn #', 'morphd', 0.25], ['cuong', 'Cuồng Long', '🐉', 'Hóa rồng: khạc cầu lửa ngay lập tức', 'inferno', 1]] },
    { name: 'Rùa Đá', tip: 'Mai cứng, đòn nặng', color: '#3fae5a', nodes: [
      ['mai', 'Mai Dày', '🐢', 'Hình rùa: nhận ít hơn # sát thương nữa', 'rua', 0.08], ['nang', 'Đấm Đá', '🪨', 'Hình rùa: đánh mạnh hơn #', 'ruaAtk', 0.1], ['nhai', 'Nhại Chuẩn', '🪞', 'Phản đòn mạnh hơn #', 'parryd', 0.2], ['da', 'Da Đá', '🧱', 'Thêm # máu', 'hp', 0.05], ['thep', 'Mai Thép', '🛡️', 'Hóa rùa: chặn trọn ba đòn kế tiếp', 'shell', 1]] },
  ],
};
const SECS = new Set(['stun', 'net', 'trapT', 'turretT', 'formT']), WHOLE = new Set(['allyRooms', 'traps']); // shown as they are, not as a percentage
export const amount = (key, v) => (SECS.has(key) ? String(Math.round(v * 100) / 100).replace('.', ',') : WHOLE.has(key) ? String(v) : `${Math.round(v * 1000) / 10}%`.replace('.', ','));
export const nodeTip = ([, , , tip, key, per], rank) => tip.replace('#', amount(key, per * Math.max(1, rank)));

/* ---------- stickers: one behind every unvisited door, gone when the run ends ----------
   r: 0 common, 1 rare, 2 shiny. fx uses the same keys as the trees. max: how many you can hold. */
export const CARDS = {
  nham: { name: 'Giấy Nhám', icon: '🪚', r: 0, fx: { atk: 0.14 }, tip: 'Vũ khí mạnh hơn 14%' },
  muc: { name: 'Mực Dạ Quang', icon: '🖍️', r: 0, fx: { spell: 0.16 }, tip: 'Phép mạnh hơn 16%' },
  bot: { name: 'Bột Sữa', icon: '🍼', r: 0, fx: { hp: 0.15 }, tip: 'Thêm 15% máu' },
  cao: { name: 'Kẹo Cao Su', icon: '🫧', r: 0, fx: { take: 0.07 }, tip: 'Nhận ít hơn 7% sát thương' },
  pin: { name: 'Pin Con Thỏ', icon: '🔋', r: 0, fx: { regen: 0.4 }, tip: 'Năng lượng hồi nhanh hơn 40%' },
  xu: { name: 'Túi Xu', icon: '👛', r: 0, fx: { gold: 0.5 }, tip: 'Thêm 50% vàng' },
  sao: { name: 'Sao Dán Tường', icon: '⭐', r: 0, fx: { aim: 0.25 }, tip: 'Đánh đúng vạch sáng mạnh hơn 25%' },
  chun: { name: 'Dây Chun Dai', icon: '➰', r: 0, fx: { crit: 0.07 }, tip: 'Thêm 7% chí mạng' },
  kinh: { name: 'Kính Râm', icon: '🕶️', r: 0, fx: { shade: 1, crit: 0.03 }, max: 1, tip: 'Bị lóa mắt ngắn còn một phần ba, thêm 3% chí mạng' },
  luoi: { name: 'Vợt Bướm', icon: '🥅', r: 0, fx: { net: 4 }, tip: 'Lưới Phép giữ thêm 4 giây' },
  com: { name: 'Vở Tập Viết', icon: '📓', r: 0, fx: { combo: 0.2 }, tip: 'Combo mạnh hơn 20%' },
  kep: { name: 'Kẹp Tóc', icon: '📎', r: 0, fx: { thorns: 0.6 }, tip: 'Đỡ đòn: quái dính luôn 60% sức đánh của bạn' },
  rang: { name: 'Răng Sữa', icon: '🦷', r: 1, fx: { leech: 0.025 }, tip: 'Hút 2,5% sát thương thành máu' },
  khac: { name: 'Kính Lúp', icon: '🔍', r: 1, fx: { weak: 0.3 }, tip: 'Đánh trúng điểm yếu: thêm 30% sát thương' },
  bong: { name: 'Bóng Đôi', icon: '👥', r: 1, fx: { echo: 0.2 }, tip: 'Mỗi nhát kèm nhát bóng 20%' },
  cat: { name: 'Đồng Hồ Cát', icon: '⏳', r: 1, fx: { cdr: 0.15 }, tip: 'Mọi chiêu hồi nhanh hơn 15%' },
  ngo: { name: 'Bắp Rang Nổ', icon: '🍿', r: 1, fx: { pop: 0.8 }, tip: 'Quái gục thì nổ tung, trúng cả bọn còn lại' },
  phao: { name: 'Pháo Giấy', icon: '🎉', r: 1, fx: { parryAll: 0.7 }, tip: 'Phản đòn nổ lan ra cả phòng' },
  got: { name: 'Vuốt Mèo', icon: '🐾', r: 1, fx: { low: 0.4 }, tip: 'Quái dưới 30% máu chịu thêm 40%' },
  trum: { name: 'Mũ Giấy', icon: '👑', r: 1, fx: { boss: 0.25 }, tip: 'Đánh trùm mạnh hơn 25%' },
  hoi: { name: 'Băng Cá Nhân', icon: '🩹', r: 2, fx: { lives: 1 }, max: 2, tip: 'Gục thì đứng dậy một lần với nửa máu' },
  ba: { name: 'Hộp Màu Nước', icon: '🎨', r: 2, fx: { third: 1 }, max: 1, tip: 'Cứ phép thứ ba mạnh gấp đôi' },
  dat: { name: 'Voi Nhồi Chì', icon: '🐘', r: 2, fx: { quake: 1, slam: 0.2 }, max: 1, tip: 'Cứ đòn bổ thứ ba làm cả phòng choáng' },
  bubble: { name: 'Bóng Xà Phòng', icon: '🫧', r: 2, fx: { shell0: 1 }, max: 2, tip: 'Đầu mỗi phòng có sẵn bong bóng chặn một đòn' },
  ot: { name: 'Ớt Nhựa', icon: '🌶️', r: 0, fx: { angry: 0.35 }, tip: 'Máu dưới nửa: đánh mạnh hơn 35%' },
  binh: { name: 'Bánh Quy Đêm', icon: '🍪', r: 0, fx: { feed: 0.07 }, tip: 'Qua mỗi phòng hồi 7% máu' },
  tem: { name: 'Tem Giảm Giá', icon: '🏷️', r: 0, fx: { cost: 0.15 }, tip: 'Phép tốn ít hơn 15% năng lượng' },
  gang: { name: 'Găng Rách', icon: '🧤', r: 1, fx: { atk: 0.45, take: -0.15 }, max: 2, tip: 'Vũ khí mạnh hơn 45%, nhưng nhận thêm 15% sát thương' },
  keo: { name: 'Kẹo Nổ', icon: '🍬', r: 1, fx: { spell: 0.55, hp: -0.12 }, max: 2, tip: 'Phép mạnh hơn 55%, nhưng bớt 12% máu' },
  loxo: { name: 'Lò Xo', icon: '🌀', r: 1, fx: { dodgeUp: 0.6 }, tip: 'Sau khi né: đòn kế mạnh hơn 60%' },
  guong: { name: 'Gương Bỏ Túi', icon: '🪞', r: 1, fx: { parryd: 0.6 }, tip: 'Phản đòn mạnh hơn 60%' },
  nap: { name: 'Nắp Nồi', icon: '🤺', r: 1, fx: { deflect: 0.5 }, tip: 'Gạt đòn phá thế nhanh hơn 50%' },
  nhay: { name: 'Dây Nhảy', icon: '🏃', r: 1, fx: { flow: 0.03 }, tip: 'Đánh liên tiếp: mỗi nhát thêm 3%, tối đa 12 nhát' },
  hosua: { name: 'Hồ Dán', icon: '💫', r: 1, fx: { stunned: 0.35 }, tip: 'Quái đang choáng chịu thêm 35%' },
  bua: { name: 'Búa Bíp', icon: '🔨', r: 1, fx: { splash: 0.5 }, tip: 'Đòn bổ lan 50% sát thương ra cả phòng' },
  qua: { name: 'Quả Đấm Lò Xo', icon: '🥊', r: 1, fx: { critd: 0.5 }, tip: 'Chí mạng đau hơn 50%' },
  lat: { name: 'Lật Đật', icon: '🪆', r: 2, fx: { undying: 1 }, max: 1, tip: 'Mỗi phòng một lần: gục là bật dậy với 30% máu' },
  phan: { name: 'Bóng Phân Thân', icon: '👤', r: 2, fx: { clone: 1 }, max: 1, tip: 'Né cực gắt: phân thân chém năm nhát' },
  duphong: { name: 'Pin Dự Phòng', icon: '♾️', r: 2, fx: { surge: 1 }, max: 1, tip: 'Năng lượng dưới 30%: hồi nhanh gấp bốn' },
  ket: { name: 'Kéo Cắt Giấy', icon: '✂️', r: 2, fx: { finish: 1, crit: 0.05 }, max: 1, tip: 'Chí mạng lên quái thường dưới 25% máu: hạ luôn' },
  // badges from the training rooms: one for each star, never behind a door
  dui: { name: 'Đùi Khỏe', icon: '🦵', r: 1, gym: true, fx: { hp: 0.045 }, tip: 'Mỗi sao thêm 4,5% máu' },
  nhip: { name: 'Đúng Nhịp', icon: '🎵', r: 1, gym: true, fx: { combo: 0.08 }, tip: 'Mỗi sao: combo mạnh hơn 8%' },
  deo: { name: 'Dẻo Người', icon: '🤸', r: 1, gym: true, fx: { take: 0.025 }, tip: 'Mỗi sao: nhận ít hơn 2,5% sát thương' },
  chan: { name: 'Nhẹ Chân', icon: '🦘', r: 1, gym: true, fx: { dodgeUp: 0.2 }, tip: 'Mỗi sao: đòn sau khi né mạnh hơn 20%' },
  ben: { name: 'Bền Sức', icon: '👟', r: 1, gym: true, fx: { regen: 0.15 }, tip: 'Mỗi sao: năng lượng hồi nhanh hơn 15%' },
  vai: { name: 'Vai Khỏe', icon: '💪', r: 1, gym: true, fx: { atk: 0.05 }, tip: 'Mỗi sao: vũ khí mạnh hơn 5%' },
  vung: { name: 'Đứng Vững', icon: '⚖️', r: 1, gym: true, fx: { parryd: 0.2 }, tip: 'Mỗi sao: phản đòn mạnh hơn 20%' },
  eo: { name: 'Eo Dẻo', icon: '⭕', r: 1, gym: true, fx: { cdr: 0.04 }, tip: 'Mỗi sao: chiêu hồi nhanh hơn 4%' },
  tinh: { name: 'Bình Tĩnh', icon: '🍃', r: 1, gym: true, fx: { spell: 0.055 }, tip: 'Mỗi sao: phép mạnh hơn 5,5%' },
  tay: { name: 'Tay Nhanh', icon: '✋', r: 1, gym: true, fx: { crit: 0.022 }, tip: 'Mỗi sao thêm 2,2% chí mạng' },
};
export function offer(have, R, luck = 0, not = []) { // three different stickers, none of those in not; luck pushes towards the good ones
  const open = Object.keys(CARDS).filter((id) => !CARDS[id].gym && !not.includes(id) && (have[id] ?? 0) < (CARDS[id].max ?? 3)), out = [];
  while (out.length < 3) { const roll = R() + luck, r = roll > 0.93 ? 2 : roll > 0.62 ? 1 : 0, pool = open.filter((id) => !out.includes(id)), best = pool.filter((id) => CARDS[id].r === r), from = best.length ? best : pool; if (!from.length) break; out.push(from[Math.floor(R() * from.length)]); }
  return out;
}

/* ---------- adding it all up ---------- */
const ZERO = Object.fromEntries([...Object.values(TREES).flat().flatMap((b) => b.nodes.map((n) => n[4])), ...Object.values(CARDS).flatMap((c) => Object.keys(c.fx))].map((k) => [k, 0]));
export function mods(cls, tree = {}, cards = {}, extra = []) { const m = { ...ZERO }; for (const [b, br] of TREES[cls].entries()) for (const n of br.nodes) m[n[4]] += n[5] * (tree[b + n[0]] ?? 0); for (const id in cards) for (const k in CARDS[id].fx) m[k] += CARDS[id].fx[k] * cards[id]; for (const fx of extra) for (const k in fx ?? {}) m[k] = (m[k] ?? 0) + fx[k]; return m; }
export const inBranch = (cls, tree, b) => TREES[cls][b].nodes.reduce((s, n) => s + (tree[b + n[0]] ?? 0), 0);
export const spent = (cls, tree) => [0, 1, 2].reduce((s, b) => s + inBranch(cls, tree, b), 0);
export function canLearn(h, b, i) { const n = TREES[h.cls][b]?.nodes[i]; if (!n) return 'Không có'; const have = h.tree[b + n[0]] ?? 0; if (have >= RANKS[i]) return 'Đã tối đa'; if (inBranch(h.cls, h.tree, b) < ROWS[i]) return `Nhánh ${ROWS[i]} điểm`; if (h.lv - 1 - spent(h.cls, h.tree) < 1) return 'Hết điểm kỹ năng'; return null; }
export function learn(h, b, i) { if (canLearn(h, b, i)) return false; const id = b + TREES[h.cls][b].nodes[i][0]; h.tree[id] = (h.tree[id] ?? 0) + 1; return true; }

/* ---------- every day ---------- */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // the player's own calendar day
const dayNo = (key) => Math.round(Date.UTC(...key.split('-').map((v, i) => +v - (i === 1 ? 1 : 0))) / 864e5);
const seeded = (key) => { let a = [...key].reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) | 0, 7); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const JOBS = {
  kill: ['Dẹp # quái', 25], parry: ['Phản đòn # lần', 6], deflect: ['Gạt đòn # lần', 8], combo: ['Ra # combo', 12], weak: ['Đánh trúng điểm yếu # lần', 25], draw: ['Vẽ # phép', 8], net: ['Lưới Phép bắt # viên đạn', 6], broke: ['Đập vỡ # món đồ', 60], train: ['Tập xong # bài', 2], room: ['Qua # phòng', 10], boss: ['Hạ # trùm', 2], elite: ['Hạ # đầu gấu', 3], perfect: ['Né cực gắt # lần', 5], sign: ['Dùng # chiêu ngón tay', 10],
};
export const TWISTS = {
  dan: { name: 'Mưa Đạn', tip: 'Quái bắn nhiều hơn, vàng thêm 50%', shots: true, fx: { gold: 0.5 } }, to: { name: 'Khổng Lồ', tip: 'Quái to và trâu hơn, kinh nghiệm thêm 50%', hp: 1.35, size: 1.22, xp: 1.5 }, duong: { name: 'Quá Nhiều Đường', tip: 'Quái ra đòn nhanh, bạn đánh mạnh hơn 25%', rush: 0.75, fx: { atk: 0.25, spell: 0.25 } },
  vo: { name: 'Dễ Vỡ', tip: 'Cả hai bên đều đau hơn 50%', dmg: 1.5, fx: { atk: 0.5, spell: 0.5 } }, phep: { name: 'Đêm Phép Thuật', tip: 'Năng lượng hồi gấp ba, phép mạnh hơn 30%, vũ khí yếu đi', fx: { regen: 2, spell: 0.3, atk: -0.25 } }, dan2: { name: 'Mưa Sticker', tip: 'Vào trận có sẵn ba sticker', cards: 3 },
};
export function daily(key, dungeons) { const R = seeded(key + 'hang'), pick = (l) => l.splice(Math.floor(R() * l.length), 1)[0], tw = Object.keys(TWISTS), a = Math.floor(R() * dungeons.length), b = (a + 1 + Math.floor(R() * (dungeons.length - 1))) % dungeons.length; return { ...dungeons[a], name: 'Thử Thách Hôm Nay', boss: dungeons[b].boss, rooms: 4, daily: true, twists: [pick(tw), pick(tw)] }; }
export function today(day, key = dayKey()) { // keeps today's progress, or starts a new day; the streak breaks after a missed day
  if (day?.key === key) return day; const R = seeded(key + 'viec'), pool = Object.keys(JOBS), jobs = [0, 1, 2].map(() => { const k = pool.splice(Math.floor(R() * pool.length), 1)[0]; return { k, n: 0, got: false }; }), last = day?.won ?? null; return { key, jobs, won: last, streak: last && dayNo(key) - dayNo(last) <= 1 ? (day.streak ?? 0) : 0 };
}
export const wonToday = (day) => day.won === day.key;

/* ---------- the album: one sticker per toy, better the more you beat ---------- */
export const TIERS = [1, 12, 50], BOSS_TIERS = [1, 4, 10], METAL = ['Chưa gặp', 'Đồng', 'Bạc', 'Vàng'];
export const tier = (n, boss) => (boss ? BOSS_TIERS : TIERS).filter((t) => (n ?? 0) >= t).length;
