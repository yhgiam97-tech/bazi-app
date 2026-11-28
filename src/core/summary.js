// Rule-based summary and recommendations (RULES.md "H-summary"). No AI: every line comes from
// the engine's results, so it is a reading aid, not a verdict.
import { WX, ganWx, SEASON } from './tables.js';

// 《滴天髓·天干论》 opening phrase for each stem, plus a plain-language image (常见象意).
export const STEM_IMAGE = {
  甲: ['甲木参天', '参天大树：正直、向上，愿意担事'],
  乙: ['乙木虽柔', '花草藤萝：柔韧，善于借力和适应'],
  丙: ['丙火猛烈', '太阳：热情外放，光明磊落'],
  丁: ['丁火柔中', '灯烛星火：细腻内敛，能照亮身边的人'],
  戊: ['戊土固重', '高山城墙：稳重包容，守信用'],
  己: ['己土卑湿', '田园沃土：务实细心，善于养育和经营'],
  庚: ['庚金带煞', '刀剑金石：果断刚直，讲义气'],
  辛: ['辛金软弱，温润而清', '珠玉：精致敏锐，重品质和体面'],
  壬: ['壬水通河', '江河：聪明流动，眼界和志向大'],
  癸: ['癸水至弱', '雨露泉水：细润内秀，善于渗透和积累'],
};
// 五行 → 五方 / 五色 (RULES.md H-summary sources)
export const WX_DIR = ['东方', '南方', '中央（本地）', '西方', '北方'];
export const WX_COLOR = ['青、绿', '红、紫', '黄、棕', '白、金、银', '黑、蓝'];
// 五行 → 行业 (民俗分类；按喜用五行选择的说法见 H-summary)
export const WX_TRADE = [
  '教育、文化出版、设计、园艺、中医药',
  '餐饮、美容美发、印刷、手工艺',
  '房地产、建筑、农牧、中介',
  '金融证券、机械五金、电子与设备制造、维修',
  '贸易、运输物流、航空、旅游、娱乐传播',
];

const DIMS = { fortune: '运势', career: '事业', wealth: '财富', romance: '感情' };
const topText = (r, dim, n = 1) => r.reasons.filter(x => x.dim === dim && x.delta).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, n).map(x => x.text);
const dimKey = { fortune: 'f', career: 'c', wealth: 'w', romance: 'r' };

export function bestYears(years, dim, n = 3) {
  return years.filter(y => y[dim].score >= 1).sort((a, b) => b[dim].score - a[dim].score).slice(0, n).map(y => y.year).sort((a, b) => a - b);
}
export function watchYears(years, n = 3) {
  return years.filter(y => y.fortune.score <= -1 || y.reasons.some(x => x.delta <= -1))
    .sort((a, b) => a.fortune.score - b.fortune.score).slice(0, n).map(y => y.year).sort((a, b) => a - b);
}

// A = analyzePerson result; years = yearTable from this year; now = { year, dayun, dayunRate }
export function summarize(A, years, now = {}) {
  const c = A.chart, st = A.strength, y = A.yong, dmWx = ganWx(c.dm);
  const [quote, image] = STEM_IMAGE[c.dm];
  const season = SEASON[c.pillars.m.zhi];
  const yongNames = y.yong.map(v => v.name).join('、');
  const self = `${c.dm}${WX[dmWx]}日主，生在${c.pillars.m.zhi}月（${season}），${st.label}。` +
    (st.label === '身强' ? '自身力量足，适合主动出击、承担更多。' : st.label === '身弱' ? '自身力量偏弱，做事宜借力：找平台、找贵人、组队。' : '强弱大致平衡，进退都有余地。') +
    `命局最需要的五行是${yongNames}。`;

  const cp = A.career, wp = A.wealth;
  const career = [cp.themes[0]?.t, cp.themes[1]?.t, cp.risks[0]?.t].filter(Boolean);
  const wealth = [`${wp.level}：${wp.notes[0].t.replace(/^[^：]*：/, '')}`, wp.style, ...wp.notes.slice(1).map(n => n.t)].filter(Boolean).slice(0, 3);

  const sp = A.spouse;
  const palaceRel = [...new Set(A.internal.filter(r => !r.minor && r.keys?.includes('A-d-z')).map(r => r.name))];
  const love = [
    sp.visible.length ? `配偶星${sp.wxName}透出天干（${sp.visible.map(v => v.god).join('、')}），感情来得比较直接` : sp.hidden.length ? `配偶星${sp.wxName}藏在地支，感情偏含蓄，常从熟人、日常里来` : `原局没有配偶星${sp.wxName}，感情多靠大运、流年引动`,
    `夫妻宫${sp.palace.zhi}是${sp.palace.god}${palaceRel.length ? `，原局有${palaceRel.join('、')}` : ''}`,
  ];

  const cur = years.find(x => x.year === now.year) || years[0];
  const thisYear = cur ? {
    year: cur.year, gz: cur.gz,
    dims: Object.entries(DIMS).map(([k, name]) => ({ key: k, name, label: cur[k].label, score: cur[k].score, why: topText(cur, dimKey[k])[0] || '' })),
  } : null;

  const best = Object.fromEntries(Object.keys(DIMS).map(k => [k, bestYears(years, k)]));
  const watch = watchYears(years);

  const yi = y.yong.slice(0, 2).map(v => ({ wx: v.wx, name: v.name, grp: v.grp, color: WX_COLOR[v.wx], dir: WX_DIR[v.wx], trade: WX_TRADE[v.wx] }));
  const ji = y.ji[0] ? { wx: y.ji[0].wx, name: y.ji[0].name, color: WX_COLOR[y.ji[0].wx] } : null;
  const tiaohou = y.tiaohou || '';

  return {
    quote, image, self, career, wealth, love, thisYear, best, watch, yi, ji, tiaohou,
    actions: cp.actions, dayun: now.dayun ? { gz: now.dayun.gz, startYear: now.dayun.startYear, endYear: now.dayun.endYear, rate: now.dayunRate } : null,
  };
}
export { DIMS };
