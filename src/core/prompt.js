// Builds a plain-text summary to paste into Claude for a deeper reading. Names are optional.
// In English mode the text is English, with the Chinese terms kept so the reading can be checked.
import { WX } from './tables.js';
import { L, isEn } from './i18n.js';
import { tn, wxName } from './terms.js';

const pillarsLine = c => ['y', 'm', 'd', 'h'].map(k => c.pillars[k] ? c.pillars[k].gz : '??').join(' ');
const dmWx = c => ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'].indexOf(c.dm) >> 1;
const COL = { y: ['年', 'year'], m: ['月', 'month'], d: ['日', 'day'], h: ['时', 'hour'] };
const J = () => L('、', ', ');

function personBlock(P, title) {
  const c = P.chart, st = P.strength, y = P.yong;
  const ss = Object.entries(P.shensha).flatMap(([col, list]) => list.map(x => L(`${x.name}（${COL[col][0]}）`, `${tn(x.name)} (${COL[col][1]})`)));
  if (!isEn()) return [
    `## ${title}`,
    `性别：${c.gender === 'F' ? '女' : '男'}；出生：${c.profile.date} ${c.profile.time || '时辰未知'}${c.times.applied ? `（真太阳时修正 ${c.times.shiftMin} 分钟）` : c.times.shiftMin ? '（已去掉夏令时 1 小时）' : ''}`,
    `四柱（年 月 日 时）：${pillarsLine(c)}`,
    `日主：${c.dm}${WX[dmWx(c)]}；强弱（启发式）：${st.label}，帮身占比 ${st.share}`,
    `用神（启发式）：${y.yong.map(v => `${v.name}（${v.grp}）`).join('、')}；忌：${y.ji.map(v => v.name).join('、')}${y.tiaohou ? '；' + y.tiaohou : ''}`,
    `配偶星：${P.spouse.wxName}（${P.spouse.starNames}）；夫妻宫：${P.spouse.palace.zhi}（${P.spouse.palace.god}）`,
    `原局关系：${P.internal.filter(r => !r.minor).map(r => r.name).join('、') || '无'}`,
    ...(P.wealth ? [`财富（启发式）：${P.wealth.level}；${P.wealth.style}；${P.wealth.notes.map(n => n.t).join('；')}`] : []),
    ...(P.career ? [`事业（启发式）：${[...P.career.themes, ...P.career.risks].map(n => n.t).join('；')}`] : []),
    `神煞：${ss.join('、') || '无'}`,
    `大运：${c.dayun.slice(0, 8).map(d => `${d.gz}(${d.startYear}–${d.endYear})`).join(' ')}`,
  ].join('\n');
  return [
    `## ${title}`,
    `Gender: ${c.gender === 'F' ? 'female' : 'male'}; born: ${c.profile.date} ${c.profile.time || '(hour unknown)'}${c.times.applied ? ` (true solar time correction ${c.times.shiftMin} min)` : c.times.shiftMin ? ' (summer time removed: 1 h)' : ''}`,
    `Four pillars (year month day hour): ${pillarsLine(c)}`,
    `Day Master: ${c.dm} ${wxName(dmWx(c))}; strength (heuristic): ${tn(st.label)}, support share ${st.share}`,
    `Useful elements 用神 (heuristic): ${y.yong.map(v => `${v.name} (${tn(v.grp)})`).join(', ')}; unfavourable: ${y.ji.map(v => v.name).join(', ')}${y.tiaohou ? '; ' + y.tiaohou : ''}`,
    `Spouse star: ${P.spouse.wxName} (${P.spouse.starNames}); spouse palace: ${P.spouse.palace.zhi} (${tn(P.spouse.palace.god)})`,
    `Relations in the chart: ${P.internal.filter(r => !r.minor).map(r => r.name).join(', ') || 'none'}`,
    ...(P.wealth ? [`Wealth (heuristic): ${P.wealth.levelText}; ${P.wealth.style}; ${P.wealth.notes.map(n => n.t).join('; ')}`] : []),
    ...(P.career ? [`Career (heuristic): ${[...P.career.themes, ...P.career.risks].map(n => n.t).join('; ')}`] : []),
    `Symbolic stars 神煞: ${ss.join(', ') || 'none'}`,
    `Luck pillars 大运: ${c.dayun.slice(0, 8).map(d => `${d.gz}(${d.startYear}–${d.endYear})`).join(' ')}`,
  ].join('\n');
}

const sc = x => (x ? `${L(x.label, tn(x.label))}(${x.score})` : '—');
export function personalPrompt(P, years, sm) {
  if (!isEn()) return [
    '请根据下面的八字数据（由排盘工具计算），帮我做更深入的分析。强弱、用神和评分是工具的启发式结果，请独立判断，有不同意见请指出。',
    personBlock(P, '命主'),
    ...(sm ? [`工具的总览：${sm.self}`, `宜：${sm.yi.map(v => `${v.name}（颜色${v.color}，方位${v.dir}）`).join('；')}`] : []),
    '## 流年（工具评分：运势 / 事业 / 财富 / 感情）',
    ...years.map(y => `${y.year} ${y.gz}：运势${sc(y.fortune)} 事业${sc(y.career)} 财富${sc(y.wealth)} 感情${sc(y.romance)}；${y.reasons.map(r => r.text).join('；')}`),
    '',
    '请重点说明：性格与格局、事业和财运的走势与适合的方向、感情与婚姻的时间点，以及你不同意工具的地方。',
  ].join('\n');
  return [
    'Please give me a deeper reading of the Bazi data below (calculated by a charting tool). Strength, useful elements and the scores are the tool\'s heuristics: judge for yourself and point out where you disagree. Please answer in English.',
    personBlock(P, 'The person'),
    ...(sm ? [`Tool's overview: ${sm.self}`, `Favourable: ${sm.yi.map(v => `${v.name} (colours ${v.color}; direction ${v.dir})`).join('; ')}`] : []),
    '## Years 流年 (tool scores: fortune / career / wealth / love)',
    ...years.map(y => `${y.year} ${y.gz}: fortune ${sc(y.fortune)} career ${sc(y.career)} wealth ${sc(y.wealth)} love ${sc(y.romance)}; ${y.reasons.map(r => r.text).join('; ')}`),
    '',
    'Please cover: personality and chart structure, the direction of career and money and what suits me, the timing of love and marriage, and where you disagree with the tool.',
  ].join('\n');
}

export function pairPrompt(A, B, pair, years) {
  if (!isEn()) return [
    '请根据下面两个人的八字数据（由排盘工具计算），做一份合婚分析。评分是工具的启发式结果，请独立判断。',
    personBlock(A, `${A.label}`),
    personBlock(B, `${B.label}`),
    '## 两盘之间的关系',
    pair.cross.map(r => r.name).join(J()),
    '## 工具的合婚评分',
    ...pair.parts.map(p => `${p.name}：${p.score}/10（${p.detail}）`),
    `总分：${pair.total}/10`,
    '## 联合流年',
    ...years.map(y => `${y.year} ${y.gz}：${A.label}感情${y.a.romance.label}，${B.label}感情${y.b.romance.label}，联合 ${y.joint}`),
    '',
    '请说明：两人是否合适、相处的主要风险、推进关系和结婚的合适时间，以及你不同意工具的地方。',
  ].join('\n');
  return [
    'Please do a compatibility (合婚) reading for the two people below, from Bazi data calculated by a charting tool. The scores are the tool\'s heuristics: judge for yourself. Please answer in English.',
    personBlock(A, `${A.label}`),
    personBlock(B, `${B.label}`),
    '## Relations between the two charts',
    pair.cross.map(r => r.name).join(J()),
    '## The tool\'s compatibility scores',
    ...pair.parts.map(p => `${p.name}: ${p.score}/10 (${p.detail})`),
    `Total: ${pair.total}/10`,
    '## Years for both',
    ...years.map(y => `${y.year} ${y.gz}: ${A.label} love ${tn(y.a.romance.label)}, ${B.label} love ${tn(y.b.romance.label)}, joint ${y.joint}`),
    '',
    'Please cover: whether they suit each other, the main risks, good times to move the relationship forward and to marry, and where you disagree with the tool.',
  ].join('\n');
}
