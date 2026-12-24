// Rules of ĐỒ CHƠI NỔI LOẠN: numbers, items, monsters, combos and the saved hero. No DOM: runs in Node for tests.
import { clamp } from './pose.js';
import { TREES, RANKS, CARDS, JOBS, mods, spent, today } from './deep.js';
import { WORK } from './workout.js';

export const STATS = { str: ['Sức mạnh', 'Chém, đâm và bổ đau hơn'], vit: ['Thể lực', 'Thêm máu, đỡ đòn chắc hơn'], agi: ['Nhanh nhẹn', 'Dễ phản đòn, hay chí mạng'], wis: ['Tưởng tượng', 'Phép mạnh hơn, thêm năng lượng'] };
// Each class keeps its own saved hero. face: path of a portrait in img/, drawn as a letter until there is one.
export const CLASSES = {
  long: { name: 'Long', face: '', color: '#ff8a1f', line: 'To béo, máu trâu, đỡ đòn như tường', base: { str: 2, vit: 4, agi: 1, wis: 1 }, hp: 1.45, take: 0.72, atk: 1, spell: 0.85, mana: 0.9, regen: 1, crit: 0, slam: 1.35,
    perks: ['Máu nhiều hơn 45%, nhận ít hơn 28% sát thương', 'Bổ hai tay và đòn phản mạnh hơn 35%', 'Đỡ đòn cũng tích hứng khởi'] },
  bon: { name: 'Bon', face: '', color: '#8a5cff', line: 'Thông minh, phép mạnh, thu phục quái', base: { str: 1, vit: 1, agi: 2, wis: 4 }, hp: 0.95, take: 1, atk: 0.85, spell: 1.5, mana: 1.4, regen: 1.6, crit: 0, slam: 1, tame: true,
    perks: ['Phép mạnh hơn 50%, năng lượng hồi nhanh hơn 60%', 'Quái còn dưới 35% máu: chống hông để thu phục', 'Quái đã thu phục đánh cùng bạn 3 phòng'] },
  voi: { name: 'Voi', face: '', color: '#17b8a6', line: 'Nhanh nhẹn, vũ khí thành thạo, chém liên hồi', base: { str: 2, vit: 1, agi: 4, wis: 1 }, hp: 1, take: 1, atk: 1.12, spell: 0.9, mana: 1, regen: 1, crit: 0.1, slam: 1, echo: 0.35,
    perks: ['Mỗi nhát trúng kèm một nhát bóng 35%', 'Chí mạng thêm 10%, vũ khí mạnh hơn 12%', 'Né sát giờ: quái chậm lại lâu gấp đôi'] },
  tinzin: { name: 'Tinzin', face: '', color: '#ff4f9a', line: 'Thợ máy tí hon: bẫy, tháp pháo, xe bom', base: { str: 2, vit: 1, agi: 2, wis: 3 }, hp: 1.05, take: 0.95, atk: 0.95, spell: 1.1, mana: 1.25, regen: 1.4, crit: 0, slam: 1, scrap: 5,
    perks: ['Đặt tới 3 bẫy và 2 tháp pháo cùng lúc', 'Quái sập bẫy là đứt đòn, choáng tại chỗ', 'Nhặt đủ 5 ốc vít: máy kế tiếp quá tải, mạnh gấp đôi'] },
  bisoc: { name: 'BiSoc', face: '', color: '#3f6bff', line: 'Hóa hình: thỏ sấm, rồng lửa, rùa đá', base: { str: 2, vit: 2, agi: 2, wis: 2 }, hp: 1.1, take: 0.95, atk: 1.02, spell: 1.05, mana: 1.15, regen: 1.3, crit: 0.03, slam: 1, morph: true,
    perks: ['Mỗi hình biến mọi cú đánh thành chiêu khác', 'Đổi hình liên tiếp: nổ Biến Hóa cả phòng', 'Phản đòn thì nhại lại chiêu của quái, mạnh gấp đôi'] },
};
export const ITEMS = {
  xop: { slot: 'weapon', name: 'Kiếm xốp', atk: 4, price: 0, tip: 'Kiếm: chém, đâm, bổ. Mềm nhưng đau lòng.', look: ['#2f9bff', '#ff8a1f', 'foam'] },
  thuoc: { slot: 'weapon', name: 'Thước kẻ thép', atk: 10, price: 140, lv: 2, tip: 'Ba mươi phân công lý.', look: ['#dfe8f2', '#ff4d4d', 'ruler'] },
  chi: { slot: 'weapon', name: 'Bút chì khổng lồ', atk: 17, price: 480, lv: 5, burn: 0.25, tip: 'Loang mực thêm 25% sát thương trong 3 giây.', look: ['#ffc933', '#3a3357', 'pencil'] },
  laze: { slot: 'weapon', name: 'Kiếm laze nhựa', atk: 22, price: 820, lv: 8, slow: 0.25, tip: 'Pin yếu nên quái chậm theo 25%.', look: ['#7dffb0', '#7dffb0', 'laser'] },
  bua: { slot: 'weapon', name: 'Búa bóp kêu', atk: 21, crit: 0.12, tip: 'Quà của Thỏ Bự. Kêu chít chít.', look: ['#ff4d4d', '#ffd23a', 'hammer'] },
  xuong: { slot: 'weapon', name: 'Chùy Xương', atk: 26, crit: 0.06, tip: 'Quà của Bạo Chúa. Gặm dở một đầu.', look: ['#fff4dc', '#ff8a1f', 'bone'] },
  vong: { slot: 'weapon', name: 'Gươm Cầu Vồng', atk: 29, crit: 0.1, burn: 0.15, tip: 'Quà của Rồng Lắp Ráp. Bảy màu, một nhát.', look: ['#ffffff', '#ff7ac8', 'rainbow'] },
  bang: { slot: 'weapon', style: 'fist', name: 'Găng tập', atk: 3, price: 0, tip: 'Quyền anh: đấm thẳng, đấm vòng, móc lên. Đúng combo thì nhân sát thương.', look: ['#ff4438', '#ffffff', 'fist'] },
  gvang: { slot: 'weapon', style: 'fist', name: 'Găng nhà vô địch', atk: 9, price: 160, lv: 2, tip: 'Bọc da vàng, đấm nặng tay.', look: ['#ffc21f', '#ff4438', 'fist'] },
  gloxo: { slot: 'weapon', style: 'fist', name: 'Găng lò xo', atk: 19, price: 620, lv: 6, crit: 0.08, tip: 'Bật ra gấp đôi quãng đường.', look: ['#8a5cff', '#5ff0d0', 'fist'] },
  gkhoi: { slot: 'weapon', style: 'fist', name: 'Găng Sáu Màu', atk: 34, crit: 0.12, tip: 'Quà của Rubik Rối Trí. Mỗi cú đấm một màu.', look: ['#2fbf5b', '#ff8420', 'fist'] },
  gnam: { slot: 'weapon', style: 'fist', name: 'Găng nam châm', atk: 27, price: 1500, lv: 11, crit: 0.06, tip: 'Hút vào rồi mới đấm.', look: ['#ff4438', '#dfe8f2', 'fist'] },
  mut: { slot: 'weapon', name: 'Kiếm kẹo gậy', atk: 33, price: 2300, lv: 16, slow: 0.3, tip: 'Dính. Quái chậm theo 30%.', look: ['#ffffff', '#ff4f6d', 'candy'] },
  neo: { slot: 'weapon', name: 'Búa Mỏ Neo', atk: 38, crit: 0.1, tip: 'Quà của Bạch Tuộc Bồn Tắm. Nặng mà vẫn nổi.', look: ['#2f8fd8', '#ffd23a', 'hammer'] },
  gten: { slot: 'weapon', style: 'fist', name: 'Găng tên lửa', atk: 41, price: 3800, lv: 21, crit: 0.1, tip: 'Mỗi cú đấm một lần phóng.', look: ['#f4f6fb', '#ff5a43', 'fist'] },
  nia: { slot: 'weapon', name: 'Nĩa khổng lồ', atk: 45, price: 5200, lv: 24, crit: 0.12, tip: 'Bốn mũi, một miếng.', look: ['#dfe8f2', '#ffb347', 'fork'] },
  gsao: { slot: 'weapon', style: 'fist', name: 'Găng Sao Thổ', atk: 48, crit: 0.15, tip: 'Quà của Vua Sao Thổ. Có vành đai riêng.', look: ['#ffb347', '#c79bff', 'fist'] },
  liem: { slot: 'weapon', name: 'Liềm Bí Ngô', atk: 54, crit: 0.14, burn: 0.2, tip: 'Quà của Vua Bí Ngô. Lưỡi còn ấm.', look: ['#ff8a24', '#5b3fa8', 'scythe'] },
  guong: { slot: 'shield', name: 'Khiên gương', def: 0.93, price: 2600, lv: 18, stun: 1, tip: 'Phản đòn choáng rất lâu.', look: ['#bfeaff', '#ff7ab0'] },
  dia: { slot: 'shield', name: 'Đế Bánh Kem', def: 0.95, regen: 6, tip: 'Quà của Bánh Kem Nổi Giận. Mỗi lần đỡ hồi 6 máu.', look: ['#ff9cc4', '#fff1dc'] },
  phao: { slot: 'armor', name: 'Áo phao', hp: 160, price: 2200, lv: 15, tip: 'Rơi xuống nước cũng không sao.' },
  duoi: { slot: 'armor', name: 'Áo Đuôi Tôm', hp: 215, tip: 'Quà của Đại Dương Cầm. Lịch sự và chắc.' },
  noi: { slot: 'armor', name: 'Giáp nồi cơm', hp: 260, price: 6200, lv: 27, tip: 'Bật nấc Giữ Ấm.' },
  vung: { slot: 'shield', name: 'Vung nồi', def: 0.7, price: 0, tip: 'Mượn của mẹ. Đỡ được 70% sát thương.', look: ['#cfd8e3', '#ff4d4d'] },
  hop: { slot: 'shield', name: 'Nắp hộp bánh quy', def: 0.85, price: 260, lv: 3, tip: 'Phản đòn choáng lâu hơn.', stun: 0.8, look: ['#2f6bff', '#ffd23a'] },
  lop: { slot: 'shield', name: 'Khiên lốp xe', def: 0.92, regen: 3, tip: 'Quà của Siêu Cảnh Sát. Mỗi lần đỡ hồi 3 máu.', look: ['#3a3f4f', '#5ff0d0'] },
  pj: { slot: 'armor', name: 'Đồ ngủ kẻ sọc', hp: 0, price: 0, tip: 'Thoải mái, và hết.' },
  carton: { slot: 'armor', name: 'Giáp thùng các tông', hp: 50, price: 220, lv: 2, tip: 'Gập lại cất được dưới gầm giường.' },
  sieu: { slot: 'armor', name: 'Áo choàng siêu nhân', hp: 120, price: 900, lv: 9, tip: 'Chưa bay được, nhưng trụ rất lâu.' },
  khong: { slot: 'charm', name: 'Túi trống', price: 0, tip: 'Chưa mang gì.' },
  pin: { slot: 'charm', name: 'Pin trâu', mana: 0.6, price: 240, lv: 3, tip: 'Năng lượng hồi nhanh hơn 60%.' },
  keo: { slot: 'charm', name: 'Kẹo mút', leech: 0.04, tip: 'Nhặt ở Gầm Giường. Hút 4% sát thương thành máu.', from: 0 },
  binh: { slot: 'charm', name: 'Bình giữ nhiệt', feed: 0.15, tip: 'Nhặt ở Phố Thảm. Hồi 15% máu sau mỗi phòng.', from: 1 },
  sap: { slot: 'charm', name: 'Hộp sáp 48 màu', fury: 0.5, tip: 'Nhặt ở Kệ Giải Đố. Hứng khởi tăng nhanh hơn 50%.', from: 4 },
  trung: { slot: 'charm', name: 'Trứng khủng long', feed: 0.08, fury: 0.25, tip: 'Nhặt ở Thung Lũng. Hồi 8% máu sau mỗi phòng, hứng khởi nhanh hơn 25%.', from: 2 },
  dau: { slot: 'charm', name: 'Dấu dán vương miện', gold: 0.5, leech: 0.02, tip: 'Nhặt ở Lâu Đài. Thêm 50% vàng, hút 2% máu.', from: 3 },
  ngoc: { slot: 'charm', name: 'Ngọc trai nhựa', mana: 0.9, leech: 0.02, tip: 'Nhặt ở Bồn Tắm. Năng lượng hồi nhanh hơn 90%, hút 2% máu.', from: 5 },
  muoi: { slot: 'charm', name: 'Lọ muối tiêu', feed: 0.14, gold: 0.4, tip: 'Nhặt ở Bàn Ăn. Hồi 14% máu sau mỗi phòng, thêm 40% vàng.', from: 6 },
  trang: { slot: 'charm', name: 'Đá mặt trăng', fury: 0.7, fx: { crit: 0.05 }, tip: 'Nhặt ở Trần Nhà. Hứng khởi nhanh hơn 70%, thêm 5% chí mạng.', from: 7 },
  not: { slot: 'charm', name: 'Nốt nhạc vàng', fury: 0.3, fx: { combo: 0.25 }, tip: 'Nhặt ở Phòng Nhạc. Combo mạnh hơn 25%, hứng khởi nhanh hơn 30%.', from: 8 },
  tui: { slot: 'charm', name: 'Túi kẹo Halloween', leech: 0.045, fx: { weak: 0.2 }, tip: 'Nhặt ở Đêm Bí Ngô. Hút 4,5% máu, đánh điểm yếu thêm 20%.', from: 9 },
  // from the family's own toy box
  bho: { slot: 'weapon', name: 'Bút Hổ', atk: 14, price: 300, lv: 4, fx: { spell: 0.18 }, tip: 'Chấm đâu phép mạnh đó: thêm 18% phép.', look: ['#fbbd1c', '#a65a2e', 'pen'] },
  kca: { slot: 'weapon', name: 'Kiếm Cá', atk: 40, crit: 0.12, tip: 'Quà của Mèo Hiệp Sĩ. Thơm mùi cá nướng.', look: ['#8f949e', '#1f5fd0', 'fish'] },
  nghe: { slot: 'weapon', name: 'Ống Nghe', atk: 47, crit: 0.08, slow: 0.25, tip: 'Quà của Điện Thoại Mèo. Bốp một cái là máy bận.', look: ['#f6eecb', '#e2d64a', 'phone'] },
  gvay: { slot: 'weapon', style: 'fist', name: 'Găng Vây Xanh', atk: 17, crit: 0.08, tip: 'Quà của Vây Lam. Đấm rẽ gió.', look: ['#1f9cf0', '#d5d2da', 'fist'] },
  ktrong: { slot: 'shield', name: 'Khiên Trống', def: 0.89, price: 680, lv: 8, stun: 0.6, tip: 'Đỡ một cái, vang cả nhà.', look: ['#ffffff', '#e3f03a'] },
  kmeo: { slot: 'shield', name: 'Khiên Mèo', def: 0.94, stun: 0.7, tip: 'Nhặt ở Ổ Thú Bông. Mèo nhìn là quái đứng hình.', look: ['#4b4e55', '#d9dce0'], from: 13 },
  bom: { slot: 'armor', name: 'Áo Bờm Sư Tử', hp: 40, tip: 'Quà của Vua Sư Tử. Ấm và oai.' },
  xich: { slot: 'armor', name: 'Giáp Bánh Xe', hp: 145, tip: 'Quà của Xe Khủng Long. Lăn qua mọi chuyện.' },
  banh: { slot: 'charm', name: 'Bánh Quy Thú', feed: 0.07, tip: 'Nhặt ở Sở Thú Nhựa. Hồi 7% máu sau mỗi phòng.', from: 10 },
  thachr: { slot: 'charm', name: 'Thạch Rau Câu', leech: 0.03, mana: 0.3, tip: 'Nhặt ở Vịnh Thạch. Hút 3% máu, năng lượng nhanh hơn 30%.', from: 11 },
  coi: { slot: 'charm', name: 'Còi Bíp Bíp', fury: 0.6, tip: 'Nhặt ở Gara. Hứng khởi nhanh hơn 60%.', from: 12 },
  ncham: { slot: 'charm', name: 'Nam Châm Số', gold: 0.6, fx: { crit: 0.06 }, tip: 'Nhặt ở Góc Học Số. Thêm 60% vàng, 6% chí mạng.', from: 14 },
  // guns come out with the finger-gun sign. shot: strength of one pellet, rate: seconds between shots, n: pellets
  // from the living room. grow: attack gained with every level of whoever holds it
  dep: { slot: 'weapon', name: 'Dép Tổ Ong', atk: 11, grow: 1.15, crit: 0.1, fx: { combo: 0.2 }, tip: 'Quà của DMD. Bạn lớn tới đâu, dép mạnh tới đó.', look: ['#d8ab52', '#f6e9c8', 'slipper'] },
  chuong: { slot: 'charm', name: 'Chuông Vàng', feed: 0.1, fury: 0.2, tip: 'Nhặt ở Phòng Khách. Hồi 10% máu sau mỗi phòng, hứng khởi nhanh hơn 20%.', from: 15 },
  chun: { slot: 'gun', name: 'Dây chun', shot: 1, rate: 0.22, n: 1, price: 0, tip: 'Ngón tay là súng.' },
  gsung: { slot: 'gun', name: 'Súng Hoa Cải Vàng', shot: 1.3, rate: 0.5, n: 3, price: 160, lv: 1, tip: 'Mỗi phát ba viên, lên đạn cái cạch.', look: ['#ffd21a', '#ff7a1c', 'shot'] },
  gnuoc: { slot: 'gun', name: 'Súng Nước', shot: 0.95, rate: 0.15, n: 1, price: 760, lv: 8, chill: 2, type: 'ice', tip: 'Tia liên tục, ướt là chậm.', look: ['#35b7f0', '#ff8420', 'water'] },
  gsaob: { slot: 'gun', name: 'Súng Ngôi Sao', shot: 2.9, rate: 0.34, n: 1, price: 2400, lv: 16, type: 'zap', tip: 'Bắn ra sao thật, giật tê tê.', look: ['#8a5cff', '#ffe45c', 'star'] },
};
export const START = { weapon: 'xop', shield: 'vung', armor: 'pj', charm: 'khong', gun: 'chun' };
export const BARE = ['khong', 'chun']; // nothing worn: no upgrade, no picture
export const POTION = 35, POTIONS = 5;

// Spells: the seal is one of POSES in gesture.js, so cards, scoring and the training hall can never disagree.
export const SPELLS = {
  fire: { name: 'Bom Màu', pose: 'cactus', mana: 18, power: 1.5, price: 0, lv: 1, how: 'Hai khuỷu ngang vai, bàn tay dựng lên. Giữ rồi vung tay ném.' },
  ice: { name: 'Kem Lạnh', pose: 'wide', mana: 28, power: 1.1, price: 180, lv: 2, how: 'Dang thẳng hai tay ngang vai. Giữ rồi khép lại.' },
  bolt: { name: 'Tĩnh Điện', pose: 'sky', mana: 36, power: 3.1, price: 400, lv: 4, how: 'Tay phải chỉ thẳng lên trời, tay trái chống hông. Giữ rồi chém xuống.' },
};
// Gấu, the friend every class has. Hold the pose and he helps; a more exact pose helps more.
export const BEAR = {
  hug: { name: 'Gấu ôm', gives: 'Hồi máu', pose: 'roof', wait: 22, how: 'Hai tay vòng trên đầu thành trái tim. Giữ rồi hạ xuống.' },
  milk: { name: 'Gấu sạc pin', gives: 'Hồi năng lượng', pose: 'plug', wait: 18, how: 'Hai khuỷu ngang vai, bàn tay thả xuống như bù nhìn. Giữ rồi buông.' },
  cheer: { name: 'Gấu cổ vũ', gives: 'Tăng sát thương', pose: 'hero', wait: 26, how: 'Tay trái chỉ chéo lên trời, tay phải chéo xuống đất. Giữ rồi buông.' },
};
export const TAME = { name: 'Thu phục', pose: 'hips', below: 0.35, rooms: 3, how: 'Chống hai tay vào hông, nhìn thẳng mặt nó. Giữ rồi buông.' };
// Three finger signs, the same for everyone; what they do depends on the class.
export const SKILLS = {
  long: { vee: { name: 'Trống Bụng', mana: 14, wait: 10, how: 'Bụng gõ một tiếng: cả phòng văng ra và choáng.' }, rock: { name: 'Nổi Cơn', mana: 20, wait: 24, how: '9 giây nhận nửa sát thương, trả lại một nửa cho quái.' }, thumb: { name: 'Ăn Bánh', mana: 12, wait: 24, how: 'Hồi 5% máu mỗi giây trong 6 giây.' } },
  bon: { vee: { name: 'Nhân Đôi', mana: 8, wait: 14, how: 'Phép kế tiếp tung ra hai lần.' }, rock: { name: 'Mưa Kẹo', mana: 34, wait: 20, how: 'Bảy viên kẹo khổng lồ rơi xuống cả phòng.' }, thumb: { name: 'Ru Ngủ', mana: 16, wait: 16, how: 'Quái trước mặt ngủ gật 3.5 giây. Trùm chỉ ngủ 1.5 giây.' } },
  voi: { vee: { name: 'Bóng Voi', mana: 16, wait: 20, how: '8 giây, nhát bóng mạnh bằng ba phần tư nhát thật.' }, rock: { name: 'Trăm Nhát', mana: 24, wait: 16, how: 'Mười hai nhát chém trong một giây.' }, thumb: { name: 'Tốc Biến', mana: 12, wait: 15, how: 'Tự né hai đòn kế tiếp và phản lại.' } },
  tinzin: { vee: { name: 'Bẫy Kẹp', mana: 9, wait: 3.5, how: 'Đặt bẫy trước mặt quái. Nó ra đòn là sập bẫy.' }, rock: { name: 'Tháp Pháo', mana: 24, wait: 13, how: 'Tháp tự bắn 14 giây.' }, thumb: { name: 'Xe Bom', mana: 16, wait: 8, how: 'Xe đồ chơi lao vào giữa bọn quái rồi nổ.' } },
  bisoc: { vee: { name: 'Hóa Thỏ Sấm', mana: 13, wait: 3, form: 'tho', how: 'Hai tai thỏ: mỗi cú đánh kèm sét giật lan sang con bên cạnh.' }, rock: { name: 'Hóa Rồng Lửa', mana: 17, wait: 3, form: 'rong', how: 'Hai sừng rồng: mỗi cú đánh phun một luồng lửa, thiêu cả phòng.' }, thumb: { name: 'Hóa Rùa Đá', mana: 13, wait: 3, form: 'rua', how: 'Đầu rùa: nhận 40% sát thương, cú đánh nặng làm quái khựng lại.' } },
};
export const FORMS = { tho: { name: 'THỎ SẤM', color: '#ffe45c', secs: 12 }, rong: { name: 'RỒNG LỬA', color: '#ff6a2b', secs: 12 }, rua: { name: 'RÙA ĐÁ', color: '#45c46b', secs: 12 } };
// Tricks every class has, all done with the hands.
export const TRICKS = {
  beam: { name: 'Chưởng Bong Bóng', key: 'G', icon: '👐', mana: 26, how: 'Chụm hai lòng bàn tay trước bụng để nạp, rồi đẩy cả hai tay ra trước.' },
  sling: { name: 'Ná Thun', key: 'R', icon: '👌', wait: 5, how: 'Chụm ngón cái và trỏ, kéo tay ra xa tay kia, rồi xòe ra để bắn. Kéo xa bắn mạnh.' },
  gun: { name: 'Súng Dây Chun', key: 'V', icon: '👉', how: 'Giơ hình khẩu súng: bắn dây chun liên tục, bắn rơi cả đạn quái.' },
  claw: { name: 'Cần Cẩu Gắp Thú', key: '7', icon: '🕹️', mana: 22, wait: 9, how: 'Giơ bàn tay khiên xòe sang bên. Tay đi đâu càng gắp theo đó. Nắm lại để kẹp quái nhấc lên, vung tay rồi xòe ra để quăng.' },
  wind: { name: 'Lên Dây Cót', key: '8', icon: '🗝️', mana: 20, wait: 11, how: 'Chụm ngón tay khiên, vặn cổ tay qua lại để lên cót. Xòe tay ra là nó quay tít, húc cả bọn.' },
  photo: { name: 'Chụp Hình', key: '9', icon: '📸', mana: 18, wait: 13, how: 'Hai tay làm khung ảnh: giơ ngón cái và ngón trỏ. Đứng hình cả bọn. Chụp đúng lúc nó ra đòn thì đau gấp đôi.' },
  catch: { name: 'Bắt Bóng', key: 'E', icon: '🖐️', how: 'Xòe bàn tay ra đón đạn đang bay tới. Cú đánh kế tiếp ném trả gấp đôi.' },
};
// Shapes drawn in the air, for every class. The straighter the line, the stronger the spell.
export const DRAWS = {
  tri: { name: 'Kim Tự Tháp Lửa', shape: 'Tam giác', mana: 18, lv: 1, color: '#ff6a2b', how: 'Tháp lửa trồi lên dưới chân quái, thiêu cả bọn đứng gần.' },
  circle: { name: 'Lưới Phép', shape: 'Vòng tròn', mana: 14, lv: 1, color: '#58c4f5', how: 'Giăng lưới trước mặt 7 giây: bắt mọi viên đạn rồi ném trả, chặn luôn hai đòn đánh gần.' },
  zig: { name: 'Sét Dích Dắc', shape: 'Chữ Z', mana: 18, lv: 1, color: '#ffe45c', how: 'Sét nảy từ con này sang con kia ba vòng.' },
  square: { name: 'Hộp Nhốt', shape: 'Hình vuông', mana: 16, lv: 2, color: '#c98d4e', how: 'Thùng gỗ úp xuống nhốt quái, rồi nổ tung.' },
  heart: { name: 'Trái Tim Ấm', shape: 'Trái tim', mana: 20, lv: 3, color: '#ff7ab0', how: 'Hồi 30% máu.' },
  spiral: { name: 'Lốc Xoáy', shape: 'Xoắn ốc', mana: 26, lv: 4, color: '#8ff5e6', how: 'Cuốn quái lên trời và quét nát cả phòng.' },
  star: { name: 'Mưa Sao', shape: 'Ngôi sao', mana: 32, lv: 6, color: '#ffd33d', how: 'Chín ngôi sao rơi xuống khắp phòng.' },
};
// Whole-body actions.
export const ACTS = {
  clap: { name: 'Vỗ Tay', key: 'B', icon: '👏', wait: 5, how: 'Vỗ hai tay thật nhanh trước ngực: sóng âm phá đạn, làm quái đứt đòn.' },
  stomp: { name: 'Nhảy Dậm', key: 'N', icon: '🦘', wait: 6, how: 'Nhảy lên thật: đáp xuống nứt sàn. Nhảy đúng lúc cũng tránh được đòn quét.' },
};
// Combos. Sword: main directions of cuts in a row ('H' = left or right, 'T' = thrust).
// Fists: 1 lead straight, 2 rear straight, 3 lead hook, 4 rear hook, 5 lead uppercut, 6 rear uppercut (the numbers boxing coaches call).
export const COMBOS = {
  gio: { style: 'sword', name: 'Chém Gió', seq: ['H', 'H', 'H'], lv: 1, power: 1.3, all: true, tip: 'Ba nhát ngang qua lại: sóng gió quét cả phòng.' },
  long: { style: 'sword', name: 'Thăng Thiên', seq: ['D', 'U'], lv: 3, power: 2, tip: 'Bổ xuống rồi hất ngược lên: hất tung lên trần.' },
  van: { style: 'sword', name: 'Xiên Que', seq: ['H', 'T'], lv: 5, power: 2.6, pierce: true, tip: 'Chém ngang rồi đâm thẳng: xuyên mọi lớp khối.' },
  cuu: { style: 'sword', name: 'Cơn Lốc Kẹo', seq: ['H', 'H', 'D', 'U'], lv: 8, power: 3.4, all: true, tip: 'Ngang, ngang, bổ, hất: lốc kẹo cuốn cả phòng.' },
  sao: { style: 'sword', name: 'Sao Băng', seq: ['U', 'D', 'T'], lv: 4, power: 2.9, pierce: true, tip: 'Hất lên, bổ xuống, đâm thẳng: một vệt sao.' },
  chu: { style: 'sword', name: 'Chữ Thập', seq: ['H', 'D'], lv: 2, power: 1.7, tip: 'Ngang rồi dọc: vết cắt hình dấu cộng.' },
  haba: { style: 'fist', name: 'Con Lắc', seq: [2, 3, 2], lv: 2, power: 2.2, tip: 'Thẳng sau, vòng trước, thẳng sau: lắc hông lấy đà.' },
  thang: { style: 'fist', name: 'Thang Máy', seq: [5, 6], lv: 3, power: 2, tip: 'Hai cú móc liên tiếp: đưa nó lên tầng trên.' },
  sau: { style: 'fist', name: 'Bản Giao Hưởng', seq: [1, 2, 3, 6, 3, 2], lv: 9, power: 5, all: true, pierce: true, tip: 'Sáu cú liền: cả phòng đứng dậy vỗ tay.' },
  mh: { style: 'fist', name: 'Một Hai', seq: [1, 2], lv: 1, power: 1.4, tip: 'Thẳng trước, thẳng sau: kinh điển.' },
  mhb: { style: 'fist', name: 'Một Hai Ba', seq: [1, 2, 3], lv: 1, power: 2, tip: 'Một hai rồi vòng tay trước.' },
  mhs: { style: 'fist', name: 'Búa Máy', seq: [1, 2, 5, 2], lv: 3, power: 3, pierce: true, tip: 'Một hai, móc lên, thẳng sau: vỡ mọi lớp khối.' },
  bao: { style: 'fist', name: 'Quạt Máy', seq: [3, 4, 3], lv: 4, power: 2.3, all: true, tip: 'Ba cú vòng liên tiếp: lốc quét cả phòng.' },
  ha: { style: 'fist', name: 'Hạ Gục', seq: [6, 3, 2], lv: 6, power: 3.6, tip: 'Móc lên tay sau, vòng tay trước, thẳng sau: cú dứt điểm.' },
};
export const PUNCH = { straight: 'Đấm thẳng', hook: 'Đấm vòng', upper: 'Móc lên' };
export const digit = (p) => ({ straight: 1, hook: 3, upper: 5 })[p.kind] + (p.hand === 'rear' ? 1 : 0);
export function combo(trail, level, style = 'sword') { // longest match at the end of the trail wins
  const same = (s, d) => (s === 'H' ? d === 'L' || d === 'R' : s === d);
  return Object.entries(COMBOS).filter(([id, c]) => c.style === style && level >= c.lv && c.seq.length <= trail.length && c.seq.every((s, i) => same(s, trail[trail.length - c.seq.length + i])) && (id !== 'gio' || trail.at(-1) !== trail.at(-2)))
    .sort((a, b) => b[1].seq.length - a[1].seq.length)[0]?.[0] ?? null;
}
// Is the trail on its way to a longer combo? Then keep it, so 1-2 can still grow into 1-2-3.
export const growing = (trail, level, style) => Object.values(COMBOS).some((c) => c.style === style && level >= c.lv && c.seq.length > 1 && [...Array(Math.min(trail.length, c.seq.length - 1))].some((_, k) => trail.slice(-(k + 1)).every((d, i) => (c.seq[i] === 'H' ? d === 'L' || d === 'R' : c.seq[i] === d))));

// atk: swing = block or parry; heavy = step aside; sweep = duck; shot = block, parry back, or cut it down
export const FOES = {
  vit: { name: 'Vịt Cao Su', hp: 47, dmg: 8, xp: 9, gold: 5, atk: ['shot'], rest: 2.6, reach: 5.2 },
  khi: { name: 'Khỉ Chũm Chọe', hp: 68, dmg: 10, xp: 12, gold: 8, atk: ['swing', 'swing', 'heavy'], rest: 2, reach: 3 },
  robo: { name: 'Robot Xếp Hình', hp: 83, dmg: 12, xp: 16, gold: 10, atk: ['swing', 'sweep'], rest: 2, reach: 3.2, shield: true, tip: 'Khiên chỉ hở một đường: đánh đúng vạch sáng' },
  moto: { name: 'Xe Máy Phóng', hp: 61, dmg: 13, xp: 15, gold: 9, atk: ['sweep', 'swing'], rest: 1.8, reach: 3.6 },
  xe: { name: 'Xe Cảnh Sát', hp: 104, dmg: 14, xp: 20, gold: 15, atk: ['heavy', 'swing', 'flash'], rest: 1.9, reach: 3.8 },
  khoi: { name: 'Khối Quái', hp: 144, dmg: 17, xp: 26, gold: 18, atk: ['heavy', 'swing'], rest: 2.5, reach: 3.6, armor: 0.75, tip: 'Khối ghép cứng: bổ hai tay, phản đòn hoặc dùng phép' },
  quay: { name: 'Con Quay', hp: 65, dmg: 11, xp: 14, gold: 9, atk: ['sweep', 'heavy'], rest: 1.7, reach: 3.4 },
  bay: { name: 'Trực Thăng Giấy', hp: 58, dmg: 11, xp: 16, gold: 11, atk: ['lob', 'shot', 'swing'], rest: 1.9, reach: 4.4 },
  khung: { name: 'Khủng Long Dây Cót', hp: 119, dmg: 15, xp: 22, gold: 14, atk: ['swing', 'heavy', 'swing'], rest: 1.9, reach: 3.5 },
  ech: { name: 'Ếch Lò Xo', hp: 58, dmg: 9, xp: 11, gold: 7, atk: ['swing', 'heavy', 'shot'], rest: 1.9, reach: 3.4 },
  cuuhoa: { name: 'Xe Cứu Hỏa', hp: 122, dmg: 14, xp: 21, gold: 15, atk: ['volley', 'heavy', 'swing'], rest: 2, reach: 3.8 },
  sung: { name: 'Ba Sừng Bánh Xe', hp: 140, dmg: 16, xp: 24, gold: 16, atk: ['heavy', 'swing', 'sweep'], rest: 2.1, reach: 3.8, armor: 0.5, tip: 'Tấm khiên cổ rất cứng: bổ hai tay hoặc dùng phép' },
  canh: { name: 'Thằn Lằn Giấy', hp: 70, dmg: 13, xp: 18, gold: 12, atk: ['shot', 'swing', 'shot'], rest: 1.8, reach: 4.4 },
  thap: { name: 'Tháp Gạch Nhún', hp: 95, dmg: 14, xp: 19, gold: 12, atk: ['swing', 'lob', 'heavy'], rest: 1.8, reach: 3.4 },
  xuc: { name: 'Xúc Xắc Cáu', hp: 98, dmg: 14, xp: 20, gold: 14, atk: ['heavy', 'sweep', 'swing'], rest: 1.8, reach: 3.4 },
  co: { name: 'Quân Tốt Nổi Loạn', hp: 90, dmg: 15, xp: 21, gold: 14, atk: ['swing', 'swing', 'snipe'], rest: 1.7, reach: 3.5 },
  hop: { name: 'Hộp Hù', hp: 108, dmg: 15, xp: 24, gold: 45, atk: ['swing', 'shot'], rest: 1.8, reach: 3.1 },
  thobu: { name: 'Thỏ Bự', hp: 760, dmg: 17, xp: 130, gold: 120, atk: ['swing', 'heavy', 'sweep', 'swing'], rest: 1.7, reach: 4.7, boss: true, drop: 'bua' },
  sieu: { name: 'Siêu Cảnh Sát', hp: 860, dmg: 18, xp: 190, gold: 180, atk: ['heavy', 'flash', 'swing', 'snipe', 'sweep'], rest: 1.6, reach: 5, boss: true, drop: 'lop', armor: 0.35 },
  baochua: { name: 'Bạo Chúa Dây Cót', hp: 880, dmg: 18, xp: 230, gold: 210, atk: ['swing', 'sweep', 'heavy', 'swing', 'shot'], rest: 1.6, reach: 5, boss: true, drop: 'xuong' },
  rubik: { name: 'Rubik Rối Trí', hp: 940, dmg: 19, xp: 240, gold: 220, atk: ['swing', 'shot', 'heavy', 'sweep'], rest: 1.9, reach: 5.2, boss: true, drop: 'gkhoi', armor: 0.6, cube: true, tip: 'Ra đòn theo mũi tên để xoay từng lớp. Giải xong là nó choáng' },
  rong: { name: 'Rồng Lắp Ráp', hp: 980, dmg: 20, xp: 280, gold: 260, atk: ['sweep', 'swing', 'volley', 'heavy', 'shot'], rest: 1.4, reach: 5.4, boss: true, drop: 'vong' },
  camap: { name: 'Cá Mập Bơm Hơi', hp: 104, dmg: 15, xp: 23, gold: 15, atk: ['swing', 'heavy', 'swing'], rest: 1.7, reach: 3.6 },
  cua: { name: 'Cua Càng To', hp: 118, dmg: 15, xp: 25, gold: 16, atk: ['swing', 'sweep', 'swing'], rest: 1.8, reach: 3.4, armor: 0.6, tip: 'Mai cứng: bổ hoặc móc lên để lật ngửa' },
  sua: { name: 'Sứa Đèn Ngủ', hp: 82, dmg: 13, xp: 24, gold: 15, atk: ['flash', 'shot', 'swing'], rest: 1.9, reach: 4.2 },
  bogo: { name: 'Burger Há Mồm', hp: 130, dmg: 16, xp: 27, gold: 18, atk: ['swing', 'volley', 'heavy'], rest: 1.9, reach: 3.5 },
  donut: { name: 'Donut Lăn', hp: 92, dmg: 14, xp: 20, gold: 14, atk: ['sweep', 'swing'], rest: 1.7, reach: 3.5 },
  kem: { name: 'Kem Ba Viên', hp: 100, dmg: 15, xp: 25, gold: 16, atk: ['lob', 'shot', 'swing'], rest: 1.8, reach: 3.7 },
  ufo: { name: 'Đĩa Bay Cọc Cạch', hp: 88, dmg: 15, xp: 27, gold: 17, atk: ['snipe', 'volley', 'shot'], rest: 1.8, reach: 4.4 },
  tenlua: { name: 'Tên Lửa Nóng Tính', hp: 105, dmg: 17, xp: 27, gold: 17, atk: ['heavy', 'shot', 'heavy'], rest: 1.8, reach: 3.8 },
  alien: { name: 'Bé Xanh Hành Tinh', hp: 112, dmg: 15, xp: 27, gold: 18, atk: ['shot', 'swing', 'snipe'], rest: 1.7, reach: 3.8 },
  trong: { name: 'Trống Con', hp: 120, dmg: 16, xp: 28, gold: 18, atk: ['swing', 'heavy', 'swing'], rest: 1.6, reach: 3.3 },
  dan: { name: 'Ghi-ta Gỗ', hp: 108, dmg: 16, xp: 28, gold: 18, atk: ['volley', 'sweep', 'swing'], rest: 1.7, reach: 3.7 },
  loa: { name: 'Loa Thùng', hp: 136, dmg: 15, xp: 30, gold: 20, atk: ['flash', 'volley', 'heavy'], rest: 1.9, reach: 3.7 },
  mavai: { name: 'Ma Khăn Trải Giường', hp: 92, dmg: 16, xp: 30, gold: 19, atk: ['swing', 'flash', 'swing'], rest: 1.7, reach: 3.7, tip: 'Vũ khí xuyên qua người nó: dùng phép để nó hiện hình' },
  bingo: { name: 'Bí Ngô Con', hp: 126, dmg: 17, xp: 30, gold: 20, atk: ['lob', 'swing', 'heavy'], rest: 1.7, reach: 3.5 },
  doi: { name: 'Dơi Giấy Bồi', hp: 90, dmg: 16, xp: 30, gold: 20, atk: ['swing', 'shot', 'volley'], rest: 1.5, reach: 4 },
  camapxanh: { name: 'Cá Mập Mắt To', hp: 96, dmg: 15, xp: 23, gold: 15, atk: ['swing', 'volley', 'swing'], rest: 1.7, reach: 3.7 },
  trongvang: { name: 'Trống Vàng', hp: 124, dmg: 16, xp: 28, gold: 18, atk: ['heavy', 'flash', 'swing'], rest: 1.7, reach: 3.4 },
  // plastic animals
  bo: { name: 'Bò Sữa', hp: 62, dmg: 9, xp: 11, gold: 7, atk: ['swing', 'shot'], rest: 2.4, reach: 3.5 },
  cuu: { name: 'Cừu Xù', hp: 56, dmg: 8, xp: 10, gold: 6, atk: ['swing', 'heavy'], rest: 2.3, reach: 3.3 },
  huou: { name: 'Hươu Cao Cổ', hp: 66, dmg: 10, xp: 13, gold: 8, atk: ['sweep', 'swing'], rest: 2.2, reach: 3.7 },
  bao: { name: 'Báo Đốm', hp: 54, dmg: 11, xp: 13, gold: 8, atk: ['swing', 'swing', 'sweep'], rest: 1.8, reach: 3.7 },
  gautrang: { name: 'Gấu Trắng', hp: 78, dmg: 11, xp: 14, gold: 9, atk: ['heavy', 'swing'], rest: 2.3, reach: 3.2 },
  nguavan: { name: 'Ngựa Vằn', hp: 60, dmg: 10, xp: 13, gold: 8, atk: ['heavy', 'swing', 'swing'], rest: 1.9, reach: 3.6 },
  tegiac: { name: 'Tê Giác', hp: 92, dmg: 13, xp: 17, gold: 11, atk: ['heavy', 'heavy', 'swing'], rest: 2.2, reach: 3.8, armor: 0.4, tip: 'Da dày: bổ hai tay' },
  sutu: { name: 'Vua Sư Tử', hp: 740, dmg: 15, xp: 130, gold: 130, atk: ['swing', 'heavy', 'volley', 'swing', 'sweep'], rest: 1.8, reach: 4.8, boss: true, drop: 'bom' },
  // see-through rubber dinosaurs
  rexcam: { name: 'Rex Cam', hp: 92, dmg: 13, xp: 18, gold: 12, atk: ['swing', 'heavy', 'swing'], rest: 1.9, reach: 3.7 },
  parahong: { name: 'Para Hồng', hp: 78, dmg: 11, xp: 17, gold: 11, atk: ['volley', 'swing'], rest: 1.9, reach: 3.7, tip: 'Dẻo quá nên tách làm hai' },
  paracam: { name: 'Para Đốm Xanh', hp: 86, dmg: 12, xp: 17, gold: 11, atk: ['sweep', 'shot', 'swing'], rest: 1.8, reach: 3.7 },
  codai: { name: 'Cổ Dài Vàng', hp: 104, dmg: 13, xp: 19, gold: 13, atk: ['sweep', 'heavy'], rest: 2.1, reach: 3.8 },
  basung: { name: 'Ba Sừng Thạch', hp: 108, dmg: 14, xp: 20, gold: 13, atk: ['heavy', 'swing'], rest: 2, reach: 3.7, armor: 0.4, tip: 'Khiên cổ dày: bổ hai tay' },
  lunggai: { name: 'Lưng Gai Tím', hp: 100, dmg: 13, xp: 20, gold: 13, atk: ['volley', 'sweep', 'swing'], rest: 2, reach: 3.6 },
  vaylam: { name: 'Vây Lam', hp: 850, dmg: 17, xp: 200, gold: 190, atk: ['swing', 'volley', 'sweep', 'heavy', 'shot'], rest: 1.6, reach: 5, boss: true, drop: 'gvay' },
  // cars with faces
  xebu: { name: 'Xe Mũi Xanh', hp: 92, dmg: 14, xp: 20, gold: 13, atk: ['heavy', 'swing'], rest: 1.9, reach: 3.8 },
  xechua: { name: 'Cứu Hỏa Cau Có', hp: 108, dmg: 14, xp: 22, gold: 15, atk: ['volley', 'heavy', 'swing'], rest: 1.9, reach: 3.8 },
  xebanh: { name: 'Xe Bánh Khủng', hp: 118, dmg: 16, xp: 23, gold: 15, atk: ['heavy', 'sweep'], rest: 1.9, reach: 3.9 },
  maybay: { name: 'Trực Thăng Nháy Mắt', hp: 84, dmg: 13, xp: 22, gold: 14, atk: ['flash', 'swing', 'shot'], rest: 1.8, reach: 3.8 },
  xebuyt: { name: 'Buýt Vàng', hp: 120, dmg: 14, xp: 22, gold: 15, atk: ['flash', 'heavy', 'swing'], rest: 2, reach: 3.8 },
  xetron: { name: 'Xe Trộn', hp: 116, dmg: 15, xp: 23, gold: 15, atk: ['lob', 'swing', 'lob'], rest: 1.9, reach: 3.8 },
  xexuc: { name: 'Xe Xúc', hp: 124, dmg: 16, xp: 24, gold: 16, atk: ['heavy', 'swing', 'lob'], rest: 2, reach: 3.7, armor: 0.45, tip: 'Gầu chắn trước mặt: bổ hai tay' },
  xekl: { name: 'Xe Khủng Long', hp: 960, dmg: 19, xp: 270, gold: 260, atk: ['heavy', 'swing', 'volley', 'sweep', 'heavy'], rest: 1.5, reach: 5.2, boss: true, drop: 'xich', armor: 0.3 },
  // soft toys
  voibong: { name: 'Voi Bông', hp: 112, dmg: 15, xp: 25, gold: 16, atk: ['volley', 'swing', 'heavy'], rest: 1.9, reach: 3.6 },
  kemhong: { name: 'Xoáy Hồng', hp: 98, dmg: 14, xp: 24, gold: 15, atk: ['lob', 'swing', 'shot'], rest: 1.8, reach: 3.5 },
  baunhung: { name: 'Bầu Nhung', hp: 110, dmg: 15, xp: 24, gold: 16, atk: ['swing', 'heavy'], rest: 1.7, reach: 3.4 },
  daubong: { name: 'Dâu Bông', hp: 100, dmg: 15, xp: 24, gold: 16, atk: ['swing', 'shot', 'swing'], rest: 1.7, reach: 3.4 },
  maybong: { name: 'Mây Dỗi', hp: 88, dmg: 15, xp: 26, gold: 17, atk: ['volley', 'lob', 'snipe'], rest: 1.8, reach: 4.2 },
  bobong: { name: 'Bơ Bông', hp: 116, dmg: 15, xp: 25, gold: 16, atk: ['heavy', 'swing'], rest: 1.8, reach: 3.4 },
  meohs: { name: 'Mèo Hiệp Sĩ', hp: 1040, dmg: 20, xp: 360, gold: 340, atk: ['swing', 'sweep', 'swing', 'heavy', 'snipe'], rest: 1.4, reach: 5, boss: true, drop: 'kca', armor: 0.3 },
  // numbers and learning toys
  so5: { name: 'Số 5', hp: 104, dmg: 15, xp: 27, gold: 17, atk: ['swing', 'heavy'], rest: 1.7, reach: 3.5 },
  so3: { name: 'Số 3', hp: 100, dmg: 15, xp: 27, gold: 17, atk: ['swing', 'swing', 'sweep'], rest: 1.6, reach: 3.5 },
  so8: { name: 'Số 8', hp: 112, dmg: 15, xp: 28, gold: 18, atk: ['sweep', 'swing'], rest: 1.8, reach: 3.5, tip: 'Chặt đôi là ra hai con' },
  so2: { name: 'Số 2', hp: 100, dmg: 15, xp: 27, gold: 17, atk: ['shot', 'swing'], rest: 1.7, reach: 3.6 },
  chua: { name: 'Chữ A', hp: 106, dmg: 16, xp: 28, gold: 18, atk: ['heavy', 'flash', 'swing'], rest: 1.7, reach: 3.5 },
  chub: { name: 'Chữ B', hp: 114, dmg: 16, xp: 28, gold: 18, atk: ['lob', 'swing'], rest: 1.8, reach: 3.5 },
  coc: { name: 'Cốc Chồng', hp: 110, dmg: 16, xp: 28, gold: 18, atk: ['lob', 'heavy', 'swing'], rest: 1.8, reach: 3.5 },
  khoito: { name: 'Khối To', hp: 130, dmg: 17, xp: 30, gold: 20, atk: ['heavy', 'swing'], rest: 2, reach: 3.5, armor: 0.5, tip: 'Khối ghép chặt: bổ hai tay' },
  butho: { name: 'Bút Hổ Nói', hp: 98, dmg: 16, xp: 29, gold: 19, atk: ['snipe', 'volley', 'swing'], rest: 1.7, reach: 3.7 },
  chongchong: { name: 'Chong Chóng Tàu', hp: 108, dmg: 16, xp: 29, gold: 19, atk: ['sweep', 'volley', 'sweep'], rest: 1.7, reach: 3.6 },
  meophone: { name: 'Điện Thoại Mèo', hp: 1100, dmg: 21, xp: 430, gold: 410, atk: ['swing', 'flash', 'volley', 'heavy', 'snipe'], rest: 1.4, reach: 5, boss: true, drop: 'nghe' },
  bachtuoc: { name: 'Bạch Tuộc Bồn Tắm', hp: 1000, dmg: 19, xp: 320, gold: 300, atk: ['swing', 'volley', 'sweep', 'flash', 'heavy'], rest: 1.5, reach: 5, boss: true, drop: 'neo' },
  banhkem: { name: 'Bánh Kem Nổi Giận', hp: 1040, dmg: 20, xp: 360, gold: 340, atk: ['swing', 'lob', 'heavy', 'volley', 'flash'], rest: 1.5, reach: 4.9, boss: true, drop: 'dia' },
  saotho: { name: 'Vua Sao Thổ', hp: 1060, dmg: 20, xp: 400, gold: 380, atk: ['volley', 'sweep', 'snipe', 'heavy', 'lob'], rest: 1.4, reach: 5.2, boss: true, drop: 'gsao' },
  duongcam: { name: 'Đại Dương Cầm', hp: 1120, dmg: 21, xp: 440, gold: 420, atk: ['heavy', 'volley', 'flash', 'sweep', 'snipe'], rest: 1.4, reach: 5.2, boss: true, drop: 'duoi', armor: 0.3 },
  vuabi: { name: 'Vua Bí Ngô', hp: 1160, dmg: 22, xp: 500, gold: 480, atk: ['swing', 'lob', 'flash', 'heavy', 'volley', 'sweep'], rest: 1.3, reach: 5.2, boss: true, drop: 'liem' },
  // the living room at Christmas: toys that fell off the tree, and the lady of the house. grow: [health, damage] gained per level, so the room is a fair fight for anyone
  nguoituyet: { name: 'Người Tuyết', grow: [0.035, 0.028], hp: 58, dmg: 9, xp: 11, gold: 8, atk: ['lob', 'swing', 'shot'], rest: 2.1, reach: 3.5 },
  banhgung: { name: 'Bánh Gừng', grow: [0.035, 0.028], hp: 52, dmg: 9, xp: 10, gold: 7, atk: ['swing', 'swing', 'sweep'], rest: 1.9, reach: 3.3 },
  quachau: { name: 'Quả Châu', grow: [0.035, 0.028], hp: 50, dmg: 9, xp: 11, gold: 8, atk: ['flash', 'volley', 'swing'], rest: 2.1, reach: 3.5 },
  kephat: { name: 'Lính Kẹp Hạt', grow: [0.035, 0.028], hp: 66, dmg: 10, xp: 13, gold: 9, atk: ['heavy', 'swing', 'sweep'], rest: 2, reach: 3.4, armor: 0.3 },
  dmd: { name: 'DMD', grow: [0.018, 0.01], love: true, hp: 900, dmg: 15, xp: 170, gold: 170, atk: ['swing', 'fire', 'word', 'dep', 'count', 'burn', 'flash', 'heavy', 'fire'], rest: 1.7, reach: 5, far: 2.6, size: 1.22, boss: true, drop: 'dep', tip: 'Đồ chơi bừa bộn. Mẹ về rồi.' },
};
// Seven ways to hurt a toy. Sword and fists share the first three, so both can use every weakness.
export const TYPES = { cut: ['Chém', '⚔️', 'Đấm vòng'], stab: ['Đâm', '🗡️', 'Đấm thẳng'], smash: ['Bổ', '🔨', 'Móc lên'], fire: ['Lửa', '🔥'], ice: ['Băng', '❄️'], zap: ['Sét', '⚡'], wave: ['Sóng và gió', '🌀'] };
export const BODY = new Set(['cut', 'stab', 'smash']);
// weak to, tough against, and how it must be handled
export const TRAITS = {
  fly: 'Bay trên cao: đánh tay yếu đi. Bắn, sét hoặc sóng làm nó rơi xuống', ghost: 'Vũ khí xuyên qua người. Trúng phép là hiện hình 4 giây', flip: 'Mai cứng. Bổ, móc lên hoặc sóng làm nó lật ngửa', split: 'Gục là tách thành hai con nhỏ', fuse: 'Gần gục thì châm ngòi: hạ nhanh trước khi nó nổ',
};
for (const [id, w, s, trait] of [
  ['khi', 'cut wave', 'stab'], ['vit', 'zap stab', 'wave'], ['ech', 'ice cut', 'smash'], ['moto', 'smash ice', 'cut'], ['xe', 'smash zap', 'cut'], ['bay', 'wave fire', 'smash', 'fly'], ['cuuhoa', 'zap stab', 'fire'], ['khung', 'ice stab', 'wave'], ['sung', 'smash wave', 'stab'], ['canh', 'fire zap', 'smash', 'fly'], ['robo', 'zap smash', 'fire'], ['thap', 'smash cut', 'ice'], ['khoi', 'smash fire', 'cut'], ['quay', 'stab ice', 'cut'], ['xuc', 'smash wave', 'fire'], ['co', 'cut zap', 'stab'], ['hop', 'cut fire', ''],
  ['camap', 'zap stab', 'ice'], ['cua', 'smash ice', 'cut', 'flip'], ['sua', 'cut ice', 'zap', 'fly'], ['bogo', 'cut ice', 'fire'], ['donut', 'stab cut', 'smash', 'split'], ['kem', 'fire smash', 'ice'], ['ufo', 'zap wave', 'smash', 'fly'], ['tenlua', 'ice cut', 'fire', 'fuse'], ['alien', 'smash fire', 'wave'], ['trong', 'stab cut', 'wave'], ['dan', 'cut fire', 'wave'], ['loa', 'stab ice', 'wave'], ['mavai', 'fire wave', 'ice', 'ghost'], ['bingo', 'smash cut', 'fire'], ['doi', 'wave zap', 'smash', 'fly'],
  ['thobu', 'cut ice', 'smash'], ['sieu', 'zap smash', 'cut'], ['baochua', 'ice stab', 'wave'], ['rubik', 'wave zap', 'ice'], ['rong', 'smash zap', 'ice'], ['bachtuoc', 'zap cut', 'ice'], ['banhkem', 'cut wave', 'smash'], ['saotho', 'ice wave', 'fire'], ['duongcam', 'smash cut', 'wave'], ['vuabi', 'zap cut', 'fire'],
  ['camapxanh', 'zap smash', 'ice'], ['trongvang', 'stab fire', 'wave'], ['bo', 'cut wave', 'ice'], ['cuu', 'fire cut', 'smash'], ['huou', 'smash ice', 'stab'], ['bao', 'stab ice', 'cut'], ['gautrang', 'fire stab', 'ice'], ['nguavan', 'zap cut', 'wave'], ['tegiac', 'smash zap', 'stab'], ['sutu', 'ice smash', 'fire'],
  ['rexcam', 'ice cut', 'smash'], ['parahong', 'cut fire', 'smash', 'split'], ['paracam', 'stab zap', 'fire'], ['codai', 'smash cut', 'wave'], ['basung', 'smash fire', 'stab'], ['lunggai', 'stab wave', 'cut'], ['vaylam', 'zap fire', 'ice'],
  ['xebu', 'smash ice', 'cut'], ['xechua', 'zap stab', 'fire'], ['xebanh', 'stab ice', 'smash'], ['maybay', 'wave cut', 'smash'], ['xebuyt', 'smash zap', 'cut'], ['xetron', 'fire stab', 'wave'], ['xexuc', 'smash zap', 'stab'], ['xekl', 'ice smash', 'wave'],
  ['voibong', 'cut fire', 'smash'], ['kemhong', 'ice cut', 'smash'], ['baunhung', 'stab fire', 'smash'], ['daubong', 'cut ice', 'smash'], ['maybong', 'wave zap', 'smash', 'fly'], ['bobong', 'cut stab', 'smash', 'split'], ['meohs', 'zap stab', 'cut'],
  ['so5', 'cut wave', 'fire'], ['so3', 'smash zap', 'ice'], ['so8', 'cut fire', 'stab', 'split'], ['so2', 'stab ice', 'wave'], ['chua', 'smash wave', 'cut'], ['chub', 'stab zap', 'smash'], ['coc', 'smash wave', 'ice'], ['khoito', 'smash fire', 'cut'], ['butho', 'cut ice', 'zap'], ['chongchong', 'stab zap', 'wave'], ['meophone', 'cut wave', 'zap'],
  ['nguoituyet', 'fire smash', 'ice'], ['banhgung', 'cut ice', 'fire'], ['quachau', 'stab zap', 'wave'], ['kephat', 'smash fire', 'stab'], ['dmd', 'ice wave', 'fire'],
]) Object.assign(FOES[id], { weak: w.split(' '), hard: s.split(' ').filter(Boolean), trait });
export const affinity = (F, t, extra = 0) => (F.weak.includes(t) ? (F.boss ? 1.3 : 1.5) + extra : F.hard.includes(t) ? 0.65 : 1);
// Every place holds one family of toys and nothing else.
export const DUNGEONS = [
  { id: 'giuong', name: 'Hầm Gầm Giường', kin: 'Thú đồ chơi', lv: 1, rooms: 5, foes: ['khi', 'vit', 'ech'], boss: 'thobu', tip: 'Khỉ gõ chũm chọe, vịt phun bóng và một con thỏ đang dỗi.' },
  { id: 'pho', name: 'Phố Thảm', kin: 'Xe cộ', lv: 5, rooms: 6, foes: ['moto', 'xe', 'bay', 'cuuhoa'], boss: 'sieu', tip: 'Xe máy phóng ẩu, cảnh sát đồ chơi đuổi theo.' },
  { id: 'rung', name: 'Thung Lũng Khủng Long', kin: 'Khủng long', lv: 8, rooms: 6, foes: ['khung', 'sung', 'canh'], boss: 'baochua', tip: 'Vặn cót cả bầy. Con lớn nhất đội vương miện.' },
  { id: 'lau', name: 'Lâu Đài Xếp Hình', kin: 'Khối xếp hình', lv: 11, rooms: 7, foes: ['robo', 'thap', 'khoi'], boss: 'rong', tip: 'Mọi bức tường đều có thể đứng dậy đánh bạn.' },
  { id: 'ke', name: 'Kệ Giải Đố', kin: 'Trò chơi trí tuệ', lv: 14, rooms: 7, foes: ['quay', 'xuc', 'co'], boss: 'rubik', tip: 'Xúc xắc, quân cờ, con quay, và một khối Rubik tự xáo.' },
  { id: 'bien', name: 'Bồn Tắm Dậy Sóng', kin: 'Đồ chơi biển', lv: 17, rooms: 7, foes: ['camap', 'camapxanh', 'cua', 'sua'], boss: 'bachtuoc', tip: 'Cá mập bơm hơi, cua lật ngửa, và tám cái vòi dưới bọt xà phòng.' },
  { id: 'bep', name: 'Bàn Ăn Nổi Loạn', kin: 'Đồ ăn', lv: 20, rooms: 7, foes: ['bogo', 'donut', 'kem'], boss: 'banhkem', tip: 'Bữa phụ quay ra ăn bạn. Bánh kem ba tầng đứng cuối bàn.' },
  { id: 'vutru', name: 'Trần Nhà Vũ Trụ', kin: 'Vũ trụ', lv: 23, rooms: 8, foes: ['ufo', 'alien', 'tenlua'], boss: 'saotho', tip: 'Đĩa bay bắn tỉa, tên lửa châm ngòi. Chuẩn bị Lưới Phép.' },
  { id: 'nhac', name: 'Phòng Nhạc Lạc Nhịp', kin: 'Nhạc cụ', lv: 26, rooms: 8, foes: ['trong', 'trongvang', 'dan', 'loa'], boss: 'duongcam', tip: 'Dàn nhạc chơi sai nhịp, và chơi rất to.' },
  { id: 'ma', name: 'Đêm Bí Ngô', kin: 'Ma quái', lv: 29, rooms: 8, foes: ['mavai', 'bingo', 'doi'], boss: 'vuabi', tip: 'Ma xuyên tường, dơi giấy, và một ông vua đội mũ phù thủy.' },
  // home: the second shelf, copied from the family's own toys. It has a chain of its own, open from the start. Add at the end only: saves count wins by place in this list.
  { id: 'thu', home: true, name: 'Sở Thú Nhựa', kin: 'Thú nhựa', lv: 1, rooms: 5, foes: ['bo', 'cuu', 'huou', 'bao', 'gautrang', 'nguavan', 'tegiac'], boss: 'sutu', tip: 'Chuồng quên khóa.' },
  { id: 'thach', home: true, name: 'Vịnh Thạch', kin: 'Khủng long thạch', lv: 5, rooms: 6, foes: ['rexcam', 'paracam', 'parahong', 'codai', 'lunggai', 'basung'], boss: 'vaylam', tip: 'Trong veo, dẻo, và rất cáu.' },
  { id: 'gara', home: true, name: 'Gara Mặt Cười', kin: 'Xe có mặt', lv: 10, rooms: 7, foes: ['xebu', 'maybay', 'xechua', 'xebanh', 'xebuyt', 'xetron', 'xexuc'], boss: 'xekl', tip: 'Cười thế thôi chứ húc thật.' },
  { id: 'bong', home: true, name: 'Ổ Thú Bông', kin: 'Thú bông', lv: 15, rooms: 7, foes: ['voibong', 'kemhong', 'baunhung', 'daubong', 'maybong', 'bobong'], boss: 'meohs', tip: 'Mềm, nhưng ông mèo có kiếm cá.' },
  { id: 'hoc', home: true, name: 'Góc Học Số', kin: 'Số và chữ', lv: 20, rooms: 8, foes: ['so5', 'so3', 'so8', 'so2', 'coc', 'butho', 'chua', 'chub', 'chongchong', 'khoito'], boss: 'meophone', tip: 'Reng reng. Đừng nhấc máy.' },
  // open from the start, a chain of one. scale: as strong as whoever walks in
  { id: 'khach', won: 'LÀM HÒA RỒI!', home: 'me', scale: true, name: 'Phòng Khách Giáng Sinh', kin: 'Đồ trang trí', lv: 1, rooms: 5, foes: ['nguoituyet', 'banhgung', 'quachau', 'kephat'], boss: 'dmd', tip: 'Đồ chơi bừa bộn. Mẹ về rồi.' },
];
export const fit = (D, h) => (D.scale ? { ...D, lv: clamp(h.lv - 1, D.lv, 30) } : D);
export const isOpen = (h, i) => !DUNGEONS[i - 1] || DUNGEONS[i - 1].home !== DUNGEONS[i].home || h.clears[i - 1] > 0;
// No last room. A boss every fifth one; then the place and the whole family of toys change.
// The pilot: three small rooms that teach by doing. Nothing in it can beat you, and it is never saved half way.
export const PILOT = { id: 'giuong', tut: true, name: 'Màn Tập Sự', kin: 'Thú đồ chơi', lv: 1, rooms: 3, foes: ['khi', 'vit', 'ech'], boss: 'thobu', tip: 'Dùng hết những gì vừa học' };
export const PILOT_MAP = { rows: 2, cells: [['fight', 'fight', 'chest'], ['spring', 'fight', 'chest']], up: [[false, true, false], [false, true, false]], boss: 1, size: [0, 1].map(() => [[2, 3], [2, 3], [2, 3]]) };
export const ENDLESS = { id: 'vo', name: 'Thùng Đồ Chơi Vô Tận', lv: 3, rooms: Infinity, endless: true, tip: 'Cứ 5 phòng gặp một trùm, rồi đổi sang chủ đề khác.' };
export const world = (D, n) => (D.endless ? DUNGEONS[Math.floor((n - 1) / 5) % DUNGEONS.length] : D);
export const place = (D, n) => world(D, n).id;
// The Rubik boss. A turn: axis, layer -1..1, direction. way: how the front of that layer moves on screen, which is also the blow that turns it.
export const CUBE = {
  turns: 4, open: 4.5,
  way: (m) => (m.ax === 'y' ? (m.dir > 0 ? 'R' : 'L') : m.dir > 0 ? 'D' : 'U'), undo: (m) => ({ ...m, dir: -m.dir }),
  random(style, last, R) { for (;;) { const m = { ax: R() < 0.5 ? 'x' : 'y', layer: Math.floor(R() * 3) - 1, dir: R() < 0.5 ? 1 : -1 }; if (style === 'fist' && CUBE.way(m) === 'D') continue; if (last && last.ax === m.ax && last.layer === m.layer) continue; return m; } }, // fists have no downward punch
  // which way a blow pushes, null when it pushes nothing round
  push: (e, axis) => (e.type === 'slash' ? axis(e.deg) : e.type === 'slam' ? 'D' : e.type === 'punch' ? (e.kind === 'upper' ? 'U' : e.kind === 'hook' ? (e.side > 0 ? 'L' : 'R') : null) : null),
};
export const scale = (lv) => ({ hp: 2.7 * (1 + 0.2 * (lv - 1) + 0.005 * (lv - 1) ** 2), dmg: 1.2 * (1 + 0.1 * (lv - 1) + 0.003 * (lv - 1) ** 2), rest: 1 - Math.min(0.32, 0.011 * lv), xp: 1 + 0.16 * (lv - 1), gold: 1 + 0.13 * (lv - 1) });
export const grown = (F, lv) => { if (!F.grow) return F; const n = lv - 1, [a, b] = F.grow, k = 1 + 0.07 * n; return { ...F, hp: F.hp * (1 + a * n), dmg: F.dmg * (1 + b * n), xp: F.xp * k, gold: F.gold * k }; };
export const need = (lv) => Math.round(38 + 26 * (lv - 1) ** 1.35);

export const fresh = (cls = 'long') => ({ v: 1, cls, lv: 1, xp: 0, pts: 0, gold: 60, ...CLASSES[cls].base, own: [...Object.values(START), 'bang'], gear: { ...START }, spells: ['fire'], potions: 2, bits: 0, up: {}, tree: {}, clears: DUNGEONS.map(() => 0), stars: DUNGEONS.map(() => 0), skill: {}, best: 0, lefty: false, trained: false, tut: false });
// Upgraded gear: a better copy of the item. Eight steps each, paid in gold and screws.
export const UPS = 8;
export function tuned(h, id) { const it = ITEMS[id], n = h.up?.[id] ?? 0; if (!n && !it.grow) return it; const o = { ...it }; if (it.atk) o.atk = (it.atk + (it.grow ?? 0) * (h.lv - 1)) * (1 + 0.09 * n) + n; if (it.shot) o.shot = it.shot * (1 + 0.1 * n); if (it.def) o.def = it.def + (1 - it.def) * 0.07 * n; if (it.slot === 'armor') o.hp = it.hp * (1 + 0.1 * n) + 9 * n; if (it.slot === 'charm') for (const k of ['mana', 'leech', 'feed', 'fury', 'gold']) if (it[k]) o[k] = it[k] * (1 + 0.1 * n); return o; }
export function upCost(h, id) { const it = ITEMS[id], n = h.up[id] ?? 0; if (BARE.includes(id) || n >= UPS) return null; const worth = it.atk ? it.atk * 5 : it.hp ? it.hp : it.def ? (it.def - 0.6) * 500 : 90; return { gold: Math.round((70 + worth) * (0.7 + n * 0.55)), bits: 2 + n * 2 }; }
export function upgrade(h, id) { const c = upCost(h, id); if (!h.own.includes(id) || !c) return 'Đã tối đa'; if (h.bits < c.bits) return 'Thiếu ốc vít'; if (h.gold < c.gold) return 'Thiếu vàng'; h.bits -= c.bits; h.gold -= c.gold; h.up[id] = (h.up[id] ?? 0) + 1; return null; }
export const points = (h) => h.lv - 1 - spent(h.cls, h.tree); // skill points left: one per level
export const respecCost = (h) => (h.lv < 8 ? 0 : h.lv * 25);
export function respec(h) { const c = respecCost(h); if (!spent(h.cls, h.tree)) return 'Chưa học gì'; if (h.gold < c) return 'Thiếu vàng'; h.gold -= c; h.tree = {}; return null; }
export function derive(h, cards = {}, extra = []) { // cards and extra: what this run adds on top
  const g = Object.fromEntries(Object.entries(h.gear).map(([k, id]) => [k, tuned(h, id)])), K = CLASSES[h.cls], m = mods(h.cls, h.tree, cards, [...Object.values(g).map((it) => it.fx), ...extra]);
  return { m, style: g.weapon.style ?? 'sword', hp: Math.round((90 + h.vit * 14 + (g.armor.hp ?? 0) + h.lv * 4) * K.hp * (1 + m.hp)), atk: (8 + h.str * 2.6 + g.weapon.atk) * K.atk * (1 + m.atk), spell: (14 + h.wis * 4.6 + h.lv) * K.spell * (1 + m.spell), mana: Math.round((50 + h.wis * 6) * K.mana * (1 + m.mana)), regen: 2.2 * K.regen * (1 + (g.charm.mana ?? 0) + m.regen),
    crit: clamp(0.04 + h.agi * 0.012 + (g.weapon.crit ?? 0) + K.crit + m.crit, 0, 0.75), parry: clamp(0.34 + h.agi * 0.012, 0.34, 0.55), take: K.take * Math.max(0.5, 1 - m.take), slam: K.slam + m.slam, echo: (K.echo ?? 0) + m.echo, tame: !!K.tame, scrap: K.scrap ?? 0, morph: !!K.morph,
    def: g.shield.def + (1 - g.shield.def) * clamp(h.vit * 0.015, 0, 0.4), stun: 1.7 + (g.shield.stun ?? 0) + m.stun, heal: g.shield.regen ?? 0, burn: g.weapon.burn ?? 0, slow: g.weapon.slow ?? 0, leech: (g.charm.leech ?? 0) + m.leech, feed: (g.charm.feed ?? 0) + m.feed, fury: 1 + (g.charm.fury ?? 0), gold: 1 + (g.charm.gold ?? 0) + m.gold, gun: g.gun };
}
export function gain(h, xp) { let ups = 0; h.xp += Math.round(xp); while (h.xp >= need(h.lv) && h.lv < 40) { h.xp -= need(h.lv); h.lv++; h.pts += 3; ups++; } return ups; }
export function spend(h, stat) { if (h.pts < 1 || !(stat in STATS)) return false; h.pts--; h[stat]++; return true; }

// Practice makes the move stronger: every try adds its accuracy, five stars at 60 perfect ones.
export const practice = (h, id, q) => { h.skill[id] = Math.round(((h.skill[id] ?? 0) + clamp(q, 0, 1)) * 100) / 100; };
export const mastery = (h, id) => Math.min(5, Math.floor(Math.sqrt((h.skill[id] ?? 0) / 2.4)));
export const bonus = (h, id) => 1 + mastery(h, id) * 0.06;

export function buy(h, kind, id) { // returns null when bought, or the reason it was not
  const it = kind === 'spell' ? SPELLS[id] : kind === 'potion' ? { price: POTION } : ITEMS[id]; if (!it || it.price === undefined) return 'Không bán';
  if (kind === 'spell' ? h.spells.includes(id) : kind === 'item' && h.own.includes(id)) return 'Đã có'; if (kind === 'potion' && h.potions >= POTIONS) return 'Túi đầy';
  if (h.lv < (it.lv ?? 1)) return `Cần cấp ${it.lv}`; if (h.gold < it.price) return 'Thiếu vàng';
  h.gold -= it.price; if (kind === 'spell') h.spells.push(id); else if (kind === 'potion') h.potions++; else { h.own.push(id); h.gear[it.slot] = id; } return null;
}
export const equip = (h, id) => { if (!h.own.includes(id)) return false; h.gear[ITEMS[id].slot] = id; return true; };
export function reward(h, id) { if (h.own.includes(id)) { h.gold += 120; h.bits += 5; return false; } h.own.push(id); h.gear[ITEMS[id].slot] = id; return true; }

export const KINDS = { fight: ['Đồ chơi quậy', '⚔'], elite: ['Đầu gấu', '★'], chest: ['Hộp quà', '◆'], spring: ['Quầy sữa', '✚'], boss: ['Trùm', '♛'], gone: ['Đã qua', '✓'], train: ['Phòng tập', 'M1 9h3v6H1zM5 6h3v12H5zM8 10.6h8v2.8H8zM16 6h3v12h-3zM20 9h3v6h-3z'] }; // name and sign; a sign that starts with M is drawn, the rest are letters
// The way to the boss: rows of three rooms side by side, not one cell left empty. Left and right doors join neighbours, a door ahead climbs one row, and the boss waits above the last.
// A row can lack one way up, never two, so every room can be entered and no choice is a dead end.
export const SIZES = [[3, 4], [4, 4], [4, 5], [5, 5], [6, 5], [6, 6]]; // floor tiles, wide by deep
export const rowsOf = (D) => (D.endless ? 4 : Math.max(3, D.rooms - 1));
export function maze(rows, seed) {
  let a = seed >>> 0; const R = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const row = [0, 1, 2], one = () => Math.floor(R() * 3), boss = one(), cells = [], up = [], drill = {}, W = Object.keys(WORK); let calm = true, nth = Math.floor(R() * W.length);
  for (let r = 0; r < rows; r++) {
    const quiet = !calm && R() < 0.85 ? one() : -1, wall = R() < 0.42 ? one() : -1, gym = !r ? (R() < 0.5 ? 0 : 2) : R() < 0.55 ? one() : -1; calm = false; // gym: a way round the fighting, always one next to the start
    cells.push(row.map((c) => { if (r === 0 && c === 1) return 'fight'; if (c === quiet) { calm = true; return R() < 0.5 ? 'chest' : 'spring'; } if (c === gym) { drill[r * 3 + c] = W[(nth += 3) % W.length]; return 'train'; } return R() < (c === 1 ? 0.18 : 0.34) ? 'elite' : 'fight'; }));
    up.push(row.map((c) => (r === rows - 1 ? c === boss : c !== wall)));
  }
  return { rows, cells, up, boss, drill, size: Array.from({ length: rows }, () => [0, 0, 0].map(() => SIZES[Math.floor(R() * SIZES.length)])) };
}
export const floorOf = (D, n) => (D.endless ? Math.floor((n - 1) / 5) : 0), rowOf = (D, n) => (D.endless ? (n - 1) % 5 : n - 1); // the endless box draws a new map after every boss
// Where you can go from row r (0 at the start), column c: [direction, kind]. Directions: -1 left, 0 ahead, 1 right, 2 back.
export function ways(M, r, c, been = []) {
  if (r >= M.rows) return []; const kind = (q, k) => (been.includes(q * 3 + k) ? 'gone' : M.cells[q][k]);
  return [-1, 0, 1, 2].flatMap((s) => (s === 2 ? (r > 0 && M.up[r - 1][c] ? [[2, kind(r - 1, c)]] : []) : s ? (M.cells[r][c + s] ? [[s, kind(r, c + s)]] : []) : M.up[r][c] ? [[0, r + 1 === M.rows ? 'boss' : kind(r + 1, c)]] : []));
}
export const par = (D) => 40 + rowsOf(D) * 35; // seconds; quicker than this earns a star
export function squad(D, room, kind, R, [w, l] = [4, 5]) { // [foe, elite?] in the order they come in; a bigger room holds more of them
  D = world(D, room); if (kind === 'boss') return [[D.boss, false]]; const pick = () => D.foes[Math.floor(R() * Math.min(D.foes.length, 2 + room))];
  if (kind === 'elite') return [[pick(), true], ...(room > 2 ? [[pick(), false]] : [])]; return Array.from({ length: Math.min(5, 2 + Math.min(2, Math.floor(room / 2)) + (w * l > 24 ? 1 : 0) + (R() < 0.3 ? 1 : 0)) }, () => [pick(), false]);
}
export const foeLevel = (D, room, clears = 0) => D.lv + room * (D.endless ? 1.1 : 0.45) + clears * 2;

export function check(raw, cls = 'long') { // a save can be old or edited: keep only what makes sense
  const h = fresh(cls); if (!raw || typeof raw !== 'object') return h; const n = (v, lo, hi, d) => (Number.isFinite(v) ? clamp(Math.floor(v), lo, hi) : d);
  for (const [k, lo, hi] of [['lv', 1, 40], ['xp', 0, 1e6], ['pts', 0, 200], ['gold', 0, 1e7], ['str', 1, 150], ['vit', 1, 150], ['agi', 1, 150], ['wis', 1, 150], ['potions', 0, POTIONS], ['best', 0, 9999], ['bits', 0, 1e5]]) h[k] = n(raw[k], lo, hi, h[k]);
  if (Array.isArray(raw.own)) h.own = [...new Set([...h.own, ...raw.own.filter((i) => Object.hasOwn(ITEMS, i))])]; if (Array.isArray(raw.spells)) h.spells = [...new Set(['fire', ...raw.spells.filter((i) => Object.hasOwn(SPELLS, i))])];
  for (const s in START) if (h.own.includes(raw.gear?.[s]) && ITEMS[raw.gear[s]].slot === s) h.gear[s] = raw.gear[s];
  if (Array.isArray(raw.clears)) h.clears = h.clears.map((_, i) => n(raw.clears[i], 0, 999, 0)); if (Array.isArray(raw.stars)) h.stars = h.stars.map((_, i) => n(raw.stars[i], 0, 3, 0)); for (const k in raw.skill ?? {}) if (Number.isFinite(raw.skill[k])) h.skill[k] = clamp(raw.skill[k], 0, 1e5);
  for (const id in raw.up ?? {}) if (h.own.includes(id) && n(raw.up[id], 1, UPS, 0)) h.up[id] = n(raw.up[id], 1, UPS, 0);
  TREES[cls].forEach((b, i) => b.nodes.forEach((q, k) => { const v = n(raw.tree?.[i + q[0]], 0, RANKS[k], 0); if (v) h.tree[i + q[0]] = v; })); if (points(h) < 0) h.tree = {}; // more points than levels: hand them all back
  h.lefty = !!raw.lefty; h.trained = !!raw.trained; h.tut = !!raw.tut; return h;
}
const DAY = /^\d{4}-\d\d-\d\d$/, okDay = (q) => (q && DAY.test(q.key) && (q.won === null || DAY.test(q.won)) && Array.isArray(q.jobs) && q.jobs.length === 3 && q.jobs.every((j) => j && Object.hasOwn(JOBS, j.k) && Number.isFinite(j.n)) && Number.isFinite(q.streak) ? q : null);
// A run in progress, kept at every door: { cls, i, n, col, seed, been, cards, hp, mana, day, tally, loot }. Whatever looks wrong in it, there is no run.
export function checkRun(q, day) {
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, D = q && (q.i === 'hang' ? { rooms: 4 } : q.i === -1 ? ENDLESS : DUNGEONS[q.i]);
  if (!D || !Object.hasOwn(CLASSES, q.cls) || !int(q.n, 1, Math.min(rowsOf(D) + 1 + (D.endless ? 9994 : 0), 9999)) || !int(q.col, 0, 2) || !int(q.seed, 0, 2 ** 32 - 1) || !Array.isArray(q.been) || q.been.length > 60 || !q.been.every((v) => int(v, 0, 60)) || !(q.hp > 0) || !(q.mana >= 0) || (q.i === 'hang' && q.day !== day)) return null;
  const pick = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(ok));
  return { cls: q.cls, i: q.i, n: q.n, col: q.col, seed: q.seed, been: q.been, hp: q.hp, mana: q.mana, day: q.day, cards: pick(q.cards, ([id, n]) => Object.hasOwn(CARDS, id) && int(n, 1, 99)), tally: pick(q.tally, ([, v]) => Number.isFinite(v)), loot: Array.isArray(q.loot) ? q.loot.filter((id) => Object.hasOwn(ITEMS, id)) : [] };
}
export function load(raw) { // { cur, heroes: one per class, book: toys beaten, day: today's jobs, run: where you left off, mute, full: every hand trick in front of the camera, not only the five big moves }
  const day = today(okDay(raw?.day)); return { run: checkRun(raw?.run, day.key), mute: !!raw?.mute, full: !!raw?.full, cur: Object.hasOwn(CLASSES, raw?.cur ?? '') ? raw.cur : 'long', heroes: Object.fromEntries(Object.keys(CLASSES).map((c) => [c, check(raw?.heroes?.[c], c)])), book: Object.fromEntries(Object.keys(FOES).filter((id) => Number.isFinite(raw?.book?.[id])).map((id) => [id, clamp(Math.floor(raw.book[id]), 0, 1e6)])), day };
}
