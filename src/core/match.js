// 合婚: element exchange, four criteria, cross relations, folk references. Score formula is a HEURISTIC (RULES.md).
import { WX, ZHI, SHENGXIAO, ganWx, groupWx, nayin, nayinWx, sheng, ke } from './tables.js';
import { chartItems, findRelations, sortRelations, branchRelation } from './relations.js';
import { WEIGHTS } from './config.js';
import { L } from './i18n.js';
import { tn, wxName } from './terms.js';
const CEN = { y: 'year', m: 'month', h: 'hour' };

const ROLE = (P, wx) => {
  const yi = P.yong.yong.findIndex(y => y.wx === wx);
  if (yi === 0) return { role: L('第一用神', 'Main useful'), need: 2 };
  if (yi > 0) return { role: L('用神', 'Useful'), need: 1 };
  const ji = P.yong.ji.findIndex(j => j.wx === wx);
  if (ji === 0) return { role: L('最忌', 'Most unfavourable'), need: -2 };
  return { role: L('偏忌', 'Somewhat unfavourable'), need: -1 };
};

export function elementExchange(A, B) {
  const ta = A.totals.weighted, tb = B.totals.weighted;
  const sa = ta.reduce((x, y) => x + y, 0), sb = tb.reduce((x, y) => x + y, 0);
  return [0, 1, 2, 3, 4].map(wx => {
    const ra = ROLE(A, wx), rb = ROLE(B, wx);
    const amtA = ta[wx], amtB = tb[wx], shA = amtA / sa, shB = amtB / sb;
    let verdict = '', tone = 'mid';
    if (ra.need > 0 && shB >= 0.12 && rb.need <= 0) { verdict = L(`${B.label}多余、${A.label}需要：${B.label}给${A.label}`, `${B.label} has plenty and ${A.label} needs it: ${B.label} gives to ${A.label}`); tone = 'good'; }
    else if (rb.need > 0 && shA >= 0.12 && ra.need <= 0) { verdict = L(`${A.label}多余、${B.label}需要：${A.label}给${B.label}`, `${A.label} has plenty and ${B.label} needs it: ${A.label} gives to ${B.label}`); tone = 'good'; }
    else if (ra.need > 0 && rb.need > 0) {
      if (shA < 0.08 && shB >= 0.12) { verdict = L(`两人都需要，只有${B.label}有：${B.label}付出更多`, `Both need it, only ${B.label} has it: ${B.label} gives more`); tone = 'mid'; }
      else if (shB < 0.08 && shA >= 0.12) { verdict = L(`两人都需要，只有${A.label}有：${A.label}付出更多`, `Both need it, only ${A.label} has it: ${A.label} gives more`); tone = 'mid'; }
      else if (shA < 0.08 && shB < 0.08) { verdict = L('两人都需要，但都缺', 'Both need it, but both lack it'); tone = 'bad'; }
      else { verdict = L('两人都需要，彼此都有一些', 'Both need it, and each has some'); tone = 'good'; }
    } else if (ra.need < 0 && rb.need < 0) {
      if (shA < 0.05 || shB < 0.05) { verdict = L(`两人都忌；${shA < 0.05 ? A.label : B.label}几乎没有，不会叠加`, `Unfavourable for both; ${shA < 0.05 ? A.label : B.label} has almost none, so it won't pile up`); tone = 'mid'; }
      else { verdict = L('两人都忌，在一起会叠加', 'Unfavourable for both, and it piles up when together'); tone = 'bad'; }
    }
    else if (ra.need > 0 && shB < 0.08) { verdict = L(`${A.label}需要，但${B.label}没有`, `${A.label} needs it, but ${B.label} doesn't have it`); }
    else if (rb.need > 0 && shA < 0.08) { verdict = L(`${B.label}需要，但${A.label}没有`, `${B.label} needs it, but ${A.label} doesn't have it`); }
    else verdict = L('影响不大', 'Little effect');
    return { wx, name: wxName(wx), A: { ...ra, amt: amtA, share: round(shA) }, B: { ...rb, amt: amtB, share: round(shB) }, verdict, tone };
  });
}

// 杀印相生 across two charts: Q brings P's 官杀 and also P's 印, so the pressure turns into support
export function exchangeNotes(A, B) {
  const notes = [];
  for (const [P, Q] of [[A, B], [B, A]]) {
    const dmWx = ganWx(P.chart.dm), tq = Q.totals.weighted, sq = tq.reduce((a, b) => a + b, 0);
    const sha = groupWx(dmWx, '官杀'), yin = groupWx(dmWx, '印');
    if (tq[sha] / sq >= 0.12 && tq[yin] / sq >= 0.12) notes.push(L(`${Q.label}带来${P.label}的官杀（${WX[sha]}）和印（${WX[yin]}）：${WX[sha]}生${WX[yin]}、${WX[yin]}生${P.label}，压力转为助力（杀印相生）`, `${Q.label} brings ${P.label}'s Power 官杀 (${wxName(sha)}) and Resource 印 (${wxName(yin)}): ${wxName(sha)} feeds ${wxName(yin)}, ${wxName(yin)} feeds ${P.label}, so pressure turns into support (杀印相生)`));
    const cai = groupWx(dmWx, '财'), shi = groupWx(dmWx, '食伤');
    if (P.strength.label === '身弱' && tq[cai] / sq >= 0.25) notes.push(L(`${Q.label}带来较多${P.label}的财（${WX[cai]}），${P.label}身弱，要防"财多身弱"的消耗`, `${Q.label} brings a lot of ${P.label}'s Wealth 财 (${wxName(cai)}); ${P.label} is weak, so watch for the drain of "much Wealth on a weak self"`));
    if (P.strength.label === '身弱' && tq[shi] / sq >= 0.25) notes.push(L(`${Q.label}带来较多${P.label}的食伤（${WX[shi]}），会泄${P.label}的力量`, `${Q.label} brings a lot of ${P.label}'s Output 食伤 (${wxName(shi)}), which drains ${P.label}'s strength`));
  }
  return notes;
}

// how much of P's 用神 does Q's chart carry? 0..10
function yongCover(P, Q) {
  const tq = Q.totals.weighted, sq = tq.reduce((a, b) => a + b, 0);
  let v = 0;
  P.yong.yong.slice(0, 2).forEach((y, i) => { v += Math.min(1, (tq[y.wx] / sq) / 0.25) * (i === 0 ? 6 : 4); });
  return round(v);
}
// does Q's chart carry P's spouse-star element? visible stems count most. 0..10
function spouseCover(P, Q) {
  const wx = P.spouse.wx;
  let vis = 0, hid = 0;
  for (const c of ['y', 'm', 'd', 'h']) {
    const p = Q.chart.pillars[c];
    if (!p) continue;
    if (ganWx(p.gan) === wx) vis += c === 'd' ? 1.5 : 1;
  }
  const tq = Q.totals.weighted, sq = tq.reduce((a, b) => a + b, 0);
  hid = tq[wx] / sq;
  return round(Math.min(10, vis * 3 + Math.min(1, hid / 0.2) * 4));
}

export function pairAnalysis(A, B, s, timingScore = null) {
  const itemsA = chartItems(A.chart, 'A', A.label), itemsB = chartItems(B.chart, 'B', B.label);
  const cross = sortRelations(findRelations([...itemsA, ...itemsB], 'cross', s));
  const exchange = elementExchange(A, B);
  const notes = exchangeNotes(A, B);
  // 1. 用神互补
  const yA = yongCover(A, B), yB = yongCover(B, A);
  // 2. 配偶星呼应
  const spA = spouseCover(A, B), spB = spouseCover(B, A);
  // 3. 夫妻宫互动: day branch vs day branch, plus the other chart's branches against each palace
  const pa = A.chart.pillars.d.zhi, pb = B.chart.pillars.d.zhi;
  const palaceRel = branchRelation(pa, pb, s);
  let palace = 5;
  const palaceNotes = [];
  const pv = { 六合: 2.5, 三合: 1.5, 六冲: -2.5, 六害: -2, 相刑: -1.5, 六破: -0.5, 伏吟: 0.5 };
  for (const r of palaceRel) { palace += pv[r] || 0; palaceNotes.push(L(`日支${pa}与${pb}：${r}`, `Day branches ${pa} and ${pb}: ${tn(r)}`)); }
  for (const [P, Q, pz, who] of [[A, B, pa, A.label], [B, A, pb, B.label]]) {
    for (const c of ['y', 'm', 'h']) {
      const q = Q.chart.pillars[c];
      if (!q) continue;
      const rr = branchRelation(q.zhi, pz, s).filter(x => x !== '伏吟');
      for (const x of rr) { const d = (pv[x] || 0) * 0.35; if (d) { palace += d; palaceNotes.push(L(`${Q.label}${{ y: '年', m: '月', h: '时' }[c]}支${q.zhi}对${who}夫妻宫${pz}：${x}`, `${Q.label}'s ${CEN[c]} branch ${q.zhi} on ${who}'s spouse palace ${pz}: ${tn(x)}`)); } }
    }
  }
  // 三合 that includes a palace
  for (const r of cross.filter(r => r.type === '三合' || r.type === '三会')) {
    if (r.items.some(i => i.col === 'd')) { palace += 0.8; palaceNotes.push(L(`${r.name}，含夫妻宫`, `${r.name}, including a spouse palace`)); }
  }
  palace = round(Math.max(0, Math.min(10, palace)));
  // 4. 时机同步 (filled by timing.js; null = not computed)
  const timing = timingScore == null ? null : round(timingScore);
  const W = WEIGHTS.pair;
  const parts = [
    { key: 'yong', name: L('用神互补', 'Useful elements 用神互补'), score: round((yA + yB) / 2), detail: L(`${B.label}带${A.label}用神 ${yA}/10；${A.label}带${B.label}用神 ${yB}/10`, `${B.label} carries ${A.label}'s useful elements ${yA}/10; ${A.label} carries ${B.label}'s ${yB}/10`), w: W.yong },
    { key: 'spouse', name: L('配偶星呼应', 'Spouse stars 配偶星呼应'), score: round((spA + spB) / 2), detail: L(`${B.label}盘里有${A.label}的配偶星（${A.spouse.wxName}）${spA}/10；${A.label}盘里有${B.label}的配偶星（${B.spouse.wxName}）${spB}/10`, `${B.label}'s chart holds ${A.label}'s spouse star (${A.spouse.wxName}) ${spA}/10; ${A.label}'s chart holds ${B.label}'s (${B.spouse.wxName}) ${spB}/10`), w: W.spouse },
    { key: 'palace', name: L('夫妻宫互动', 'Spouse palaces 夫妻宫互动'), score: palace, detail: palaceNotes.length ? palaceNotes.slice(0, 3).join(L('；', '; ')) + (palaceNotes.length > 3 ? L(`；另有 ${palaceNotes.length - 3} 条`, `; ${palaceNotes.length - 3} more`) : '') : L('两人夫妻宫没有明显关系', 'The two spouse palaces have no clear relation'), notes: palaceNotes, w: W.palace },
  ];
  if (timing != null) parts.push({ key: 'timing', name: L('时机同步', 'Timing 时机同步'), score: timing, detail: L('未来几年两人感情运同时走强的程度', 'How much both people\'s love luck runs high together in the next few years'), w: W.timing });
  const wsum = parts.reduce((a, p) => a + p.w, 0);
  const total = round(parts.reduce((a, p) => a + p.score * p.w, 0) / wsum);
  // folk references (not scored)
  const ya = A.chart.pillars.y.zhi, yb = B.chart.pillars.y.zhi;
  const zodiac = { a: SHENGXIAO[ZHI.indexOf(ya)], b: SHENGXIAO[ZHI.indexOf(yb)], rel: branchRelation(ya, yb, s) };
  const na = nayin(A.chart.pillars.y.gz), nb = nayin(B.chart.pillars.y.gz), wa = nayinWx(A.chart.pillars.y.gz), wb = nayinWx(B.chart.pillars.y.gz);
  const nayinRel = wa === wb ? L('比和', 'the same element') : sheng(wa, wb) ? L(`${A.label}生${B.label}`, `${A.label} supports ${B.label}`) : sheng(wb, wa) ? L(`${B.label}生${A.label}`, `${B.label} supports ${A.label}`) : ke(wa, wb) ? L(`${A.label}克${B.label}`, `${A.label} controls ${B.label}`) : L(`${B.label}克${A.label}`, `${B.label} controls ${A.label}`);
  return { cross, exchange, notes, parts, total, zodiac, nayin: { a: na, b: nb, rel: nayinRel } };
}
const round = v => Math.round(v * 10) / 10;
