// 流年 tab: a list of years (one row each, four ratings as cells). Tapping a year opens its detail:
// the 地支盘 with this year's relations, the reasons for each rating, and its 12 流月.
// On phones the detail opens under the row; on wide screens it sits beside the list.
import { yearTable, monthTable } from '../core/personal.js';
import { chartItems, periodItems, findRelations, sortRelations } from '../core/relations.js';
import { dayunAt } from '../core/calendar.js';
import { tenGod, tenGodZhi } from '../core/tables.js';
import { esc, $, $$, wxClass, ruleLink, rateChip, toneChip } from './components.js';
import { createWheel, toWheelRel, natalPoints } from './wheel.js';
import { L } from '../core/i18n.js';
import { te } from '../core/terms.js';

const dim = (key, d, zh, en) => ({ key, d, get name() { return L(zh, en); } });
export const DIMS = [dim('fortune', 'f', '运势', 'Fortune'), dim('career', 'c', '事业', 'Career'), dim('wealth', 'w', '财富', 'Wealth'), dim('romance', 'r', '感情', 'Love')];
// a cell is too small for a word: the rating as one character (Chinese) or a sign (English)
const cellMark = l => L(l === '平' ? '' : l, { 利: '+', 旺: '+', 忌: '−', 扰: '−' }[l] || '');
const toneOf = l => ({ 利: 'good', 旺: 'good', 忌: 'bad', 扰: 'bad' }[l] || 'mid');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mdy = m => L(`${m.startMonth}/${m.startDay}`, `${m.startDay} ${MON[m.startMonth - 1]}`);
const MAX = 3;
const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
const reasonLi = x => `<li class="${x.delta > 0 ? 'pos' : x.delta < 0 ? 'neg' : ''}">${esc(x.text)}${x.delta ? `<b>${signed(Math.round(x.delta * 100) / 100)}</b>` : ''}</li>`;

export function periodRelations(A, gz, label, s) {
  return sortRelations(findRelations([...chartItems(A.chart, 'A'), ...periodItems(gz, label)], 'period', s));
}

export function mountExplorer(host, A, opts) {
  const s = opts.settings, thisYear = opts.thisYear, n = opts.n;
  let from = opts.from, years = [], sel = null, open = false, monthsCache = {};
  host.innerHTML = `
    <div class="xp">
      <div class="xp-list">
        <div class="xp-bar">
          <button type="button" class="btn ghost sm" id="xpPrev" aria-label="${L('往前十年', 'Ten years earlier')}">‹</button>
          <span class="xp-range" id="xpRange"></span>
          <button type="button" class="btn ghost sm" id="xpNext" aria-label="${L('往后十年', 'Ten years later')}">›</button>
          <button type="button" class="btn ghost sm" id="xpNow">${L('今年', 'This year')}</button>
        </div>
        <div class="yhead" aria-hidden="true"><span>${L('年份', 'Year')}</span><span>${L('流年', 'Pillar')}</span>${DIMS.map(d => `<span>${d.name}</span>`).join('')}</div>
        <ol class="ylist" id="xpList"></ol>
        <p class="note">${L('绿色是利或旺，红色是忌或扰。点一年看理由和它的 12 个流月。', 'Green is good, red is poor. Tap a year for the reasons and its 12 months.')} ${ruleLink('H-rating')}</p>
        <details class="xp-table"><summary>${L('表格视图（全部年份的分数）', 'Table view (scores for every year)')}</summary><div class="scroll" id="xpTable"></div></details>
      </div>
      <div class="xp-side" id="xpSide"></div>
    </div>`;
  // the detail block is built once and moved: under the open row on phones, beside the list on wide screens
  const det = document.createElement('div');
  det.className = 'ydet';
  det.id = 'xpDet';
  det.innerHTML = `<div class="ydet-wheel"><div class="wheel-host" id="xpWheel"></div><ul class="xp-rels" id="xpRels" aria-live="polite"></ul></div>
    <div class="ydet-main"><div class="xp-detail" id="xpDetail" aria-live="polite"></div><div class="xp-months" id="xpMonths"></div></div>`;
  const wheel = createWheel($('#xpWheel', det), { title: L(`${A.label} 的地支盘`, `${A.label}'s branch wheel`) });
  wheel.setNatal(natalPoints(A.chart), A.internal.filter(r => r.kind === 'zhi' && !r.minor).map(toWheelRel));
  const list = $('#xpList', host), side = $('#xpSide', host);
  const wide = () => host.clientWidth >= 760;

  const place = () => {
    host.classList.toggle('wide', wide());
    const li = sel ? list.children[years.indexOf(sel)] : null;
    if (wide()) { side.appendChild(det); det.hidden = !sel; }
    else if (li && open) { li.appendChild(det); det.hidden = false; }
    else det.hidden = true;
  };

  const load = () => {
    years = yearTable(A, from, n, s);
    $('#xpRange', host).textContent = `${from}–${from + n - 1}`;
    list.innerHTML = years.map((y, i) => `<li class="yr${y.year === thisYear ? ' now' : ''}"><button type="button" class="ybtn" data-i="${i}" aria-expanded="false">
      <span class="yy">${y.year}${y.year === thisYear ? `<small>${L('今年', 'now')}</small>` : ''}</span>
      <span class="ygz"><b class="${wxClass(y.gz[0])}">${y.gz[0]}</b><b class="${wxClass(y.gz[1])}">${y.gz[1]}</b></span>
      ${DIMS.map(d => `<span class="yc ${toneOf(y[d.key].label)}" aria-label="${d.name} ${esc(te(y[d.key].label))}">${cellMark(y[d.key].label)}</span>`).join('')}
    </button></li>`).join('');
    $('#xpTable', host).innerHTML = `<table class="tbl"><thead><tr><th>${L('年份', 'Year')}</th><th>${L('流年', 'Pillar')}</th><th>${L('虚岁', 'Age')}</th><th>${L('大运', 'Luck')}</th>${DIMS.map(d => `<th class="num">${d.name}</th>`).join('')}</tr></thead><tbody>${years.map(y => `<tr><td>${y.year}</td><td>${y.gz}</td><td>${y.age}</td><td>${esc(y.dayun)}</td>${DIMS.map(d => `<td class="num">${te(y[d.key].label)} ${y[d.key].score}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const keep = sel ? years.findIndex(y => y.year === sel.year) : -1;
    sel = null;
    select(keep >= 0 ? keep : Math.max(0, years.findIndex(y => y.year === thisYear)), { expand: open });
  };

  const select = (i, { expand = true } = {}) => {
    i = Math.max(0, Math.min(years.length - 1, i));
    const y = years[i];
    if (sel === y && !wide() && expand && open) { open = false; } // tapping the open row closes it (phones)
    else { open = expand; sel = y; render(y); }
    $$('.ybtn', list).forEach((b, k) => { const on = years[k] === sel && (open || wide()); b.setAttribute('aria-expanded', String(on)); b.parentElement.classList.toggle('on', on); });
    place();
    opts.onSelect?.(y);
  };

  const render = y => {
    const dy = dayunAt(A.chart, y.year);
    const rels = periodRelations(A, y.gz, L('流年', 'year'), s);
    wheel.setPeriod({ zhi: y.gz[1], top: String(y.year), mid: y.gz, sub: dy ? L(`大运 ${dy.gz}`, `luck ${dy.gz}`) : '', relations: rels.filter(r => r.kind === 'zhi' && !r.minor).map(toWheelRel) });
    wheel.setDayun(dy?.gz[1] || null);
    $('#xpRels', det).innerHTML = rels.filter(r => !r.minor).map(r => `<li>${toneChip(r.tone, te(r.type))}${esc(r.name.replace(/流年/g, ''))}</li>`).join('') || `<li class="muted">${L('流年与原局没有明显的合冲刑害', 'No clear harmony, clash, punishment or harm with the chart this year')}</li>`;
    const notes = y.reasons.filter(x => x.dim === 'n');
    $('#xpDetail', det).innerHTML = `<div class="swap">
      <div class="d-head"><b class="d-gz"><span class="${wxClass(y.gz[0])}">${y.gz[0]}</span><span class="${wxClass(y.gz[1])}">${y.gz[1]}</span></b>
        <div><b>${L(`${y.year} 年`, String(y.year))}</b><span>${L(`虚岁 ${y.age}`, `age ${y.age}`)}</span>${dy ? `<span>${L(`大运 ${esc(dy.gz)}`, `luck ${esc(dy.gz)}`)}</span>` : ''}<span>${esc(te(tenGod(A.chart.dm, y.gz[0])))} / ${esc(te(tenGodZhi(A.chart.dm, y.gz[1])))}</span></div></div>
      <div class="d-dims">${DIMS.map(d => { const v = y[d.key], rs = y.reasons.filter(x => x.dim === d.d && (x.delta || d.d === 'c')); return `<section class="d-dim">
        <h4>${d.name}${rateChip(v.label)}<span class="d-sc">${signed(v.score)}</span></h4>
        <span class="meter2" aria-hidden="true"><i class="${toneOf(v.label)}${v.score < 0 ? ' neg' : ''}" style="--w:${(Math.min(Math.abs(v.score), MAX) / MAX / 2).toFixed(3)}"></i></span>
        <ul class="reasons">${rs.map(reasonLi).join('') || `<li class="muted">${L('没有特别的作用', 'Nothing in particular')}</li>`}</ul></section>`; }).join('')}</div>
      ${notes.length ? `<ul class="reasons notes">${notes.map(reasonLi).join('')}</ul>` : ''}</div>`;
    renderMonths(y);
  };

  const renderMonths = y => {
    const ms = monthsCache[y.year] || (monthsCache[y.year] = monthTable(A, y.year, s));
    const box = $('#xpMonths', det);
    const cell = (m, d, j) => { const v = m[d.key]; return `<button type="button" class="mc ${toneOf(v.label)}" data-m="${j}" aria-label="${L(`${m.gz}月 ${d.name}${v.label} ${v.score}`, `${m.gz} month, ${d.name} ${te(v.label)} ${v.score}`)}">${cellMark(v.label)}</button>`; };
    box.innerHTML = `<h4>${L(`${y.year} 年的 12 个流月`, `The 12 months of ${y.year}`)}<small>${L('按节气换月，点一格看理由', 'Months change at the solar terms; tap a cell for the reasons')}</small></h4>
      <div class="mgrid" style="--n:${ms.length}">
        <span></span>${ms.map((m, j) => `<button type="button" class="mh" data-m="${j}"><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b><small>${mdy(m)}</small></button>`).join('')}
        ${DIMS.map(d => `<span class="ml">${d.name}</span>${ms.map((m, j) => cell(m, d, j)).join('')}`).join('')}
      </div><div class="mdetail" id="xpMd" aria-live="polite"></div>`;
    box.querySelector('.mgrid').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) showMonth(ms, +b.dataset.m); });
  };
  const showMonth = (ms, j) => {
    const box = $('#xpMonths', det), m = ms[j];
    $$('.mgrid [data-m]', box).forEach(b => b.classList.toggle('on', +b.dataset.m === j));
    const rels = periodRelations(A, m.gz, L('流月', 'month'), s).filter(r => !r.minor && r.kind === 'zhi');
    wheel.setPeriod({ zhi: m.gz[1], top: L(`${mdy(m)} 起`, `from ${mdy(m)}`), mid: m.gz, sub: L(`${sel.year} 流月`, `${sel.year} month`), relations: rels.map(toWheelRel) });
    $('#xpRels', det).innerHTML = rels.map(r => `<li>${toneChip(r.tone, te(r.type))}${esc(r.name.replace(/流月/g, ''))}</li>`).join('') || `<li class="muted">${L('流月与原局没有明显的合冲刑害', 'No clear harmony, clash, punishment or harm with the chart this month')}</li>`;
    $('#xpMd', box).innerHTML = `<div class="swap"><h5><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b>${L(`月　${m.startYear}.${m.startMonth}.${m.startDay} 起`, ` month, from ${mdy(m)} ${m.startYear}`)}<button type="button" class="linkbtn" id="xpBackYear">${L(`回到 ${sel.year} 流年`, `Back to ${sel.year}`)}</button></h5>
      <ul class="reasons">${DIMS.flatMap(d => m.reasons.filter(x => x.dim === d.d && x.delta).map(x => ({ ...x, text: `${d.name}${L('：', ': ')}${x.text}` }))).map(reasonLi).join('') || `<li class="muted">${L('这个月没有特别的作用', 'Nothing in particular this month')}</li>`}</ul></div>`;
    $('#xpBackYear', box).addEventListener('click', () => render(sel));
  };

  list.addEventListener('click', e => { const b = e.target.closest('.ybtn'); if (b) select(+b.dataset.i); });
  const page = d => { from += d; opts.onRange?.(from); load(); };
  $('#xpPrev', host).addEventListener('click', () => page(-n));
  $('#xpNext', host).addEventListener('click', () => page(n));
  // open a year (never toggles it closed)
  const gotoYear = (year, range) => {
    if (year < from || year >= from + n) { from = year; opts.onRange?.(range === undefined ? from : range); load(); }
    const i = years.findIndex(y => y.year === year);
    if (sel === years[i] && open) { place(); return; }
    select(i, { expand: true });
  };
  $('#xpNow', host).addEventListener('click', () => gotoYear(thisYear, null));
  if ('ResizeObserver' in window) new ResizeObserver(() => place()).observe(host);

  load();
  return { years: () => years, goto: year => gotoYear(year) };
}
