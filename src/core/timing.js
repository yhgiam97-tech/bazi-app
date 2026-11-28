// Joint timing for two people: 流年 and 流月 scans, shared windows, and a staged action calendar. HEURISTIC.
import { ratePeriod } from './personal.js';
import { yearGanZhi, dayunAt, monthsBetween, touchesGhostMonth } from './calendar.js';

const joint = (a, b) => {
  // both must be open; a hit to either palace drags the pair down
  const hurt = x => x.reasons.some(r => r.dim === 'r' && r.delta <= -1);
  let v = Math.min(a.romance.score, b.romance.score) * 0.6 + (a.romance.score + b.romance.score) * 0.2 + (a.fortune.score + b.fortune.score) * 0.1;
  if (hurt(a)) v -= 0.5;
  if (hurt(b)) v -= 0.5;
  return Math.round(v * 100) / 100;
};

export function jointYears(A, B, from, n, s) {
  const out = [];
  for (let y = from; y < from + n; y++) {
    const gz = yearGanZhi(y);
    const a = ratePeriod(A, gz, s, { kind: 'year', dayunGz: dayunAt(A.chart, y)?.gz });
    const b = ratePeriod(B, gz, s, { kind: 'year', dayunGz: dayunAt(B.chart, y)?.gz });
    out.push({ year: y, gz, a, b, joint: joint(a, b), dayunA: dayunAt(A.chart, y), dayunB: dayunAt(B.chart, y) });
  }
  return out;
}

export function jointMonths(A, B, fromDate, months, s) {
  const to = new Date(fromDate.getTime() + months * 30.5 * 864e5);
  return monthsBetween(fromDate, to).map(m => {
    const a = ratePeriod(A, m.gz, s, { kind: 'month' }), b = ratePeriod(B, m.gz, s, { kind: 'month' });
    return { ...m, a, b, joint: joint(a, b), ghost: s.avoidGhostMonth ? touchesGhostMonth(m) : false };
  });
}

// time score for 合婚 (0..10): how many of the next years both people's romance runs high together
export function timingScore(years) {
  if (!years.length) return 5;
  const good = years.filter(y => y.joint >= 0.8).length, ok = years.filter(y => y.joint >= 0.3).length;
  return Math.max(0, Math.min(10, 3 + good * 2 + ok * 0.5));
}

export const STAGES = [
  { key: 'warm', name: '升温', gapMonths: 0, yi: '多见面、把网聊转到线下' },
  { key: 'confess', name: '挑明心意', gapMonths: 1, yi: '把话挑明或试探' },
  { key: 'official', name: '确定关系', gapMonths: 2, yi: '确定关系' },
  { key: 'engage', name: '见家长、订婚', gapMonths: 5, yi: '见家长、订婚' },
  { key: 'wed', name: '结婚', gapMonths: 4, yi: '领证、婚礼' },
];

// Place stages on the best months, in order, respecting a minimum gap. startStage lets a couple skip done steps.
export function stagePlan(months, startStage = 'warm', yearMap = null) {
  const idx = STAGES.findIndex(st => st.key === startStage);
  const plan = [];
  let cursor = 0;
  for (let i = Math.max(0, idx); i < STAGES.length; i++) {
    const st = STAGES[i];
    if (st.key === 'warm') { plan.push({ stage: st, month: months[0], index: 0 }); cursor = 0; continue; }
    const start = cursor + (plan.length ? st.gapMonths : 0);
    const end = Math.min(months.length, start + 8);
    let best = null;
    for (let k = start; k < end; k++) {
      const m = months[k];
      if (!m) break;
      if (m.a.romance.score <= -1 || m.b.romance.score <= -1) continue;
      if (st.key === 'wed' && m.ghost) continue;
      let v = m.joint;
      if (st.key === 'wed' && yearMap) v += 0.3 * (yearMap[m.startYear]?.joint || 0);
      if (!best || v > best.v) best = { k, v };
    }
    if (!best) break;
    plan.push({ stage: st, month: months[best.k], index: best.k, score: best.v });
    cursor = best.k;
  }
  return plan;
}

// 宜 / 忌 text for one month
export function yiJi(m, stageAtMonth) {
  const yi = [], ji = [];
  const pal = x => x.reasons.find(r => r.dim === 'r' && r.delta <= -1);
  if (stageAtMonth) yi.push(stageAtMonth.stage.yi);
  const pa = pal(m.a), pb = pal(m.b);
  if (pa || pb) ji.push('重大推进（有人夫妻宫受冲害）');
  if (m.a.reasons.some(r => r.rule === 'R-gan-zhenghe') || m.b.reasons.some(r => r.rule === 'R-gan-zhenghe')) ji.push('高调公开，防竞争者');
  if (m.joint >= 0.8 && !stageAtMonth) yi.push('加深相处、约会');
  if (m.joint < 0 && !ji.length) ji.push('表白或施压');
  if (m.ghost) ji.push('定婚期（农历七月）');
  if (!yi.length) yi.push('维持节奏、多沟通');
  if (!ji.length) ji.push('急于求成');
  return { yi: yi.join('；'), ji: ji.join('；') };
}
