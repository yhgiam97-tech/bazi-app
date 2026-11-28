// Static tables. Every table carries a rule id that matches a section in RULES.md.
// Classical tables only; scoring weights live in config.js.

export const GAN = '甲乙丙丁戊己庚辛壬癸'.split('');
export const ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
export const WX = ['木', '火', '土', '金', '水'];
export const WX_KEY = ['wood', 'fire', 'earth', 'metal', 'water'];
export const SHENGXIAO = '鼠牛虎兔龙蛇马羊猴鸡狗猪'.split('');

export const gi = g => GAN.indexOf(g);
export const zi = z => ZHI.indexOf(z);
export const isGan = c => GAN.includes(c);
export const isZhi = c => ZHI.includes(c);

// R-base-wuxing: 甲乙木 丙丁火 戊己土 庚辛金 壬癸水; 子丑寅卯… 本气五行
const ZHI_WX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
export const ganWx = g => Math.floor(gi(g) / 2);
export const zhiWx = z => ZHI_WX[zi(z)];
export const wxOf = c => (isGan(c) ? ganWx(c) : zhiWx(c));
export const ganYang = g => gi(g) % 2 === 0;
export const zhiYang = z => zi(z) % 2 === 0;
export const sheng = (a, b) => (a + 1) % 5 === b; // a 生 b
export const ke = (a, b) => (a + 2) % 5 === b;    // a 克 b

// R-base-canggan: 地支藏干 (歌诀: 子中单癸水，丑藏己癸辛，寅中甲丙戊…). Order = 本气, 中气, 余气.
// 巳 = 丙庚戊 and 申 = 庚壬戊 follow 人元司令 order (same as lunar-javascript).
export const HIDDEN = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};

// R-base-shishen: 十神, from the day master's point of view.
export function tenGod(dm, g) {
  if (!g) return '';
  const a = gi(dm), b = gi(g), ea = Math.floor(a / 2), eb = Math.floor(b / 2), same = a % 2 === b % 2;
  if (ea === eb) return same ? '比肩' : '劫财';
  if (sheng(ea, eb)) return same ? '食神' : '伤官';
  if (ke(ea, eb)) return same ? '偏财' : '正财';
  if (ke(eb, ea)) return same ? '七杀' : '正官';
  return same ? '偏印' : '正印';
}
export const tenGodZhi = (dm, z) => tenGod(dm, HIDDEN[z][0]);
export const GOD_GROUP = { 比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 偏财: '财', 正财: '财', 七杀: '官杀', 正官: '官杀', 偏印: '印', 正印: '印' };
// element of each group relative to a day master element
export function groupWx(dmWx, group) {
  return { 比劫: dmWx, 食伤: (dmWx + 1) % 5, 财: (dmWx + 2) % 5, 官杀: (dmWx + 3) % 5, 印: (dmWx + 4) % 5 }[group];
}
export function wxGroup(dmWx, wx) {
  return ['比劫', '食伤', '财', '官杀', '印'][(wx - dmWx + 5) % 5];
}
export const GOD_MEANING = {
  比肩: '同辈、自我、独立', 劫财: '朋友、竞争、分财', 食神: '才华、口福、温和表达', 伤官: '锋芒、直言、挑剔',
  偏财: '机会、外财；男命的异性缘', 正财: '稳定收入；男命的妻星', 七杀: '压力、魄力；女命的情人或丈夫',
  正官: '规矩、名誉；女命的丈夫', 偏印: '偏门学问、直觉', 正印: '庇护、母亲、学业',
};
export const GOD_MEANING_EN = {
  比肩: 'peers, self, independence', 劫财: 'friends, rivalry, sharing money', 食神: 'talent, good food, gentle expression', 伤官: 'sharpness, outspokenness, being picky',
  偏财: "opportunities, windfalls; a man's romantic luck", 正财: "steady income; a man's wife star", 七杀: "pressure, drive; a woman's lover or husband",
  正官: "rules, reputation; a woman's husband star", 偏印: 'unusual knowledge, intuition', 正印: 'protection, mother, study',
};

// R-base-changsheng: 十二长生. 长生 positions; yang stems run forward, yin stems backward (阳顺阴逆).
export const CS_NAMES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CS_START = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };
// variant 'tongsheng': yin stems share the yang stem's cycle (阴阳同生同死)
export function changSheng(g, z, school = 'yangshun') {
  let stem = g;
  if (school === 'tongsheng' && !ganYang(g)) stem = GAN[gi(g) - 1];
  const start = zi(CS_START[stem]);
  const step = ganYang(stem) ? 1 : -1;
  const n = ((zi(z) - start) * step + 24) % 12;
  return CS_NAMES[n];
}

// R-base-nayin: 六十甲子纳音
const NAYIN_LIST = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];
export function jiaziIndex(gz) {
  const a = gi(gz[0]), b = zi(gz[1]);
  for (let n = 0; n < 60; n++) if (n % 10 === a && n % 12 === b) return n;
  return -1;
}
export const jiaziAt = n => GAN[((n % 60) + 60) % 10] + ZHI[((n % 60) + 60) % 12];
export const nayin = gz => NAYIN_LIST[Math.floor(jiaziIndex(gz) / 2)];
export const nayinWx = gz => WX.indexOf(nayin(gz).slice(-1));

// R-kongwang: 旬空 of a pillar
export function xunKong(gz) {
  const n = jiaziIndex(gz), head = n - (n % 10); // 甲 of this 旬
  const hz = head % 12; // branch index of 旬首
  return [ZHI[(hz + 10) % 12], ZHI[(hz + 11) % 12]];
}

// ---------- Stem relations ----------
// R-gan-he: 五合 and the element they transform into
export const GAN_HE = [['甲', '己', 2], ['乙', '庚', 3], ['丙', '辛', 4], ['丁', '壬', 0], ['戊', '癸', 1]];
// R-gan-chong: 天干相冲 (戊己 in the centre have no 冲)
export const GAN_CHONG = [['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸']];

// ---------- Branch relations ----------
// R-zhi-liuhe: 六合 with the transformed element; 午未 is a school variant (火 / 土 / 不化)
export const LIUHE = [['子', '丑', 2], ['寅', '亥', 0], ['卯', '戌', 1], ['辰', '酉', 3], ['巳', '申', 4], ['午', '未', 'wuwei']];
// R-zhi-chong: 六冲 = branches six apart
// R-zhi-hai: 六害 (相穿)
export const LIUHAI = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
// R-zhi-po: 六破
export const LIUPO = [['子', '酉'], ['丑', '辰'], ['寅', '亥'], ['卯', '午'], ['巳', '申'], ['未', '戌']];
// R-zhi-xing: 三刑 groups and 自刑
export const XING_GROUPS = [
  { set: ['寅', '巳', '申'], name: '无恩之刑' },
  { set: ['丑', '戌', '未'], name: '恃势之刑' },
];
export const XING_PAIR = [['子', '卯', '无礼之刑']];
export const ZIXING = ['辰', '午', '酉', '亥'];
// R-zhi-sanhe: 三合局 [生, 旺, 墓]
export const SANHE = [
  { set: ['申', '子', '辰'], wx: 4 }, { set: ['亥', '卯', '未'], wx: 0 },
  { set: ['寅', '午', '戌'], wx: 1 }, { set: ['巳', '酉', '丑'], wx: 3 },
];
// R-zhi-sanhui: 三会方局
export const SANHUI = [
  { set: ['寅', '卯', '辰'], wx: 0, dir: '东方' }, { set: ['巳', '午', '未'], wx: 1, dir: '南方' },
  { set: ['申', '酉', '戌'], wx: 3, dir: '西方' }, { set: ['亥', '子', '丑'], wx: 4, dir: '北方' },
];
// R-zhi-anhe: 暗合 (藏干相合). 'common' = the three pairs most sources list; 'extended' adds others some schools use.
export const ANHE = {
  common: [['寅', '丑'], ['午', '亥'], ['卯', '申']],
  extended: [['寅', '丑'], ['午', '亥'], ['卯', '申'], ['子', '巳'], ['子', '戌'], ['巳', '酉'], ['寅', '未']],
};

export const pairHas = (list, a, b) => list.find(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
export const isChong = (a, b) => isZhi(a) && isZhi(b) && Math.abs(zi(a) - zi(b)) === 6;

// ---------- Seasons ----------
// month branch → season, for 调候 notes
export const SEASON = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' };

// ---------- Lunar 7th month helper is in calendar.js ----------
