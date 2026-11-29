// Finds 合 冲 刑 害 破 三合 三会 暗合 伏吟 反吟 between characters.
// mode 'internal' = inside one chart, 'cross' = between two charts, 'period' = a 大运/流年/流月 against a chart.
import {
  WX, ganWx, wxOf, ke, sheng, isZhi, isChong, pairHas, GAN_HE, GAN_CHONG, LIUHE, LIUHAI, LIUPO,
  XING_GROUPS, XING_PAIR, ZIXING, SANHE, SANHUI, ANHE,
} from './tables.js';
import { L } from './i18n.js';
import { wxName } from './terms.js';

const COLNAME = { y: '年', m: '月', d: '日', h: '时' };
const COLEN = { y: 'year', m: 'month', d: 'day', h: 'hour' };
const owned = (prefix, what) => (prefix ? `${prefix}'s ${what}` : what.charAt(0).toUpperCase() + what.slice(1));
// element name from its Chinese character (for transformed elements)
const wxW = zh => (zh ? wxName(WX.indexOf(zh)) : '');
const XING_EN = { 无恩之刑: 'ungrateful', 恃势之刑: 'power-based', 无礼之刑: 'uncivil' };

// chart → items; owner = 'A' | 'B' | 'P' (period) ; prefix for labels (e.g. 男 / 女)
export function chartItems(chart, owner, prefix = '') {
  const out = [];
  for (const c of ['y', 'm', 'd', 'h']) {
    const p = chart.pillars[c];
    if (!p) continue;
    out.push({ key: `${owner}-${c}-g`, char: p.gan, part: 'gan', owner, col: c, label: L(`${prefix}${COLNAME[c]}干`, owned(prefix, `${COLEN[c]} stem`)) });
    out.push({ key: `${owner}-${c}-z`, char: p.zhi, part: 'zhi', owner, col: c, label: L(`${prefix}${COLNAME[c]}支`, owned(prefix, `${COLEN[c]} branch`)) });
  }
  return out;
}
export function periodItems(gz, label) {
  return [
    { key: 'P-p-g', char: gz[0], part: 'gan', owner: 'P', col: 'p', label: L(`${label}干`, `${label} stem`) },
    { key: 'P-p-z', char: gz[1], part: 'zhi', owner: 'P', col: 'p', label: L(`${label}支`, `${label} branch`) },
  ];
}

const okPair = (a, b, mode) =>
  mode === 'internal' ? a.owner === b.owner : mode === 'cross' ? a.owner !== b.owner && a.owner !== 'P' && b.owner !== 'P' : (a.owner === 'P') !== (b.owner === 'P');

const liuheWx = (a, b, s) => {
  const h = pairHas(LIUHE, a, b);
  if (!h) return null;
  if (h[2] === 'wuwei') return s.wuweiHe === 'tu' ? '土' : s.wuweiHe === 'huo' ? '火' : '';
  return WX[h[2]];
};

// pillar order, for side-by-side checks inside one chart
const POS = { y: 0, m: 1, d: 2, h: 3 };
// 合化 inside one chart (R-gan-he): the pair is side by side (checked by the caller), the transformed element
// holds the month (月令本气), no other stem controls it, and it is not one-to-many (争合 · 妒合)
function huaCheck(a, b, hwx, G, Z) {
  const mine = G.filter(g => g.owner === a.owner);
  const month = Z.find(z => z.owner === a.owner && z.col === 'm');
  const many = [a, b].some(t => mine.filter(g => g.char === t.char).length > 1);
  const ctl = mine.filter(g => g !== a && g !== b && ke(ganWx(g.char), hwx));
  const why = [];
  if (many) why.push({ k: 'many', zh: '一对多（争合、妒合）不化', en: 'one-to-many (contested) combinations do not transform' });
  if (!month || wxOf(month.char) !== hwx) why.push({ k: 'month', zh: `化神${WX[hwx]}不得月令${month ? `（月支${month.char}）` : ''}`, en: `${wxName(hwx)} does not hold the month${month ? ` (month branch ${month.char})` : ''}` });
  if (ctl.length) why.push({ k: 'ctl', zh: `${ctl.map(g => g.char).join('')}克化神${WX[hwx]}`, en: `${ctl.map(g => g.char).join('')} controls ${wxName(hwx)}` });
  return { ok: !why.length, why, month: month?.char || null };
}

export function findRelations(items, mode, s) {
  const rel = [];
  const push = r => rel.push(r);
  const Z = items.filter(i => i.part === 'zhi'), G = items.filter(i => i.part === 'gan');
  // ---- branch pairs ----
  for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) {
    const a = Z[i], b = Z[j];
    if (!okPair(a, b, mode)) continue;
    const x = a.char, y = b.char, keys = [a.key, b.key], base = { kind: 'zhi', keys, items: [a, b] };
    if (x === y) {
      if (mode === 'period') push({ ...base, type: '伏吟', tone: 'mid', name: L(`${x}${y}伏吟`, `${x}${y} Fu Yin 伏吟`), rule: 'R-fuyin' });
      if (ZIXING.includes(x)) push({ ...base, type: '自刑', tone: 'bad', name: L(`${x}${y}自刑`, `${x}${y} Self-punishment 自刑`), rule: 'R-zhi-xing' });
      continue;
    }
    const he = liuheWx(x, y, s);
    if (he !== null) push({ ...base, type: '六合', tone: 'good', name: L(`${x}${y}合${he ? '（化' + he + '）' : ''}`, `${x}${y} Harmony 合${he ? ` (→ ${wxW(he)})` : ''}`), wx: he, rule: 'R-zhi-liuhe' });
    if (isChong(x, y)) push({ ...base, type: '六冲', tone: 'bad', name: L(`${x}${y}冲`, `${x}${y} Clash 冲`), rule: 'R-zhi-chong' });
    if (pairHas(LIUHAI, x, y)) push({ ...base, type: '六害', tone: 'bad', name: L(`${x}${y}害`, `${x}${y} Harm 害`), rule: 'R-zhi-hai' });
    for (const g of XING_GROUPS) if (g.set.includes(x) && g.set.includes(y)) push({ ...base, type: '相刑', tone: 'bad', name: L(`${x}${y}刑（${g.name}）`, `${x}${y} Punishment 刑 (${XING_EN[g.name]})`), rule: 'R-zhi-xing' });
    const xp = pairHas(XING_PAIR, x, y);
    if (xp) push({ ...base, type: '相刑', tone: 'bad', name: L(`${x}${y}刑（${xp[2]}）`, `${x}${y} Punishment 刑 (${XING_EN[xp[2]]})`), rule: 'R-zhi-xing' });
    if (pairHas(LIUPO, x, y)) push({ ...base, type: '六破', tone: 'mid', name: L(`${x}${y}破`, `${x}${y} Destruction 破`), minor: true, rule: 'R-zhi-po' });
    if (pairHas(ANHE[s.anheList] || ANHE.common, x, y)) push({ ...base, type: '暗合', tone: 'good', name: L(`${x}${y}暗合`, `${x}${y} Hidden Harmony 暗合`), minor: true, rule: 'R-zhi-anhe' });
    for (const g of SANHE) if (g.set.includes(x) && g.set.includes(y)) {
      const half = g.set[1] === x || g.set[1] === y;
      const miss = g.set.find(c => c !== x && c !== y);
      push({ ...base, type: half ? '半合' : '拱合', tone: 'good', minor: !half, miss, name: L(`${x}${y}${half ? '半合' : '拱合'}${WX[g.wx]}局（缺${miss}）`, `${x}${y} ${half ? 'Half Harmony 半合' : 'Arched Harmony 拱合'} ${wxName(g.wx)} (no ${miss})`), wx: WX[g.wx], rule: 'R-zhi-sanhe' });
    }
    for (const g of SANHUI) if (g.set.includes(x) && g.set.includes(y)) {
      const miss = g.set.find(c => c !== x && c !== y);
      push({ ...base, type: '半会', tone: 'good', minor: true, miss, name: L(`${x}${y}半会${WX[g.wx]}（缺${miss}）`, `${x}${y} Half Directional 半会 ${wxName(g.wx)} (no ${miss})`), wx: WX[g.wx], rule: 'R-zhi-sanhui' });
    }
  }
  // ---- branch triples (三合 三会 三刑) ----
  const triple = (set, type, tone, name, wx, rule) => {
    const pick = set.map(c => Z.filter(z => z.char === c));
    if (pick.some(p => !p.length)) return;
    // choose one item per branch; prefer combinations that satisfy the mode
    for (const a of pick[0]) for (const b of pick[1]) for (const c of pick[2]) {
      const tri = [a, b, c];
      const owners = new Set(tri.map(t => t.owner));
      const ok = mode === 'internal' ? owners.size === 1 : mode === 'cross' ? owners.size === 2 && !owners.has('P') : owners.has('P') && owners.size === 2;
      if (!ok) continue;
      push({ kind: 'zhi', type, tone, name, wx, rule, keys: tri.map(t => t.key), items: tri, triple: true });
      return;
    }
  };
  for (const g of SANHE) triple(g.set, '三合', 'good', L(`${g.set.join('')}三合${WX[g.wx]}局`, `${g.set.join('')} Three Harmony 三合 ${wxName(g.wx)}`), WX[g.wx], 'R-zhi-sanhe');
  for (const g of SANHUI) triple(g.set, '三会', 'good', L(`${g.set.join('')}三会${WX[g.wx]}方`, `${g.set.join('')} Directional Combo 三会 ${wxName(g.wx)}`), WX[g.wx], 'R-zhi-sanhui');
  for (const g of XING_GROUPS) triple(g.set, '三刑', 'bad', L(`${g.set.join('')}三刑（${g.name}）`, `${g.set.join('')} Three Punishment 三刑 (${XING_EN[g.name]})`), null, 'R-zhi-xing');
  // ---- stem pairs ----
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
    const a = G[i], b = G[j];
    if (!okPair(a, b, mode)) continue;
    const x = a.char, y = b.char, base = { kind: 'gan', keys: [a.key, b.key], items: [a, b] };
    const he = GAN_HE.find(h => (h[0] === x && h[1] === y) || (h[0] === y && h[1] === x));
    if (he && mode === 'internal' && Math.abs(POS[a.col] - POS[b.col]) > 1) {
      // not side by side: only a weak 遥合, never transforms
      push({ ...base, type: '遥合', tone: 'mid', name: L(`${x}${y}遥合`, `${x}${y} Distant Combination 遥合`), wx: null, rule: 'R-gan-he' });
    } else if (he && mode === 'internal') {
      const hua = huaCheck(a, b, he[2], G, Z);
      push({ ...base, type: '五合', tone: 'good', hua, wx: hua.ok ? WX[he[2]] : null, rule: 'R-gan-he',
        name: hua.ok ? L(`${x}${y}合化${WX[he[2]]}`, `${x}${y} Combination 合, transforms to ${wxName(he[2])}`) : L(`${x}${y}合（不化）`, `${x}${y} Combination 合 (no transformation)`) });
    } else if (he) {
      // across two charts or with a luck pillar / year: the stems bind, no transformation is claimed
      push({ ...base, type: '五合', tone: 'good', name: L(`${x}${y}合`, `${x}${y} Combination 合`), wx: null, rule: 'R-gan-he' });
    }
    if (pairHas(GAN_CHONG, x, y)) push({ ...base, type: '天干冲', tone: 'bad', name: L(`${x}${y}冲`, `${x}${y} Stem Clash 冲`), rule: 'R-gan-chong' });
    const dmInvolved = a.col === 'd' || b.col === 'd';
    if (mode !== 'internal' && dmInvolved && !he && !pairHas(GAN_CHONG, x, y)) {
      const ex = ganWx(x), ey = ganWx(y);
      if (ke(ex, ey)) push({ ...base, type: '克', tone: 'mid', name: L(`${x}克${y}`, `${x} controls ${y} 克`), minor: true, rule: 'R-base-wuxing' });
      else if (ke(ey, ex)) push({ ...base, type: '克', tone: 'mid', name: L(`${y}克${x}`, `${y} controls ${x} 克`), minor: true, rule: 'R-base-wuxing' });
      else if (sheng(ex, ey)) push({ ...base, type: '生', tone: 'good', name: L(`${x}生${y}`, `${x} supports ${y} 生`), minor: true, rule: 'R-base-wuxing' });
      else if (sheng(ey, ex)) push({ ...base, type: '生', tone: 'good', name: L(`${y}生${x}`, `${y} supports ${x} 生`), minor: true, rule: 'R-base-wuxing' });
    }
  }
  // ---- 争合 / 妒合: one stem 合 by two or more identical stems ----
  for (const h of GAN_HE) for (const [one, two] of [[h[0], h[1]], [h[1], h[0]]]) {
    const ones = G.filter(g => g.char === one), twos = G.filter(g => g.char === two);
    if (ones.length === 1 && twos.length >= 2) {
      const all = [...ones, ...twos];
      const owners = new Set(all.map(t => t.owner));
      if (mode === 'internal' && owners.size !== 1) continue;
      if (mode === 'cross' && owners.size < 2) continue;
      if (mode === 'period' && !owners.has('P')) continue;
      push({ kind: 'gan', type: '争合', tone: 'bad', name: L(`${twos.length}个${two}争合一个${one}`, `${twos.length} ${two} compete for one ${one} 争合`), keys: all.map(t => t.key), items: all, rule: 'R-gan-zhenghe' });
    }
  }
  // ---- pillar level: 伏吟 / 反吟 (天克地冲) ----
  if (mode !== 'internal') {
    const cols = owner => ['y', 'm', 'd', 'h', 'p'].map(c => [items.find(t => t.owner === owner && t.col === c && t.part === 'gan'), items.find(t => t.owner === owner && t.col === c && t.part === 'zhi')]).filter(p => p[0] && p[1]);
    const owners = [...new Set(items.map(t => t.owner))];
    for (let i = 0; i < owners.length; i++) for (let j = i + 1; j < owners.length; j++) {
      if (mode === 'period' && owners[i] !== 'P' && owners[j] !== 'P') continue;
      for (const [ga, za] of cols(owners[i])) for (const [gb, zb] of cols(owners[j])) {
        const gk = ke(ganWx(ga.char), ganWx(gb.char)) || ke(ganWx(gb.char), ganWx(ga.char)) || pairHas(GAN_CHONG, ga.char, gb.char);
        if (ga.char === gb.char && za.char === zb.char) push({ kind: 'pillar', type: '伏吟', tone: 'mid', name: L(`${ga.char}${za.char}伏吟`, `${ga.char}${za.char} Fu Yin 伏吟`), keys: [ga.key, za.key, gb.key, zb.key], items: [ga, za, gb, zb], rule: 'R-fuyin' });
        else if (gk && isChong(za.char, zb.char)) push({ kind: 'pillar', type: '反吟', tone: 'bad', name: L(`${ga.char}${za.char}与${gb.char}${zb.char}天克地冲`, `${ga.char}${za.char} vs ${gb.char}${zb.char} Fan Yin 天克地冲`), keys: [ga.key, za.key, gb.key, zb.key], items: [ga, za, gb, zb], rule: 'R-fuyin' });
      }
    }
  }
  return rel;
}

export const TYPE_ORDER = ['三会', '三合', '六合', '五合', '半合', '暗合', '拱合', '遥合', '半会', '生', '伏吟', '六冲', '反吟', '六害', '三刑', '相刑', '自刑', '天干冲', '争合', '六破', '克'];
export const sortRelations = rs => rs.slice().sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));

// convenience: does a period branch 合/冲/害/刑/破 a given chart branch?
export function branchRelation(x, y, s) {
  const out = [];
  if (x === y) out.push('伏吟');
  if (liuheWx(x, y, s) !== null) out.push('六合');
  if (isZhi(x) && isChong(x, y)) out.push('六冲');
  if (pairHas(LIUHAI, x, y)) out.push('六害');
  if (XING_GROUPS.some(g => g.set.includes(x) && g.set.includes(y) && x !== y) || pairHas(XING_PAIR, x, y) || (x === y && ZIXING.includes(x))) out.push('相刑');
  if (pairHas(LIUPO, x, y)) out.push('六破');
  if (SANHE.some(g => g.set.includes(x) && g.set.includes(y) && x !== y)) out.push('三合');
  return out;
}
export { wxOf };
