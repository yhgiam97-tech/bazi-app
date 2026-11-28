// 流年 explorer: 地支盘 + a four-row strip (运势 事业 财富 感情) you can tap or drag across,
// a detail panel for the chosen year, and its 12 流月. Paging redraws only this block.
import { yearTable, monthTable } from '../core/personal.js';
import { chartItems, periodItems, findRelations, sortRelations } from '../core/relations.js';
import { dayunAt } from '../core/calendar.js';
import { tenGod, tenGodZhi } from '../core/tables.js';
import { esc, $, $$, wxClass, ruleLink, rateChip, toneChip } from './components.js';
import { createWheel, toWheelRel, natalPoints } from './wheel.js';

export const DIMS = [
  { key: 'fortune', d: 'f', name: '运势' },
  { key: 'career', d: 'c', name: '事业' },
  { key: 'wealth', d: 'w', name: '财富' },
  { key: 'romance', d: 'r', name: '感情' },
];
const MAX = 3; // bar scale: |score| ≥ 3 fills the half-band
const tone = (k, v) => (v >= 1 ? 'good' : v <= -1 ? 'bad' : 'mid');
const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
const reasonLi = x => `<li class="${x.delta > 0 ? 'pos' : x.delta < 0 ? 'neg' : ''}">${esc(x.text)}${x.delta ? `<b>${signed(Math.round(x.delta * 100) / 100)}</b>` : ''}${ruleLink(x.rule)}</li>`;

export function periodRelations(A, gz, label, s) {
  const rs = sortRelations(findRelations([...chartItems(A.chart, 'A'), ...periodItems(gz, label)], 'period', s));
  return rs;
}

export function mountExplorer(host, A, opts) {
  const s = opts.settings, thisYear = opts.thisYear, n = opts.n;
  let from = opts.from, years = [], sel = null, monthsCache = {}, selMonth = null;
  host.innerHTML = `
    <div class="xp">
      <div class="xp-wheel">
        <div class="wheel-host" id="xpWheel"></div>
        <div class="xp-info"><ul class="xp-rels" id="xpRels" aria-live="polite"></ul>
        <p class="note">上南下北，左东右西。弦是六合，直径是六冲，三角形是三合；点线是刑、害、破。</p></div>
      </div>
      <div class="xp-main">
        <div class="xp-bar">
          <button type="button" class="btn ghost sm" id="xpPrev" aria-label="往前十年">‹</button>
          <span class="xp-range" id="xpRange"></span>
          <button type="button" class="btn ghost sm" id="xpNext" aria-label="往后十年">›</button>
          <button type="button" class="btn ghost sm" id="xpNow">今年</button>
        </div>
        <div class="strip" id="xpStrip">
          <div class="strip-labels" aria-hidden="true">${DIMS.map(d => `<span>${d.name}</span>`).join('')}<span></span></div>
          <div class="strip-cols" id="xpCols" role="group" aria-label="选择年份"></div>
        </div>
        <p class="note key"><span><i class="kb good"></i>利 / 旺</span><span><i class="kb mid"></i>平</span><span><i class="kb bad"></i>忌 / 扰</span><span>柱子越高越有利，向下是不利。点一年，或在图上左右拖动。</span></p>
        <div class="xp-detail" id="xpDetail" aria-live="polite"></div>
        <div class="xp-months" id="xpMonths"></div>
      </div>
    </div>
    <details class="xp-table"><summary>表格视图（全部年份的分数）</summary><div class="scroll" id="xpTable"></div></details>`;
  const wheel = createWheel($('#xpWheel', host), { title: `${A.label} 的地支盘` });
  const natalRels = A.internal.filter(r => r.kind === 'zhi' && !r.minor).map(toWheelRel);
  wheel.setNatal(natalPoints(A.chart), natalRels);
  const cols = $('#xpCols', host);

  const strip = $('#xpStrip', host);
  let introT = 0;
  const load = () => {
    years = yearTable(A, from, n, s);
    strip.classList.add('intro'); clearTimeout(introT); introT = setTimeout(() => strip.classList.remove('intro'), 1400);
    $('#xpRange', host).textContent = `${from}–${from + n - 1}`;
    cols.innerHTML = years.map((y, i) => `<button type="button" class="yc${y.year === thisYear ? ' now' : ''}" data-i="${i}" aria-pressed="false" aria-label="${y.year} ${y.gz}" style="--i:${i}">
      ${DIMS.map(d => { const v = y[d.key].score, h = Math.min(Math.abs(v), MAX) / MAX; return `<span class="b"><i class="${tone(d.key, v)}${v < 0 ? ' neg' : ''}" style="--h:${h.toFixed(3)}"></i></span>`; }).join('')}
      <span class="yl"><span class="yy">${String(y.year).slice(2)}</span><span class="ygz"><b class="${wxClass(y.gz[0])}">${y.gz[0]}</b><b class="${wxClass(y.gz[1])}">${y.gz[1]}</b></span></span></button>`).join('');
    $('#xpTable', host).innerHTML = `<table class="tbl"><thead><tr><th>年份</th><th>流年</th><th>虚岁</th><th>大运</th>${DIMS.map(d => `<th class="num">${d.name}</th>`).join('')}</tr></thead><tbody>${years.map(y => `<tr><td>${y.year}</td><td>${y.gz}</td><td>${y.age}</td><td>${esc(y.dayun)}</td>${DIMS.map(d => `<td class="num">${y[d.key].label} ${y[d.key].score}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const keep = sel ? years.findIndex(y => y.year === sel.year) : -1;
    select(keep >= 0 ? keep : Math.max(0, years.findIndex(y => y.year === thisYear)), { quiet: true });
  };

  const select = (i, { quiet = false, focus = false } = {}) => {
    i = Math.max(0, Math.min(years.length - 1, i));
    const y = years[i];
    if (sel === y && !quiet) return;
    sel = y; selMonth = null;
    $$('.yc', cols).forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    if (focus) cols.children[i].focus();
    const dy = dayunAt(A.chart, y.year);
    const rels = periodRelations(A, y.gz, '流年', s);
    const zr = rels.filter(r => r.kind === 'zhi' && !r.minor);
    wheel.setPeriod({ zhi: y.gz[1], top: String(y.year), mid: y.gz, sub: dy ? `大运 ${dy.gz}` : '', relations: zr.map(toWheelRel) });
    wheel.setDayun(dy?.gz[1] || null);
    $('#xpRels', host).innerHTML = rels.filter(r => !r.minor).map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name.replace(/流年/g, ''))}</li>`).join('') || '<li class="muted">流年与原局没有明显的合冲刑害</li>';
    renderDetail(y, dy);
    renderMonths(y);
    opts.onSelect?.(y);
  };

  const renderDetail = (y, dy) => {
    const box = $('#xpDetail', host);
    const notes = y.reasons.filter(x => x.dim === 'n');
    box.innerHTML = `<div class="swap">
      <div class="d-head"><b class="d-gz"><span class="${wxClass(y.gz[0])}">${y.gz[0]}</span><span class="${wxClass(y.gz[1])}">${y.gz[1]}</span></b>
        <div><b>${y.year} 年</b><span>虚岁 ${y.age}</span>${dy ? `<span>大运 ${esc(dy.gz)}</span>` : ''}<span>${esc(tenGod(A.chart.dm, y.gz[0]))} / ${esc(tenGodZhi(A.chart.dm, y.gz[1]))}</span></div></div>
      <div class="d-dims">${DIMS.map(d => { const v = y[d.key], rs = y.reasons.filter(x => x.dim === d.d && (x.delta || d.d === 'c')); return `<section class="d-dim">
        <h4>${d.name}${rateChip(v.label)}<span class="d-sc">${signed(v.score)}</span></h4>
        <span class="meter2" aria-hidden="true"><i class="${tone(d.key, v.score)}${v.score < 0 ? ' neg' : ''}" style="--w:${(Math.min(Math.abs(v.score), MAX) / MAX / 2).toFixed(3)}"></i></span>
        <ul class="reasons">${rs.map(reasonLi).join('') || '<li class="muted">没有特别的作用</li>'}</ul></section>`; }).join('')}</div>
      ${notes.length ? `<ul class="reasons notes">${notes.map(reasonLi).join('')}</ul>` : ''}</div>`;
  };

  const renderMonths = y => {
    const ms = monthsCache[y.year] || (monthsCache[y.year] = monthTable(A, y.year, s));
    const box = $('#xpMonths', host);
    const cell = (m, d, j) => { const v = m[d.key]; return `<button type="button" class="mc ${tone(d.key, v.score)}" data-m="${j}" aria-label="${m.gz}月 ${d.name}${v.label} ${v.score}">${v.label === '平' ? '' : v.label}</button>`; };
    box.innerHTML = `<h4>${y.year} 年的 12 个流月<small>按节气换月，点一格看理由</small></h4>
      <div class="mgrid" style="--n:${ms.length}">
        <span></span>${ms.map((m, j) => `<button type="button" class="mh" data-m="${j}"><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b><small>${m.startMonth}/${m.startDay}</small></button>`).join('')}
        ${DIMS.map(d => `<span class="ml">${d.name}</span>${ms.map((m, j) => cell(m, d, j)).join('')}`).join('')}
      </div><div class="mdetail" id="xpMd" aria-live="polite"></div>`;
    box.querySelector('.mgrid').addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      showMonth(ms, +b.dataset.m);
    });
  };
  const showMonth = (ms, j) => {
    const box = $('#xpMonths', host), m = ms[j];
    selMonth = j;
    $$('.mgrid [data-m]', box).forEach(b => b.classList.toggle('on', +b.dataset.m === j));
    const rels = periodRelations(A, m.gz, '流月', s).filter(r => !r.minor && r.kind === 'zhi');
    wheel.setPeriod({ zhi: m.gz[1], top: `${m.startMonth}/${m.startDay} 起`, mid: m.gz, sub: `${sel.year} 流月`, relations: rels.map(toWheelRel) });
    $('#xpRels', host).innerHTML = rels.map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name.replace(/流月/g, ''))}</li>`).join('') || '<li class="muted">流月与原局没有明显的合冲刑害</li>';
    $('#xpMd', box).innerHTML = `<div class="swap"><h5><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b>月　${m.startYear}.${m.startMonth}.${m.startDay} 起<button type="button" class="linkbtn" id="xpBackYear">回到 ${sel.year} 流年</button></h5>
      <ul class="reasons">${DIMS.flatMap(d => m.reasons.filter(x => x.dim === d.d && x.delta).map(x => ({ ...x, text: `${d.name}：${x.text}` }))).map(reasonLi).join('') || '<li class="muted">这个月没有特别的作用</li>'}</ul></div>`;
    $('#xpBackYear', box).addEventListener('click', () => { const i = years.indexOf(sel); sel = null; select(i); });
  };

  // ---- interaction: tap, drag to scrub, arrow keys ----
  let dragging = false;
  const colAt = x => {
    const kids = [...cols.children];
    let best = 0, bd = Infinity;
    kids.forEach((k, i) => { const r = k.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  cols.addEventListener('pointerdown', e => { if (e.button !== 0) return; dragging = true; select(colAt(e.clientX)); });
  cols.addEventListener('pointermove', e => { if (dragging) select(colAt(e.clientX)); });
  const stop = () => { dragging = false; };
  cols.addEventListener('pointerup', stop); cols.addEventListener('pointercancel', stop); cols.addEventListener('pointerleave', stop);
  cols.addEventListener('click', e => { const b = e.target.closest('.yc'); if (b && e.detail === 0) select(+b.dataset.i); }); // keyboard "click"
  cols.addEventListener('keydown', e => {
    const i = years.indexOf(sel);
    const k = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: years.length - 1 }[e.key];
    if (k === undefined) return;
    e.preventDefault(); select(k, { focus: true });
  });
  const page = d => { from += d; opts.onRange?.(from); load(); };
  $('#xpPrev', host).addEventListener('click', () => page(-n));
  $('#xpNext', host).addEventListener('click', () => page(n));
  $('#xpNow', host).addEventListener('click', () => { if (thisYear < from || thisYear >= from + n) { from = thisYear; opts.onRange?.(null); load(); } select(years.findIndex(y => y.year === thisYear)); });

  load();
  return {
    years: () => years,
    goto(year) {
      if (year < from || year >= from + n) { from = year; opts.onRange?.(from); load(); }
      select(years.findIndex(y => y.year === year));
    },
  };
}
