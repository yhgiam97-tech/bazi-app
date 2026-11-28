// Shared UI pieces: escaping, pillar grid, explanation text, bars, 大运 band, pair diagram.
import { WX, WX_KEY, wxOf, tenGod, tenGodZhi, HIDDEN, nayin, changSheng, xunKong, GOD_MEANING, GOD_MEANING_EN, ganYang, zhiYang, isGan } from '../core/tables.js';
import { L } from '../core/i18n.js';
import { te, tn, wxName, charEn } from '../core/terms.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const wxClass = c => WX_KEY[wxOf(c)];
export const RULES_URL = 'https://github.com/yhgiam97-tech/bazi-app/blob/main/RULES.md';
export const ruleLink = id => id ? `<a class="why" href="${RULES_URL}#${esc(id.toLowerCase())}" target="_blank" rel="noopener" ${L('', 'title="Sources (in Chinese)"')}>${L('依据', 'Source')}</a>` : '';
export const COLS = ['h', 'd', 'm', 'y'];
// getters, so the words follow the language at the moment a screen is built
export const COLNAME = { get y() { return L('年柱', 'Year'); }, get m() { return L('月柱', 'Month'); }, get d() { return L('日柱', 'Day'); }, get h() { return L('时柱', 'Hour'); } };
const PART = part => (part === 'g' ? L('天干', ' stem ') : L('地支', ' branch '));
export const toneChip = (tone, text) => `<span class="chip ${esc(tone)}">${esc(text)}</span>`;
// a rating is a small dot plus the word, not a boxed pill: lighter on screens full of ratings
export const rateChip = (label, prefix = '') => {
  const tone = { 利: 'good', 旺: 'good', 平: 'mid', 忌: 'bad', 扰: 'bad' }[label] || 'mid';
  return `<span class="rate ${tone}"><i aria-hidden="true"></i>${esc(prefix)}${esc(te(label))}</span>`;
};

// one person's 四柱 grid; each character is a button with data-k="A-col-g|z"
export function pillarGrid(A, owner = 'A', opts = {}) {
  const c = A.chart, dm = c.dm, s = opts.settings;
  const head = COLS.map(k => `<th scope="col">${COLNAME[k]}</th>`).join('');
  const row = (label, f, cls = '') => `<tr class="${cls}"><th scope="row">${label}</th>${COLS.map(k => `<td>${c.pillars[k] ? f(c.pillars[k], k) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`;
  const ch = (char, k, part) => `<button type="button" class="ch ${wxClass(char)}" data-k="${owner}-${k}-${part}" aria-label="${esc(COLNAME[k] + PART(part) + char)}">${esc(char)}</button>`;
  const ss = A.shensha || {};
  return `<div class="scroll"><table class="pillars">
    <thead><tr><th></th>${head}</tr></thead><tbody>
    ${row(L('十神', 'Ten god'), (p, k) => k === 'd' ? `<b>${te('日主')}</b>` : esc(te(tenGod(dm, p.gan))), 'small')}
    ${row(L('天干', 'Stem'), (p, k) => ch(p.gan, k, 'g'), 'big')}
    ${row(L('地支', 'Branch'), (p, k) => ch(p.zhi, k, 'z'), 'big')}
    ${row(L('藏干', 'Hidden'), p => HIDDEN[p.zhi].map(g => `<span class="hid ${wxClass(g)}">${g}<small>${esc(te(tenGod(dm, g)))}</small></span>`).join(''), 'small')}
    ${row(L('纳音', 'Nayin'), p => esc(te(nayin(p.gz))), 'small')}
    ${row(L('星运', 'Life stage'), p => esc(te(changSheng(dm, p.zhi, s?.changShengSchool))), 'small')}
    ${row(L('神煞', 'Stars'), (p, k) => (ss[k] || []).map(x => `<span class="ss ${x.tone}" title="${esc(x.basis + L('：', ': ') + x.note)}">${esc(te(x.name))}</span>`).join(''), 'small ssrow')}
    </tbody></table></div>`;
}

// 四柱, large: four columns (时 日 月 年), each character a button with data-k="A-col-g|z".
// The 日主 is selected at first; its label is in seal red. Hidden stems sit under each branch.
export function bigPillars(A, owner = 'A') {
  const c = A.chart, dm = c.dm;
  const ch = (char, k, part, on) => `<button type="button" class="ch ${wxClass(char)}${on ? ' on' : ''}" data-k="${owner}-${k}-${part}" aria-label="${esc(COLNAME[k] + PART(part) + char)}">${esc(char)}</button>`;
  return `<div class="bp">${COLS.map(k => {
    const p = c.pillars[k];
    if (!p) return `<div class="bp-col unk"><span class="bp-l">${COLNAME[k]}</span><span class="bp-u">${L('时辰未知', 'Hour unknown')}</span></div>`;
    return `<div class="bp-col${k === 'd' ? ' dm' : ''}">
      <span class="bp-l">${COLNAME[k]}</span>
      <span class="bp-g">${k === 'd' ? te('日主') : esc(te(tenGod(dm, p.gan)))}</span>
      ${ch(p.gan, k, 'g', k === 'd')}${ch(p.zhi, k, 'z')}
      <span class="bp-g">${esc(te(tenGodZhi(dm, p.zhi)))}</span>
      <span class="bp-h"><span class="bp-hl">${L('藏', 'hidden')}</span>${HIDDEN[p.zhi].map(g => `<b class="${wxClass(g)}" title="${esc(te(tenGod(dm, g)))}">${g}</b>`).join('')}</span></div>`;
  }).join('')}</div>`;
}

// the fold-out table: 藏干十神, 纳音, 星运, 神煞 per pillar
export function pillarDetails(A, opts = {}) {
  const c = A.chart, dm = c.dm, s = opts.settings, ss = A.shensha || {};
  const row = (label, f) => `<tr><th scope="row">${label}</th>${COLS.map(k => `<td>${c.pillars[k] ? f(c.pillars[k], k) : '—'}</td>`).join('')}</tr>`;
  return `<div class="scroll"><table class="tbl pdet"><thead><tr><th></th>${COLS.map(k => `<th scope="col">${COLNAME[k]}</th>`).join('')}</tr></thead><tbody>
    ${row(L('藏干', 'Hidden stems'), p => HIDDEN[p.zhi].map(g => `<span class="${wxClass(g)}">${g}</span>${L('', ' ')}${esc(te(tenGod(dm, g)))}`).join('<br>'))}
    ${row(L('纳音', 'Nayin'), p => esc(tn(nayin(p.gz))))}
    ${row(L('星运', 'Life stage'), p => esc(tn(changSheng(dm, p.zhi, s?.changShengSchool))))}
    ${row(L('神煞', 'Stars'), (p, k) => (ss[k] || []).map(x => `<span class="ss ${x.tone}" title="${esc(x.basis + L('：', ': ') + x.note)}">${esc(tn(x.name))}</span>`).join(' ') || '—')}
    </tbody></table></div>`;
}

// explanation for one character of a chart
export function charInfo(A, k) {
  const [, col, part] = k.split('-');
  const c = A.chart, p = c.pillars[col];
  if (!p) return `<b>${COLNAME[col]}</b><p>${L('时辰未知，这一柱空缺。拿到时辰后再补上。', 'Birth hour unknown, so this pillar is empty. Add the hour when you have it.')}</p>`;
  const ch = part === 'g' ? p.gan : p.zhi, dm = c.dm;
  const yang = isGan(ch) ? ganYang(ch) : zhiYang(ch);
  const yy = L(yang ? '阳' : '阴', yang ? 'Yang ' : 'Yin ');
  const god = part === 'g' ? (col === 'd' ? '日主' : tenGod(dm, ch)) : tenGodZhi(dm, ch);
  let html = L(`<b>${COLNAME[col]}${PART(part)} ${esc(ch)}</b> · ${yy}${WX[wxOf(ch)]} · ${toneChip('mid', god)}`,
    `<b>${COLNAME[col]}${PART(part)}${esc(ch)}</b>${charEn(ch) && !isGan(ch) ? ` (${charEn(ch)})` : ''}, ${yy}${wxName(wxOf(ch))} ${toneChip('mid', tn(god))}`);
  if (god !== '日主' && GOD_MEANING[god]) html += `<p>${esc(tn(god))}${L('：', ': ')}${esc(L(GOD_MEANING[god], GOD_MEANING_EN[god]))}</p>`;
  if (god === '日主') html += L(`<p>日主代表命主本人。强弱：${esc(A.strength.label)}；用神：${A.yong.yong.map(y => esc(y.name)).join('、')}。</p>`,
    `<p>The Day Master stands for the person. Strength: ${esc(tn(A.strength.label))}; useful elements: ${A.yong.yong.map(y => esc(y.name)).join(', ')}.</p>`);
  if (part === 'z') {
    html += L(`<p>藏干：${HIDDEN[ch].map(g => `${g}（${tenGod(dm, g)}）`).join('、')}　星运：${esc(changSheng(dm, ch))}</p>`,
      `<p>Hidden stems: ${HIDDEN[ch].map(g => `${g} (${te(tenGod(dm, g))})`).join(', ')}. Life stage: ${esc(tn(changSheng(dm, ch)))}</p>`);
    if (col === 'd') html += L(`<p>日支是<b>夫妻宫</b>。</p>`, `<p>The day branch is the <b>spouse palace</b> 夫妻宫.</p>`);
  }
  const ss = (A.shensha?.[col] || []);
  if (ss.length) html += L(`<p>本柱神煞：${ss.map(x => `${esc(x.name)}（${esc(x.basis)}；${esc(x.note)}）`).join('；')}</p>`,
    `<p>Symbolic stars in this pillar: ${ss.map(x => `${esc(tn(x.name))} (${esc(x.basis)}; ${esc(x.note)})`).join('; ')}</p>`);
  return html;
}

// horizontal bars for 五行
export function elementBars(totals, label = '') {
  const max = Math.max(...totals, 1);
  return `<div class="bars" role="list" aria-label="${esc(label)}">${totals.map((v, i) => `<div class="bar-row" role="listitem"><span class="bl ${WX_KEY[i]}">${L(WX[i], `${WX[i]} ${wxName(i)}`)}</span><span class="bt"><span class="bf ${WX_KEY[i]}" style="width:${(v / max) * 100}%"></span></span><span class="bv">${v}</span></div>`).join('')}</div>`;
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
    const cut = pc(r) - pc(l) < 12;  // under ~12% of the track there's no room for two characters on a phone
    return `<div class="seg${now ? ' now' : ''}" style="left:${pc(l)}%;width:${pc(r) - pc(l)}%" title="${esc(d.gz)} ${d.startYear}–${d.endYear}">${cut ? '' : esc(d.gz)}${full ? ` ${d.startYear}–${String(d.endYear).slice(2)}` : ''}</div>`;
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
  const tg = (P, k, part) => { const p = P.chart.pillars[k]; if (!p) return '—'; return te(part === 'g' ? (k === 'd' ? '日主' : tenGod(P.chart.dm, p.gan)) : tenGodZhi(P.chart.dm, p.zhi)); };
  const grid = (P, owner, top) => COLS.map(k => {
    const lab = `<span class="plab">${COLNAME[k]}</span>`, ts = `<span class="tg">${esc(tg(P, k, 'g'))}</span>`, tb = `<span class="tg">${esc(tg(P, k, 'z'))}</span>`;
    return top ? `<div class="col">${lab}${ts}${cell(P, owner, k, 'g')}${cell(P, owner, k, 'z')}${tb}</div>` : `<div class="col">${tb}${cell(P, owner, k, 'z')}${cell(P, owner, k, 'g')}${ts}${lab}</div>`;
  }).join('');
  return `<div class="pair" id="pair">
    <div class="who">${esc(A.label)} · ${L(`${esc(A.chart.dm)}${WX[wxOf(A.chart.dm)]}日主 · ${esc(A.strength.label)}`, `Day Master ${esc(A.chart.dm)} ${wxName(wxOf(A.chart.dm))} · ${esc(te(A.strength.label))}`)}</div>
    <div class="pgrid" id="gA">${grid(A, 'A', true)}</div>
    <div class="gap"></div>
    <div class="pgrid" id="gB">${grid(B, 'B', false)}</div>
    <div class="who">${esc(B.label)} · ${L(`${esc(B.chart.dm)}${WX[wxOf(B.chart.dm)]}日主 · ${esc(B.strength.label)}`, `Day Master ${esc(B.chart.dm)} ${wxName(wxOf(B.chart.dm))} · ${esc(te(B.strength.label))}`)}${B.chart.hourKnown ? '' : L(' · 时辰未知', ' · hour unknown')}</div>
    <svg id="lines" aria-hidden="true"></svg></div>
    <div class="legend"><span><i class="lg good"></i>${L('合', 'Harmony 合')}</span><span><i class="lg good dash"></i>${L('三合 / 三会', 'Three Harmony / Directional')}</span><span><i class="lg bad"></i>${L('冲', 'Clash 冲')}</span><span><i class="lg bad dot"></i>${L('害 / 刑 / 破', 'Harm / Punishment / Destruction')}</span><button type="button" class="linkbtn" id="pairReset">${L('显示全部', 'Show all')}</button></div>`;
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
    if (btn) { const t = btn.textContent; btn.textContent = L('已复制', 'Copied'); setTimeout(() => { btn.textContent = t; }, 1800); }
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
