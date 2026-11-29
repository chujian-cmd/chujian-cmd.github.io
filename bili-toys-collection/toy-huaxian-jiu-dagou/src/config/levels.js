const box = (x, y, w, h, angle = 0) => ({ x, y, w, h, angle });
// floor为脚下平台顶面。参考闭合支架有独立底托，可避免罩子被掀开后漏蜂。
const cage = (x, floor, half = 94) => [
  { x: x - half, y: floor - 9 }, { x: x - half, y: floor - 160 },
  { x: x - half + 22, y: floor - 180 }, { x: x + half - 22, y: floor - 180 },
  { x: x + half, y: floor - 160 }, { x: x + half, y: floor - 9 },
  { x: x - half, y: floor - 9 },
];
const specs = [
  { name: '叫声初体验', subtitle: '先搭稳，再听它叫', tip: '宽一点的底座，才接得住大嗓门。', floor: 910, x: 360, ink: 1000, count: 12, speed: 110,
    terrain: [box(360, 958, 510, 96), box(200, 898, 28, 24), box(520, 898, 28, 24)], hives: [[176, 420]] },
  { name: '双柱搭棚', subtitle: '借两根柱子，搭一个家', tip: '绕过柱顶比一根平盖更稳。', floor: 950, x: 360, ink: 950, count: 16, speed: 118,
    terrain: [box(360, 995, 510, 90), box(225, 879, 40, 142), box(495, 879, 40, 142)], hives: [[554, 410]] },
  { name: '斜坡滑罩', subtitle: '小心，罩子也会下滑', tip: '用坡底挡台接住滑动的防线。', floor: 947, x: 438, ink: 1100, count: 18, speed: 126,
    terrain: [box(198, 812, 240, 38, 0.34), box(440, 992, 310, 90), box(582, 923, 30, 48)], hives: [[178, 420]] },
  { name: '深坑回声', subtitle: '坑里有狗，坑外有蜂', tip: '让坑壁分担震动，别只悬在头顶。', floor: 990, x: 360, ink: 1000, count: 20, speed: 134,
    terrain: [box(360, 1030, 480, 80), box(164, 900, 76, 180), box(556, 900, 76, 180)], hives: [[360, 397]] },
  { name: '窄桥大嗓门', subtitle: '两边空空，重心稳稳', tip: '罩子偏一边，叫一声就容易翻。', floor: 875, x: 360, ink: 1150, count: 22, speed: 142,
    terrain: [box(360, 923, 125, 96), box(360, 1040, 45, 138)], hives: [[540, 420]] },
  { name: '左右开嗓', subtitle: '这次，两边都来', tip: '两侧都要封好，别留小缝。', floor: 945, x: 360, ink: 1300, count: 24, speed: 150,
    terrain: [box(360, 998, 360, 106), box(182, 927, 28, 36), box(538, 927, 28, 36)], hives: [[133, 432], [587, 432]] },
  { name: '滚石与狗叫', subtitle: '上面那颗石头，也要小心', tip: '防住叫声，还要撑住滚石的撞击。', floor: 964, x: 458, ink: 1250, count: 24, speed: 156,
    terrain: [box(197, 772, 230, 34, 0.4), box(451, 1007, 350, 86), box(611, 935, 30, 58)], hives: [[540, 390]], rocks: [{ x: 141, y: 684, r: 29 }] },
  { name: '悬台支架', subtitle: '上下包抄，借柱站稳', tip: '柱子可以挡住侧翻，底下也要保护。', floor: 824, x: 360, ink: 1350, count: 28, speed: 164,
    terrain: [box(360, 854, 150, 60), box(230, 880, 38, 108), box(490, 880, 38, 108)], hives: [[560, 420], [135, 990]] },
  { name: '曲径回响', subtitle: '拐个弯，找支撑', tip: '借挡板转角，把最后一道入口守住。', floor: 1010, x: 360, ink: 1200, count: 30, speed: 172,
    terrain: [box(260, 574, 310, 34), box(480, 708, 270, 34), box(144, 830, 90, 34), box(360, 1050, 420, 80)], hives: [[160, 390], [570, 507]] },
  { name: '全场听我叫', subtitle: '最后一关，稳住全场', tip: '四面都要守，支撑和平衡一起用上。', floor: 867, x: 360, ink: 1500, count: 36, speed: 180,
    terrain: [box(360, 905, 168, 76), box(227, 883, 38, 114), box(493, 883, 38, 114)], hives: [[125, 415], [595, 415], [125, 990], [595, 990]] },
];
export const LEVELS = specs.map((s, i) => {
  const closedExample = cage(s.x, s.floor), reference = closedExample.map(p => ({ ...p }));
  reference.at(-1).x += 42; // Leave a real opening; the terrain, rather than trapped pressure, seals the floor.
  return { ...s, id: i + 1, seed: 20260 + i * 997, dog: { x: s.x, y: s.floor - 65 }, hives: s.hives.map(([x, y]) => ({ x, y })), rocks: s.rocks || [], reference, closedExample };
});
