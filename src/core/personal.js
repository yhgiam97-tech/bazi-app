// Personal analysis: strength, 用神, 配偶星 / 夫妻宫, internal relations, 神煞, 大运, and 流年 / 流月 ratings.
import { WX, ganWx, zhiWx, HIDDEN, tenGod, tenGodZhi, GOD_GROUP, groupWx, GAN_HE } from './tables.js';
import { strength, yongShen, elementTotals } from './strength.js';
import { chartItems, findRelations, sortRelations, branchRelation } from './relations.js';
import { chartShensha, periodShensha } from './shensha.js';
import { yearGanZhi, dayunAt, monthsOfYear } from './calendar.js';
import { WEIGHTS } from './config.js';
import { wealthProfile, careerProfile, rateWealthCareer } from './career.js';
import { L } from './i18n.js';
import { te, tn, wxName } from './terms.js';

export function spouseInfo(chart) {
  const male = chart.gender !== 'F';
  const grp = male ? '财' : '官杀';
  const dmWx = ganWx(chart.dm), wx = groupWx(dmWx, grp);
  const visible = [], hidden = [];
  for (const c of ['y', 'm', 'h']) {
    const p = chart.pillars[c];
    if (p && GOD_GROUP[tenGod(chart.dm, p.gan)] === grp) visible.push({ col: c, char: p.gan, god: tenGod(chart.dm, p.gan) });
  }
  for (const c of ['y', 'm', 'd', 'h']) {
    const p = chart.pillars[c];
    if (!p) continue;
    HIDDEN[p.zhi].forEach((g, i) => { if (GOD_GROUP[tenGod(chart.dm, g)] === grp) hidden.push({ col: c, zhi: p.zhi, char: g, god: tenGod(chart.dm, g), main: i === 0 }); });
  }
  const pz = chart.pillars.d.zhi;
  return {
    male, grp, wx, wxName: wxName(wx), visible, hidden,
    starNames: male ? L('正财（妻）· 偏财（异性缘）', 'Direct Wealth 正财 (wife), Indirect Wealth 偏财 (romantic luck)') : L('正官（夫）· 七杀', 'Direct Officer 正官 (husband), Seven Killings 七杀'),
    palace: { zhi: pz, god: tenGodZhi(chart.dm, pz), hidden: HIDDEN[pz].map(g => ({ g, god: tenGod(chart.dm, g) })) },
  };
}

export function analyzePerson(chart, s) {
  const st = strength(chart);
  const ys = yongShen(chart, st);
  const spouse = spouseInfo(chart);
  const internal = sortRelations(findRelations(chartItems(chart, 'A'), 'internal', s));
  const shensha = chartShensha(chart, s);
  const A = { chart, strength: st, yong: ys, spouse, internal, shensha, totals: elementTotals(chart) };
  A.wealth = wealthProfile(A);
  A.career = careerProfile(A);
  return A;
}

const label3 = (v, good = WEIGHTS.bands.good, bad = WEIGHTS.bands.bad) => (v >= good ? '利' : v <= bad ? '忌' : '平');

// Rate a period (大运 / 流年 / 流月 干支) for one person.
export function ratePeriod(A, gz, s, ctx = {}) {
  const W = WEIGHTS.rate, chart = A.chart, dm = chart.dm;
  const reasons = [];
  const sc = { f: 0, r: 0, w: 0, c: 0, n: 0 };
  const add = (dim, delta, text, rule) => { sc[dim] += delta; reasons.push({ dim, delta, text, rule }); };
  const [g, z] = [gz[0], gz[1]];
  // --- fortune: 用神 / 忌神 of the stem and the branch ---
  const elRate = (wx, where) => {
    const yi = A.yong.yong.findIndex(y => y.wx === wx), ji = A.yong.ji.findIndex(j => j.wx === wx);
    if (yi === 0) add('f', W.yong1, L(`${where}${WX[wx]}是第一用神`, `${where} (${wxName(wx)}) is the main useful element 用神`), 'H-yong');
    else if (yi > 0) add('f', W.yong2, L(`${where}${WX[wx]}是用神（${A.yong.yong[yi].grp}）`, `${where} (${wxName(wx)}) is a useful element (${tn(A.yong.yong[yi].grp)})`), 'H-yong');
    else if (ji === 0) add('f', W.ji1, L(`${where}${WX[wx]}是最重的忌神（${A.yong.ji[0].grp}）`, `${where} (${wxName(wx)}) is the most unfavourable element (${tn(A.yong.ji[0].grp)})`), 'H-yong');
    else if (ji === 1) add('f', W.ji2, L(`${where}${WX[wx]}偏忌（${A.yong.ji[1].grp}）`, `${where} (${wxName(wx)}) is somewhat unfavourable (${tn(A.yong.ji[1].grp)})`), 'H-yong');
  };
  elRate(ganWx(g), L(`天干${g}`, `Stem ${g}`));
  elRate(zhiWx(z), L(`地支${z}`, `Branch ${z}`));
  // --- 太岁 relation with the year branch (only for 流年) ---
  if (ctx.kind === 'year') {
    const yz = chart.pillars.y.zhi, rs = branchRelation(z, yz, s);
    if (rs.includes('伏吟')) add('f', W.taisuiFuyin, L(`${z}与年支${yz}相同（值太岁）`, `${z} is the same as the year branch ${yz} (your Tai Sui year, 值太岁)`), 'R-taisui');
    if (rs.includes('六冲')) add('f', W.taisuiChong, L(`${z}冲年支${yz}（冲太岁）`, `${z} clashes the year branch ${yz} (clashing Tai Sui, 冲太岁)`), 'R-taisui');
    if (rs.includes('相刑')) add('f', W.taisuiXing, L(`${z}刑年支${yz}（刑太岁）`, `${z} punishes the year branch ${yz} (刑太岁)`), 'R-taisui');
    if (rs.includes('六害')) add('f', W.taisuiHai, L(`${z}害年支${yz}（害太岁）`, `${z} harms the year branch ${yz} (害太岁)`), 'R-taisui');
  }
  // --- romance: 夫妻宫 (日支) ---
  const pz = chart.pillars.d.zhi, prs = branchRelation(z, pz, s);
  if (prs.includes('伏吟')) add('r', W.palaceFuyin, L(`${z}与夫妻宫${pz}伏吟，宫位被引动`, `${z} repeats the spouse palace ${pz} (伏吟): the palace is stirred`), 'R-fuyin');
  if (prs.includes('六合')) add('r', W.palaceHe, L(`${z}合夫妻宫${pz}`, `${z} harmonises with the spouse palace ${pz}`), 'R-zhi-liuhe');
  if (prs.includes('三合')) add('r', W.palaceSanhe, L(`${z}与夫妻宫${pz}半合`, `${z} half-harmonises with the spouse palace ${pz}`), 'R-zhi-sanhe');
  if (prs.includes('六冲')) add('r', W.palaceChong, L(`${z}冲夫妻宫${pz}，感情有变动`, `${z} clashes the spouse palace ${pz}: changes in love`), 'R-zhi-chong');
  if (prs.includes('六害')) add('r', W.palaceHai, L(`${z}害夫妻宫${pz}，相处易别扭`, `${z} harms the spouse palace ${pz}: easy to rub each other the wrong way`), 'R-zhi-hai');
  if (prs.includes('相刑') && !prs.includes('伏吟')) add('r', W.palaceXing, L(`${z}刑夫妻宫${pz}`, `${z} punishes the spouse palace ${pz}`), 'R-zhi-xing');
  if (prs.includes('六破')) add('r', W.palacePo, L(`${z}破夫妻宫${pz}`, `${z} breaks the spouse palace ${pz}`), 'R-zhi-po');
  // --- romance: 配偶星 ---
  const sp = A.spouse, gg = tenGod(dm, g), zg = tenGodZhi(dm, z);
  if (GOD_GROUP[gg] === sp.grp) add('r', W.spouseStarGan, L(`天干${g}是${gg}（配偶星透出）`, `Stem ${g} is ${tn(gg)}: the spouse star shows`), 'R-spouse');
  if (GOD_GROUP[zg] === sp.grp) add('r', W.spouseStarZhi, L(`地支${z}本气是${zg}（配偶星）`, `Branch ${z}'s main qi is ${tn(zg)} (spouse star)`), 'R-spouse');
  if (GAN_HE.some(h => (h[0] === g && h[1] === dm) || (h[1] === g && h[0] === dm))) add('r', W.spouseStarHe, L(`天干${g}合日主${dm}`, `Stem ${g} combines with the Day Master ${dm}`), 'R-gan-he');
  // 引动原局配偶星所在地支 (not the palace)
  for (const c of ['y', 'm', 'h']) {
    const p = chart.pillars[c];
    if (!p || p.zhi === pz) continue;
    const holds = HIDDEN[p.zhi].some(h => GOD_GROUP[tenGod(dm, h)] === sp.grp);
    const rr = branchRelation(z, p.zhi, s);
    if (holds && rr.includes('六合')) add('r', W.spouseStarHe * 0.8, L(`${z}合${p.zhi}，引动其中的配偶星`, `${z} harmonises with ${p.zhi}, waking the spouse star inside it`), 'R-spouse');
    if (holds && rr.includes('六冲')) add('r', -W.spouseStarHe * 0.8, L(`${z}冲${p.zhi}，冲动其中的配偶星`, `${z} clashes ${p.zhi}, shaking the spouse star inside it`), 'R-spouse');
  }
  // --- romance: 神煞 ---
  const pss = periodShensha(chart, z, s);
  for (const n of pss.filter(n => ['红鸾', '天喜', '桃花'].includes(n))) add('r', W.love, L(`${z}是${n}`, `${z} is ${tn(n)}`), n === '桃花' ? 'R-ss-taohua' : 'R-ss-hongluan');
  // --- romance: 比劫合配偶星 (竞争者) ---
  const rival = (a, b) => GAN_HE.some(h => (h[0] === a && h[1] === b) || (h[1] === a && h[0] === b));
  for (const c of ['y', 'm', 'h']) {
    const p = chart.pillars[c];
    if (!p) continue;
    if (GOD_GROUP[gg] === sp.grp && GOD_GROUP[tenGod(dm, p.gan)] === '比劫' && rival(g, p.gan)) add('r', W.rivalHe, L(`${g}（配偶星）被原局${p.gan}（${tenGod(dm, p.gan)}）合住：有竞争或"朋友区"`, `${g} (spouse star) is held by ${p.gan} in your chart (${tn(tenGod(dm, p.gan))}): a rival, or the "friend zone"`), 'R-gan-zhenghe');
    if (GOD_GROUP[gg] === '比劫' && GOD_GROUP[tenGod(dm, p.gan)] === sp.grp && rival(g, p.gan)) add('r', W.rivalHe, L(`${g}（${gg}）合走原局配偶星${p.gan}：有竞争`, `${g} (${tn(gg)}) combines away your spouse star ${p.gan}: competition`), 'R-gan-zhenghe');
  }
  // --- 财富 / 事业 ---
  if (A.wealth && A.career) rateWealthCareer(A, gz, add, s, { tianyi: pss.includes('天乙贵人'), yima: pss.includes('驿马') });
  // --- 大运 context ---
  if (ctx.dayunGz) {
    const dz = ctx.dayunGz[1], rs = branchRelation(z, dz, s);
    if (rs.includes('六冲')) reasons.push({ dim: 'n', delta: 0, text: L(`${z}冲大运${ctx.dayunGz}，这一年起伏较大`, `${z} clashes the luck pillar ${ctx.dayunGz}: a year of ups and downs`), rule: 'R-zhi-chong' });
    if (z === dz && g === ctx.dayunGz[0]) reasons.push({ dim: 'n', delta: 0, text: L(`与大运${ctx.dayunGz}伏吟`, `Repeats the luck pillar ${ctx.dayunGz} (伏吟)`), rule: 'R-fuyin' });
  }
  const activated = reasons.some(x => x.dim === 'r' && Math.abs(x.delta) >= 0.6);
  return {
    gz, fortune: { score: round(sc.f), label: label3(sc.f) },
    romance: { score: round(sc.r), label: sc.r >= 1 ? '旺' : sc.r <= -1 ? '扰' : '平', activated },
    career: { score: round(sc.c), label: label3(sc.c) },
    wealth: { score: round(sc.w), label: label3(sc.w) },
    reasons,
  };
}
const round = v => Math.round(v * 100) / 100;

export function yearTable(A, fromYear, n, s) {
  const out = [];
  for (let y = fromYear; y < fromYear + n; y++) {
    const gz = yearGanZhi(y), dy = dayunAt(A.chart, y);
    out.push({ year: y, age: y - A.chart.birthYear + 1, dayun: dy?.gz || '', ...ratePeriod(A, gz, s, { kind: 'year', dayunGz: dy?.gz }) });
  }
  return out;
}

export function monthTable(A, year, s) {
  return monthsOfYear(year).map(m => ({ ...m, ...ratePeriod(A, m.gz, s, { kind: 'month' }) }));
}
