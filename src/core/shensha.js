// 神煞 used in relationship reading. Each entry names its basis and its RULES.md id.
// verified:false entries are hidden unless settings.showUnverified is on.
import { GAN, ZHI, gi, zi, HIDDEN, xunKong, LIUHE, GAN_HE } from './tables.js';

const groupOf = z => ['申子辰', '寅午戌', '巳酉丑', '亥卯未'].find(s => s.includes(z));
const byGroup = (z, map) => map[groupOf(z)];

// R-ss-tianyi 天乙贵人 (by day stem; schools differ on 庚)
const TIANYI = {
  common: { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '寅午' },
  gengxin: { 甲: '丑未', 戊: '丑未', 庚: '寅午', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '寅午' },
};
// R-ss-tiande 天德 (by month branch; a stem or a branch)
const TIANDE = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
// R-ss-yuede 月德 (by month branch group)
const YUEDE = { 寅午戌: '丙', 申子辰: '壬', 亥卯未: '甲', 巳酉丑: '庚' };
// R-ss-yima / taohua / wangshen / jiesha (by year or day branch group)
const YIMA = { 申子辰: '寅', 寅午戌: '申', 巳酉丑: '亥', 亥卯未: '巳' };
const TAOHUA = { 申子辰: '酉', 寅午戌: '卯', 巳酉丑: '午', 亥卯未: '子' };
const WANGSHEN = { 申子辰: '亥', 寅午戌: '巳', 巳酉丑: '申', 亥卯未: '寅' };
const JIESHA = { 申子辰: '巳', 寅午戌: '亥', 巳酉丑: '寅', 亥卯未: '申' };
// R-ss-hongluan 红鸾 (by year branch: 子→卯, counting backward); 天喜 is opposite 红鸾
const hongluan = yz => ZHI[(3 - zi(yz) + 12) % 12];
const tianxi = yz => ZHI[(zi(hongluan(yz)) + 6) % 12];
// R-ss-guchen 孤辰 / 寡宿 (by year branch season)
const GUCHEN = { 亥子丑: ['寅', '戌'], 寅卯辰: ['巳', '丑'], 巳午未: ['申', '辰'], 申酉戌: ['亥', '未'] };
const guchen = yz => GUCHEN[Object.keys(GUCHEN).find(k => k.includes(yz))];
// R-ss-yangren 羊刃 (by day stem). yin-stem variants differ.
const YANGREN = {
  luqian: { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' },
  diwang: { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' },
  yangonly: { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' },
};
// R-ss-lu 禄 and R-ss-jinyu 金舆 = 禄前二辰
const LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const jinyu = g => ZHI[(zi(LU[g]) + 2) % 12];
// R-ss-yincuo 阴错阳差 days
const YINCUO = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
// unverified extras shown by the reference chart site
const SHILING = ['甲辰', '乙亥', '丙辰', '丁酉', '戊午', '庚戌', '庚寅', '辛亥', '壬寅', '癸未'];
const tianyi_month = mz => ZHI[(zi(mz) - 1 + 12) % 12]; // 天医: month branch minus one

export const SHENSHA_INFO = {
  天乙贵人: { rule: 'R-ss-tianyi', tone: 'good', note: '贵人相助、逢凶化吉' },
  天德贵人: { rule: 'R-ss-tiande', tone: 'good', note: '福德，化解凶煞' },
  天德合: { rule: 'R-ss-tiande', tone: 'good', note: '天德之合，力稍减' },
  月德贵人: { rule: 'R-ss-yuede', tone: 'good', note: '福德，性情温厚' },
  月德合: { rule: 'R-ss-yuede', tone: 'good', note: '月德之合' },
  驿马: { rule: 'R-ss-yima', tone: 'mid', note: '走动、迁移、变动' },
  桃花: { rule: 'R-ss-taohua', tone: 'love', note: '异性缘、魅力（咸池）' },
  红鸾: { rule: 'R-ss-hongluan', tone: 'love', note: '婚恋喜事之星' },
  天喜: { rule: 'R-ss-hongluan', tone: 'love', note: '喜庆、婚育' },
  孤辰: { rule: 'R-ss-guchen', tone: 'bad', note: '孤独、感情上偏冷' },
  寡宿: { rule: 'R-ss-guchen', tone: 'bad', note: '孤独、感情上偏冷' },
  羊刃: { rule: 'R-ss-yangren', tone: 'bad', note: '刚烈、冲动、易伤' },
  飞刃: { rule: 'R-ss-yangren', tone: 'bad', note: '冲羊刃，意外与冲突' },
  金舆: { rule: 'R-ss-jinyu', tone: 'good', note: '车马、福禄，配偶助力' },
  亡神: { rule: 'R-ss-wangshen', tone: 'bad', note: '心机、内耗、失物' },
  劫煞: { rule: 'R-ss-wangshen', tone: 'bad', note: '外来损耗、竞争' },
  阴错阳差: { rule: 'R-ss-yincuo', tone: 'bad', note: '婚姻易有波折、阴差阳错' },
  空亡: { rule: 'R-kongwang', tone: 'mid', note: '落空、力量减弱' },
  十灵: { rule: 'R-ss-unverified', tone: 'good', note: '灵感、慈心（来源未核实）', unverified: true },
  天医: { rule: 'R-ss-unverified', tone: 'good', note: '医药、疗愈（来源未核实）', unverified: true },
};

const heOf = g => { const p = GAN_HE.find(h => h[0] === g || h[1] === g); return p ? (p[0] === g ? p[1] : p[0]) : null; };
const zhiHeOf = z => { const p = LIUHE.find(h => h[0] === z || h[1] === z); return p[0] === z ? p[1] : p[0]; };

// chart.pillars = {y:{gan,zhi}, m:{...}, d:{...}, h:{...}|null}
export function chartShensha(chart, s) {
  const P = chart.pillars, out = { y: [], m: [], d: [], h: [] };
  const dg = P.d.gan, yz = P.y.zhi, dz = P.d.zhi, mz = P.m.zhi;
  const add = (col, name, basis) => {
    const info = SHENSHA_INFO[name];
    if (info.unverified && !s.showUnverified) return;
    if (!out[col].some(x => x.name === name)) out[col].push({ name, basis, ...info });
  };
  const cols = Object.keys(out).filter(c => P[c]);
  const ty = TIANYI[s.tianyiSchool] || TIANYI.common;
  const yr = YANGREN[s.yangrenSchool] || YANGREN.luqian;
  const td = TIANDE[mz], yd = byGroup(mz, YUEDE);
  for (const c of cols) {
    const { gan, zhi } = P[c];
    if (ty[dg].includes(zhi)) add(c, '天乙贵人', `日干${dg}见${zhi}`);
    if (td === gan || td === zhi) add(c, '天德贵人', `${mz}月见${td}`);
    if (td && ((GAN.includes(td) && heOf(td) === gan) || (ZHI.includes(td) && zhiHeOf(td) === zhi))) add(c, '天德合', `${mz}月天德${td}之合`);
    if (yd === gan) add(c, '月德贵人', `${mz}月见${yd}`);
    if (heOf(yd) === gan) add(c, '月德合', `${mz}月月德${yd}之合`);
    for (const [base, label] of s.branchShenshaFrom.map(b => [b === 'year' ? yz : dz, b === 'year' ? '年支' : '日支'])) {
      if (c === 'y' && label === '年支') continue;
      if (c === 'd' && label === '日支') continue;
      if (byGroup(base, YIMA) === zhi) add(c, '驿马', `${label}${base}见${zhi}`);
      if (byGroup(base, TAOHUA) === zhi) add(c, '桃花', `${label}${base}见${zhi}`);
      if (byGroup(base, WANGSHEN) === zhi) add(c, '亡神', `${label}${base}见${zhi}`);
      if (byGroup(base, JIESHA) === zhi) add(c, '劫煞', `${label}${base}见${zhi}`);
    }
    if (c !== 'y') {
      if (hongluan(yz) === zhi) add(c, '红鸾', `年支${yz}见${zhi}`);
      if (tianxi(yz) === zhi) add(c, '天喜', `年支${yz}见${zhi}`);
      const [gc, gs] = guchen(yz);
      if (gc === zhi) add(c, '孤辰', `年支${yz}见${zhi}`);
      if (gs === zhi) add(c, '寡宿', `年支${yz}见${zhi}`);
    }
    if (yr[dg] === zhi) add(c, '羊刃', `日干${dg}见${zhi}`);
    if (yr[dg] && ZHI[(zi(yr[dg]) + 6) % 12] === zhi) add(c, '飞刃', `冲羊刃${yr[dg]}`);
    if (jinyu(dg) === zhi) add(c, '金舆', `日干${dg}见${zhi}`);
    const gz = gan + zhi;
    if (YINCUO.includes(gz) && (c === 'd' || s.yincuoAllPillars)) add(c, '阴错阳差', `${gz}为阴错阳差日`);
    if (SHILING.includes(gz)) add(c, '十灵', `${gz}`);
    if (tianyi_month(mz) === zhi) add(c, '天医', `${mz}月见${zhi}`);
    const kong = xunKong(P.d.gan + P.d.zhi);
    if (c !== 'd' && kong.includes(zhi)) add(c, '空亡', `日柱旬空${kong.join('')}`);
  }
  return out;
}

// Which romance / key 神煞 does a period branch (流年/流月/大运) carry for this chart?
export function periodShensha(chart, zhi, s) {
  const P = chart.pillars, hits = [];
  const yz = P.y.zhi, dz = P.d.zhi, dg = P.d.gan;
  if (hongluan(yz) === zhi) hits.push('红鸾');
  if (tianxi(yz) === zhi) hits.push('天喜');
  if (s.branchShenshaFrom.some(b => byGroup(b === 'year' ? yz : dz, TAOHUA) === zhi)) hits.push('桃花');
  const ty = TIANYI[s.tianyiSchool] || TIANYI.common;
  if (ty[dg].includes(zhi)) hits.push('天乙贵人');
  if (s.branchShenshaFrom.some(b => byGroup(b === 'year' ? yz : dz, YIMA) === zhi)) hits.push('驿马');
  return hits;
}

export const _test = { hongluan, tianxi, guchen, jinyu, TIANYI, YANGREN, TIANDE, YUEDE, YINCUO };
