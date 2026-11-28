// 身强弱 and 用神 — a transparent HEURISTIC (RULES.md "Heuristics → strength").
// Classical idea (得令 得地 得生 得助, 扶抑, 调候); the numbers are ours and live in config.js.
import { WX, ganWx, zhiWx, HIDDEN, tenGod, GOD_GROUP, groupWx, wxGroup, SEASON } from './tables.js';
import { WEIGHTS } from './config.js';
import { L } from './i18n.js';
import { te, wxName } from './terms.js';
const PEN = { y: 'Year', m: 'Month', d: 'Day', h: 'Hour' };

const POSKEY = { y: 'y', m: 'm', d: 'd', h: 'h' };

// element totals: visible (stems + branch 本气) and weighted (stems + hidden stems by share, × position weight)
export function elementTotals(chart) {
  const vis = [0, 0, 0, 0, 0], wt = [0, 0, 0, 0, 0];
  for (const c of ['y', 'm', 'd', 'h']) {
    const p = chart.pillars[c];
    if (!p) continue;
    vis[ganWx(p.gan)]++; vis[zhiWx(p.zhi)]++;
    const gw = c === 'd' ? 1 : WEIGHTS.pos[POSKEY[c] + 'Gan'];
    wt[ganWx(p.gan)] += gw;
    const hs = HIDDEN[p.zhi], sh = WEIGHTS.hidden[hs.length];
    hs.forEach((g, i) => { wt[ganWx(g)] += sh[i] * WEIGHTS.pos[POSKEY[c] + 'Zhi']; });
  }
  return { visible: vis, weighted: wt.map(v => Math.round(v * 100) / 100) };
}

export function strength(chart) {
  const dm = chart.dm, dmWx = ganWx(dm);
  const groups = { 比劫: 0, 食伤: 0, 财: 0, 官杀: 0, 印: 0 };
  const rows = [];
  for (const c of ['y', 'm', 'd', 'h']) {
    const p = chart.pillars[c];
    if (!p) continue;
    if (c !== 'd') {
      const w = WEIGHTS.pos[c + 'Gan'], grp = GOD_GROUP[tenGod(dm, p.gan)];
      groups[grp] += w;
      rows.push({ where: L(`${{ y: '年', m: '月', h: '时' }[c]}干 ${p.gan}`, `${PEN[c]} stem ${p.gan}`), god: tenGod(dm, p.gan), grp, w });
    }
    const hs = HIDDEN[p.zhi], sh = WEIGHTS.hidden[hs.length], pw = WEIGHTS.pos[c + 'Zhi'];
    hs.forEach((g, i) => {
      const w = sh[i] * pw, grp = GOD_GROUP[tenGod(dm, g)];
      groups[grp] += w;
      rows.push({ where: L(`${{ y: '年', m: '月', d: '日', h: '时' }[c]}支 ${p.zhi}·${g}`, `${PEN[c]} branch ${p.zhi}, hidden ${g}`), god: tenGod(dm, g), grp, w: Math.round(w * 100) / 100 });
    });
  }
  const total = Object.values(groups).reduce((a, b) => a + b, 0);
  const support = groups.印 + groups.比劫;
  const share = support / total;
  const mz = chart.pillars.m.zhi;
  const deLing = ['印', '比劫'].includes(GOD_GROUP[tenGod(dm, HIDDEN[mz][0])]);
  const deDi = ['y', 'm', 'd', 'h'].some(c => chart.pillars[c] && HIDDEN[chart.pillars[c].zhi].some(g => ganWx(g) === dmWx));
  let label = share >= WEIGHTS.strong ? '身强' : share <= WEIGHTS.weak ? '身弱' : '中和';
  const flags = [];
  if (share >= WEIGHTS.extremeStrong) flags.push(L('帮身力量极旺，可能成专旺/从强格，需人工判断', 'Support is extremely strong: this may be a Dominant (专旺/从强) structure. Needs a human reading.'));
  if (share <= WEIGHTS.extremeWeak) flags.push(L('日主几乎无根无助，可能成从格，需人工判断', 'The Day Master has almost no roots or support: this may be a Follower (从格) structure. Needs a human reading.'));
  if (!chart.hourKnown) flags.push(L('时辰未知，只按三柱计算', 'Birth hour unknown: counted from three pillars only.'));
  return {
    label, share: Math.round(share * 100) / 100, groups: mapRound(groups), total: Math.round(total * 100) / 100,
    deLing, deDi, rows, flags,
  };
}
const mapRound = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]));

// 扶抑 用神 + 调候 note
export function yongShen(chart, st) {
  const dmWx = ganWx(chart.dm);
  const g = st.groups, reasons = [];
  let order;
  if (st.label === '身弱' || (st.label === '中和' && st.share < 0.5)) {
    const enemies = ['食伤', '财', '官杀'].sort((a, b) => g[b] - g[a]);
    const top = enemies[0];
    reasons.push(L(`身弱：最重的耗身力量是${top}（${g[top]}）`, `Weak: the heaviest draining force is ${te(top)} ${top} (${g[top]})`));
    if (top === '财') { order = ['比劫', '印']; reasons.push(L('财多身弱，先用比劫帮身分财，再用印生身', 'Much Wealth on a weak Day Master: first Companions 比劫 to help and share the load, then Resource 印 to support')); }
    else { order = ['印', '比劫']; reasons.push(top === '官杀' ? L('官杀重，先用印化杀生身', 'Heavy Power 官杀: first Resource 印 to turn the pressure into support') : L('食伤重，先用印制食伤、生身', 'Heavy Output 食伤: first Resource 印 to restrain Output and support the Day Master')); }
  } else {
    const helpers = ['比劫', '印'].sort((a, b) => g[b] - g[a]);
    const top = helpers[0];
    reasons.push(L(`身强：帮身力量中最重的是${top}（${g[top]}）`, `Strong: the heaviest supporting force is ${te(top)} ${top} (${g[top]})`));
    if (top === '比劫') { order = ['官杀', '食伤', '财']; reasons.push(L('比劫重，先用官杀克制，再用食伤泄秀', 'Heavy Companions 比劫: first Power 官杀 to restrain, then Output 食伤 to release')); }
    else { order = ['财', '食伤', '官杀']; reasons.push(L('印重，先用财破印，再用食伤泄身', 'Heavy Resource 印: first Wealth 财 to break it, then Output 食伤 to release')); }
  }
  const yong = order.map(grp => ({ grp, wx: groupWx(dmWx, grp), name: wxName(groupWx(dmWx, grp)) }));
  const yongSet = new Set(yong.map(y => y.wx));
  const ji = [0, 1, 2, 3, 4].filter(w => !yongSet.has(w)).sort((a, b) => {
    const ga = g[wxGroup(dmWx, a)], gb = g[wxGroup(dmWx, b)];
    return gb - ga;
  }).map(w => ({ wx: w, name: wxName(w), grp: wxGroup(dmWx, w) }));
  // 调候
  const season = SEASON[chart.pillars.m.zhi];
  const tot = elementTotals(chart).weighted;
  let tiaohou = '';
  if (season === '冬' && tot[1] < 1) tiaohou = L('冬月生，命局寒冷缺火，调候喜火', 'Born in winter: the chart is cold and lacks Fire, so climate balance (调候) favours Fire');
  if (season === '夏' && tot[4] < 1) tiaohou = L('夏月生，命局燥热缺水，调候喜水', 'Born in summer: the chart is hot and dry and lacks Water, so climate balance (调候) favours Water');
  return { yong, ji, reasons, tiaohou };
}
