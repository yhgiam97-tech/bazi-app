// Shared UI pieces: escaping, pillar grid, explanation text, bars, 大运 band, pair diagram.
import { WX, WX_KEY, wxOf, tenGod, tenGodZhi, HIDDEN, nayin, changSheng, xunKong, GOD_MEANING, ganYang, zhiYang, isGan } from '../core/tables.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const wxClass = c => WX_KEY[wxOf(c)];
export const RULES_URL = 'https://github.com/yhgiam97-tech/bazi-app/blob/main/RULES.md';
export const ruleLink = id => id ? `<a class="why" href="${RULES_URL}#${esc(id.toLowerCase())}" target="_blank" rel="noopener">依据</a>` : '';
export const COLS = ['h', 'd', 'm', 'y'];
export const COLNAME = { y: '年柱', m: '月柱', d: '日柱', h: '时柱' };
export const toneChip = (tone, text) => `<span class="chip ${esc(tone)}">${esc(text)}</span>`;
// a rating is a small dot plus the word, not a boxed pill: lighter on screens full of ratings
export const rateChip = (label, prefix = '') => {
  const tone = { 利: 'good', 旺: 'good', 平: 'mid', 忌: 'bad', 扰: 'bad' }[label] || 'mid';
  return `<span class="rate ${tone}"><i aria-hidden="true"></i>${esc(prefix)}${esc(label)}</span>`;
};

// one person's 四柱 grid; each character is a button with data-k="A-col-g|z"
export function pillarGrid(A, owner = 'A', opts = {}) {
  const c = A.chart, dm = c.dm, s = opts.settings;
  const head = COLS.map(k => `<th scope="col">${COLNAME[k]}</th>`).join('');
  const row = (label, f, cls = '') => `<tr class="${cls}"><th scope="row">${label}</th>${COLS.map(k => `<td>${c.pillars[k] ? f(c.pillars[k], k) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`;
  const ch = (char, k, part) => `<button type="button" class="ch ${wxClass(char)}" data-k="${owner}-${k}-${part}" aria-label="${esc(COLNAME[k] + (part === 'g' ? '天干' : '地支') + char)}">${esc(char)}</button>`;
  const ss = A.shensha || {};
  return `<div class="scroll"><table class="pillars">
    <thead><tr><th></th>${head}</tr></thead><tbody>
    ${row('十神', (p, k) => k === 'd' ? '<b>日主</b>' : esc(tenGod(dm, p.gan)), 'small')}
    ${row('天干', (p, k) => ch(p.gan, k, 'g'), 'big')}
    ${row('地支', (p, k) => ch(p.zhi, k, 'z'), 'big')}
    ${row('藏干', p => HIDDEN[p.zhi].map(g => `<span class="hid ${wxClass(g)}">${g}<small>${esc(tenGod(dm, g))}</small></span>`).join(''), 'small')}
    ${row('纳音', p => esc(nayin(p.gz)), 'small')}
    ${row('星运', p => esc(changSheng(dm, p.zhi, s?.changShengSchool)), 'small')}
    ${row('神煞', (p, k) => (ss[k] || []).map(x => `<span class="ss ${x.tone}" title="${esc(x.basis + '：' + x.note)}">${esc(x.name)}</span>`).join(''), 'small ssrow')}
    </tbody></table></div>`;
}

// 四柱 as four cards (时 日 月 年); 日主 card is highlighted. Details (纳音, 星运, 神煞) sit in a fold-out table.
export function pillarCards(A, owner = 'A', opts = {}) {
  const c = A.chart, dm = c.dm, s = opts.settings, ss = A.shensha || {};
  const ch = (char, k, part) => `<button type="button" class="ch ${wxClass(char)}" data-k="${owner}-${k}-${part}" aria-label="${esc(COLNAME[k] + (part === 'g' ? '天干' : '地支') + char)}">${esc(char)}</button>`;
  const cards = COLS.map(k => {
    const p = c.pillars[k];
    if (!p) return `<div class="pcol unk"><span class="pl">${COLNAME[k]}</span><span class="pg">时辰未知</span></div>`;
    return `<div class="pcol${k === 'd' ? ' dm' : ''}">
      <span class="pl">${COLNAME[k]}</span>
      <span class="pg">${k === 'd' ? '日主' : esc(tenGod(dm, p.gan))}</span>
      ${ch(p.gan, k, 'g')}${ch(p.zhi, k, 'z')}
      <span class="phid">${HIDDEN[p.zhi].map(g => `<span class="${wxClass(g)}" title="${esc(tenGod(dm, g))}">${g}</span>`).join('')}</span>
      <span class="pny">${esc(nayin(p.gz))}</span></div>`;
  }).join('');
  const row = (label, f) => `<tr><th scope="row">${label}</th>${COLS.map(k => `<td>${c.pillars[k] ? f(c.pillars[k], k) : '—'}</td>`).join('')}</tr>`;
  return `<div class="pcards">${cards}</div>
    <details class="pmore"><summary>藏干十神、星运、神煞</summary><div class="scroll"><table class="tbl pdet"><thead><tr><th></th>${COLS.map(k => `<th scope="col">${COLNAME[k]}</th>`).join('')}</tr></thead><tbody>
    ${row('藏干', p => HIDDEN[p.zhi].map(g => `<span class="${wxClass(g)}">${g}</span>${esc(tenGod(dm, g))}`).join('<br>'))}
    ${row('星运', p => esc(changSheng(dm, p.zhi, s?.changShengSchool)))}
    ${row('神煞', (p, k) => (ss[k] || []).map(x => `<span class="ss ${x.tone}" title="${esc(x.basis + '：' + x.note)}">${esc(x.name)}</span>`).join('') || '—')}
    </tbody></table></div></details>`;
}

// explanation for one character of a chart
export function charInfo(A, k) {
  const [, col, part] = k.split('-');
  const c = A.chart, p = c.pillars[col];
  if (!p) return `<b>${COLNAME[col]}</b><p>时辰未知，这一柱空缺。拿到时辰后再补上。</p>`;
  const ch = part === 'g' ? p.gan : p.zhi, dm = c.dm;
  const yy = (isGan(ch) ? ganYang(ch) : zhiYang(ch)) ? '阳' : '阴';
  const god = part === 'g' ? (col === 'd' ? '日主' : tenGod(dm, ch)) : tenGodZhi(dm, ch);
  let html = `<b>${COLNAME[col]}${part === 'g' ? '天干' : '地支'} ${esc(ch)}</b> · ${yy}${WX[wxOf(ch)]} · ${toneChip('mid', god)}`;
  if (god !== '日主' && GOD_MEANING[god]) html += `<p>${esc(god)}：${esc(GOD_MEANING[god])}</p>`;
  if (god === '日主') html += `<p>日主代表命主本人。强弱：${esc(A.strength.label)}；用神：${A.yong.yong.map(y => esc(y.name)).join('、')}。</p>`;
  if (part === 'z') {
    html += `<p>藏干：${HIDDEN[ch].map(g => `${g}（${tenGod(dm, g)}）`).join('、')}　星运：${esc(changSheng(dm, ch))}</p>`;
    if (col === 'd') html += `<p>日支是<b>夫妻宫</b>。</p>`;
  }
  const ss = (A.shensha?.[col] || []);
  if (ss.length) html += `<p>本柱神煞：${ss.map(x => `${esc(x.name)}（${esc(x.basis)}；${esc(x.note)}）`).join('；')}</p>`;
  return html;
}

// horizontal bars for 五行
export function elementBars(totals, label = '') {
  const max = Math.max(...totals, 1);
  return `<div class="bars" role="list" aria-label="${esc(label)}">${totals.map((v, i) => `<div class="bar-row" role="listitem"><span class="bl ${WX_KEY[i]}">${WX[i]}</span><span class="bt"><span class="bf ${WX_KEY[i]}" style="width:${(v / max) * 100}%"></span></span><span class="bv">${v}</span></div>`).join('')}</div>`;
}

// 大运 band at true time scale
export function dayunBand(rows, opts) {
  const S = opts.from, E = opts.to, pc = v => ((v - S) / (E - S)) * 100;
  const today = opts.today;
  const track = list => list.map(d => {
    const l = Math.max(d.startYear, S), r = Math.min(d.endYear + 1, E);
    if (r <= l) return '';
    const full = d.startYear >= S && d.endYear + 1 <= E && (E - S) <= 34;
    const now = today >= d.startYear && today < d.endYear + 1;
    return `<div class="seg${now ? ' now' : ''}" style="left:${pc(l)}%;width:${pc(r) - pc(l)}%" title="${esc(d.gz)} ${d.startYear}–${d.endYear}">${esc(d.gz)}${full ? ` ${d.startYear}–${String(d.endYear).slice(2)}` : ''}</div>`;
  }).join('');
  const marks = (opts.windows || []).map(w => `<div class="win" style="left:${pc(w[0])}%;width:${pc(w[1]) - pc(w[0])}%"></div>`).join('') + `<div class="today" style="left:${pc(today)}%"></div>`;
  const ticks = [];
  const step = (E - S) > 36 ? 10 : (E - S) > 18 ? 4 : 2;
  for (let y = Math.ceil(S / step) * step; y < E; y += step) if (pc(y) > 4 && pc(y) < 96) ticks.push(`<span style="left:${pc(y)}%">${y}</span>`);
  return `<div class="dy">${rows.map(r => `<div class="dyrow"><span class="dyl">${esc(r.label)}</span><div class="trk">${marks}${track(r.list)}</div></div>`).join('')}<div class="dyrow"><span></span><div class="axis">${ticks.join('')}</div></div></div>`;
}

// ---------- pair diagram ----------
export function pairDiagramHtml(A, B, s) {
  const cell = (P, owner, k, part) => {
    const p = P.chart.pillars[k];
    if (!p) return `<button type="button" class="ch unk" data-k="${owner}-${k}-${part}">?</button>`;
    const ch = part === 'g' ? p.gan : p.zhi;
    return `<button type="button" class="ch ${wxClass(ch)}" data-k="${owner}-${k}-${part}">${esc(ch)}</button>`;
  };
  const tg = (P, k, part) => { const p = P.chart.pillars[k]; if (!p) return '—'; return part === 'g' ? (k === 'd' ? '日主' : tenGod(P.chart.dm, p.gan)) : tenGodZhi(P.chart.dm, p.zhi); };
  const grid = (P, owner, top) => COLS.map(k => {
    const lab = `<span class="plab">${COLNAME[k]}</span>`, ts = `<span class="tg">${esc(tg(P, k, 'g'))}</span>`, tb = `<span class="tg">${esc(tg(P, k, 'z'))}</span>`;
    return top ? `<div class="col">${lab}${ts}${cell(P, owner, k, 'g')}${cell(P, owner, k, 'z')}${tb}</div>` : `<div class="col">${tb}${cell(P, owner, k, 'z')}${cell(P, owner, k, 'g')}${ts}${lab}</div>`;
  }).join('');
  return `<div class="pair" id="pair">
    <div class="who">${esc(A.label)} · ${esc(A.chart.dm)}${WX[wxOf(A.chart.dm)]}日主 · ${esc(A.strength.label)}</div>
    <div class="pgrid" id="gA">${grid(A, 'A', true)}</div>
    <div class="gap"></div>
    <div class="pgrid" id="gB">${grid(B, 'B', false)}</div>
    <div class="who">${esc(B.label)} · ${esc(B.chart.dm)}${WX[wxOf(B.chart.dm)]}日主 · ${esc(B.strength.label)}${B.chart.hourKnown ? '' : ' · 时辰未知'}</div>
    <svg id="lines" aria-hidden="true"></svg></div>
    <div class="legend"><span><i class="lg good"></i>合</span><span><i class="lg good dash"></i>三合 / 三会</span><span><i class="lg bad"></i>冲</span><span><i class="lg bad dot"></i>害 / 刑 / 破</span><button type="button" class="linkbtn" id="pairReset">显示全部</button></div>`;
}

export function mountPairDiagram(root, relations, onPick) {
  const pair = $('#pair', root), svg = $('#lines', root);
  if (!pair) return () => {};
  let active = null;
  const segs = [];
  relations.filter(r => r.kind === 'zhi' && !r.minor).forEach(r => {
    const a = r.items.filter(i => i.owner === 'A'), b = r.items.filter(i => i.owner === 'B');
    for (const x of a) for (const y of b) segs.push({ r, a: x.key.replace(/-z$/, '-z'), b: y.key });
  });
  const keyFor = k => k.replace(/^([AB])-(\w)-z$/, '$1-$2-z');
  const draw = () => {
    const box = pair.getBoundingClientRect();
    if (!box.width) return;
    const gA = $('#gA', root).getBoundingClientRect().bottom - box.top, gB = $('#gB', root).getBoundingClientRect().top - box.top;
    const cx = k => { const el = pair.querySelector(`[data-k="${keyFor(k)}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return r.left - box.left + r.width / 2; };
    const ends = {};
    segs.forEach((s, i) => { s.xa = cx(s.a); s.xb = cx(s.b); (ends[s.a] = ends[s.a] || []).push({ i, o: s.xb }); (ends[s.b] = ends[s.b] || []).push({ i, o: s.xa }); });
    const off = {};
    Object.keys(ends).forEach(k => { const arr = ends[k].sort((p, q) => p.o - q.o); arr.forEach((o, n) => { off[o.i + '|' + k] = (n - (arr.length - 1) / 2) * 7; }); });
    svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    let label = '';
    const path = (s, i) => {
      const x1 = s.xa + off[i + '|' + s.a], x2 = s.xb + off[i + '|' + s.b], y1 = gA + 2, y2 = gB - 2, my = (y1 + y2) / 2;
      return { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}C${x1.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, mx: (x1 + x2) / 2, my };
    };
    const lines = segs.map((s, i) => {
      if (s.xa == null || s.xb == null) return '';
      const on = active && (active === s.r || (active.group && active.group.includes(s.r)));
      const p = path(s, i), st = active ? (on ? ' on' : ' dim') : '';
      const dash = s.r.triple ? ' dash' : ['六害', '相刑', '六破', '三刑'].includes(s.r.type) ? ' dot' : '';
      if (on && !label) label = `<text x="${p.mx.toFixed(1)}" y="${(p.my + 5).toFixed(1)}">${esc(s.r.type)}</text>`;
      return `<path class="ln ${s.r.tone}${dash}${st}" d="${p.d}"/>`;
    }).join('');
    const hits = segs.map((s, i) => (s.xa == null || s.xb == null) ? '' : `<path class="hit" data-i="${i}" d="${path(s, i).d}"/>`).join('');
    svg.innerHTML = lines + hits + label;
  };
  const ro = new ResizeObserver(draw);
  ro.observe(pair);
  const mark = keys => $$('.ch', pair).forEach(el => el.classList.toggle('on', keys.includes(el.dataset.k)));
  const setRel = r => { active = r.kind === 'zhi' && !r.minor ? r : null; mark(r.keys); draw(); onPick({ rel: r }); };
  pair.addEventListener('click', e => {
    const h = e.target.closest('.hit');
    if (h) { setRel(segs[+h.dataset.i].r); return; }
    const c = e.target.closest('.ch');
    if (c) { active = null; mark([c.dataset.k]); draw(); onPick({ key: c.dataset.k }); }
  });
  const reset = $('#pairReset', root);
  if (reset) reset.addEventListener('click', () => { active = null; mark([]); draw(); onPick({ reset: true }); });
  return { setRel, redraw: draw, disconnect: () => ro.disconnect() };
}

export async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) { const t = btn.textContent; btn.textContent = '已复制'; setTimeout(() => { btn.textContent = t; }, 1800); }
    return true;
  } catch {
    return false;
  }
}

// merge relations that have the same name (same pair of characters at different pillars)
export function groupRelations(list) {
  const map = new Map();
  for (const r of list) {
    const k = r.type + '|' + r.name;
    if (!map.has(k)) map.set(k, { ...r, keys: [...r.keys], items: [...r.items], group: [r], where: [] });
    const g = map.get(k);
    if (g.group[0] !== r) { g.group.push(r); g.keys.push(...r.keys); g.items.push(...r.items); }
    g.where.push(r.items.map(i => i.label || '').join(' · '));
  }
  return [...map.values()];
}
