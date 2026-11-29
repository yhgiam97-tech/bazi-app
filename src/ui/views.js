// All screens. Each render(root, ctx) fills root and wires its own events.
import { buildChart, lunarToSolar, dayunAt } from '../core/calendar.js';
import { analyzePerson, yearTable, monthTable, ratePeriod } from '../core/personal.js';
import { pairAnalysis } from '../core/match.js';
import { jointYears, jointMonths, timingScore, stagePlan, yiJi, STAGES } from '../core/timing.js';
import { personalPrompt, pairPrompt } from '../core/prompt.js';
import { findRelations, sortRelations } from '../core/relations.js';
import { GAN, ZHI, WX, WX_KEY, tenGod, tenGodZhi, GOD_MEANING, GOD_MEANING_EN, HIDDEN, wxOf, GAN_HE, GAN_CHONG, pairHas, ganWx, sheng, ke, nayin } from '../core/tables.js';
import { DEFAULT_SETTINGS } from '../core/config.js';
import { summarize, dimName } from '../core/summary.js';
import { L, isEn, getLang } from '../core/i18n.js';
import { te, tn, wxName, zodiacName, charName } from '../core/terms.js';
import { findCity, cityInfo } from './cities.js';
import { explainRelation } from '../core/explain.js';
import { mountExplorer } from './explorer.js';
import { createWheel, toWheelRel } from './wheel.js';
import { openSheet, shareProfiles, importSheet, scanSheet, ICON } from './sheet.js';
import { store, newId, sanitize, SAMPLES } from './store.js';
import { cityFieldHtml, wireCityField } from './cityfield.js';
import { esc, $, $$, wxClass, ruleLink, RULES_URL, toneChip, rateChip, bigPillars, pillarDetails, charInfo, elementBars, dayunBand, pairDiagramHtml, mountPairDiagram, copyText, COLNAME, groupRelations } from './components.js';

const THIS_YEAR = new Date().getFullYear();
const S = () => store.settings;
const analyze = p => { const A = analyzePerson(buildChart(p, S()), S()); A.label = p.name; A.profile = p; return A; };
const pillarsMini = A => ['y', 'm', 'd', 'h'].map(k => A.chart.pillars[k] ? `<span class="${wxClass(A.chart.pillars[k].gan)}">${A.chart.pillars[k].gan}</span><span class="${wxClass(A.chart.pillars[k].zhi)}">${A.chart.pillars[k].zhi}</span>` : '<span class="muted">??</span>').join('<i></i>');
// a city's English name in English mode (profiles keep the Chinese name, so either language can show it)
const placeName = name => { if (!isEn() || !name) return name; const c = findCity(name); return c ? cityInfo(c).en : name; };
const fmtPlace = p => p.place?.name ? `${esc(placeName(p.place.name))}${p.place.lon !== '' ? L(`（${p.place.lon}°）`, ` (${p.place.lon}°)`) : ''}` : (p.place?.lon !== '' && p.place?.lon != null ? `${p.place.lon}°` : L('未填出生地', 'no birthplace'));
const ymd = (y, m, d) => `${y}.${m}.${d}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = m => L(`${m.startMonth}/${m.startDay}`, `${m.startDay} ${MON[m.startMonth - 1]}`);
const safe = (fn, root) => { try { return fn(); } catch (e) { root.innerHTML = `<section class="band"><div class="wrap"><h2>${L('出错了', 'Something went wrong')}</h2><p>${esc(e.message)}</p><p><a href="#profiles">${L('返回档案', 'Back to charts')}</a></p></div></section>`; console.error(e); return null; } };
const GENDER = g => (g === 'F' ? L('女', 'Female') : L('男', 'Male'));

// ============ 档案 ============
export function renderProfiles(root, ctx) {
  const list = store.profiles;
  const editing = ctx.editId ? store.get(ctx.editId) : null;
  root.innerHTML = `
  <section class="page">
    <header class="ph"><h1>${L('命盘', 'Charts')}</h1>
      <div class="actions"><button type="button" class="btn" id="newBtn">${L('新建档案', 'New chart')}</button></div>
      <p>${L('档案只存在这台设备上。换手机、换电脑：在旧设备上点"分享"，在新设备上点"扫码导入"。', 'Charts are kept on this device only. To move them to a new phone or computer, tap "Share" on the old one and "Scan to import" on the new one.')}</p></header>
    <div id="formWrap"></div>
    <ul class="plist" id="cards">${list.length ? list.map(p => {
      let A = null; try { A = analyze(p); } catch { /* bad date */ }
      const dm = A?.chart.dm;
      return `<li class="prow">
        <a class="prow-main" href="#p-${esc(p.id)}">
          <span class="avatar ${dm ? wxClass(dm) : ''}" aria-hidden="true">${dm ? esc(dm) : '?'}</span>
          <span class="prow-text"><b>${esc(p.name)}</b>
            <span class="mini">${A ? pillarsMini(A) : `<span class="muted">${L('日期有误', 'Invalid date')}</span>`}</span>
            <small>${GENDER(p.gender)}　${p.calendar === 'lunar' ? L('农历 ', 'Lunar ') : ''}${esc(p.date)}${p.leap ? L('（闰）', ' (leap)') : ''}　${p.time ? esc(p.time) : L('时辰未知', 'hour unknown')}　${fmtPlace(p)}</small></span>
          <span class="chev">${ICON.chev}</span></a>
        <button type="button" class="iconbtn" data-more="${esc(p.id)}" aria-label="${esc(L(`${p.name} 的更多操作`, `More for ${p.name}`))}">${ICON.more}</button>
      </li>`;
    }).join('') : L(`<li class="welcome"><h2>先建一份自己的命盘</h2>
      <ol class="steps"><li><b>建档案</b>名字、出生日期、时间和地点，一分钟填完。</li><li><b>看今年和每一年</b>运势、事业、财富、感情各有评分，每条都写明理由。</li><li><b>合婚或分享</b>两份档案放在一起看，或者扫码带到另一台设备。</li></ol>
      <div class="actions"><button type="button" class="btn" id="startBtn">新建我的档案</button><button type="button" class="btn ghost" id="sampleBtn">先看示例</button></div></li>`,
      `<li class="welcome"><h2>Start with your own chart</h2>
      <ol class="steps"><li><b>Make a chart</b>Name, birth date, time and place. It takes a minute.</li><li><b>See this year and every year</b>Fortune, career, wealth and love each get a rating, with the reasons written out.</li><li><b>Match or share</b>Put two charts side by side, or scan a code to bring them to another device.</li></ol>
      <div class="actions"><button type="button" class="btn" id="startBtn">Make my chart</button><button type="button" class="btn ghost" id="sampleBtn">See an example first</button></div></li>`)}</ul>
    ${list.length >= 2 ? `<p class="next"><a class="btn ghost" href="#pair">${L('选两份档案合婚', 'Match two charts')}</a></p>` : ''}
    <div class="io">
      ${list.length ? `<button type="button" class="btn ghost" id="shareAll">${ICON.share}${L('分享全部到其他设备', 'Share all to another device')}</button>` : ''}
      <button type="button" class="btn ghost" id="scanBtn">${ICON.scan}${L('扫码导入', 'Scan to import')}</button>
      <button type="button" class="btn ghost" id="importBtn">${ICON.file}${L('其他导入方式', 'Other ways to import')}</button>
    </div>
  </section>`;
  const openForm = p => renderForm($('#formWrap', root), p, ctx);
  if (editing) openForm(editing);
  $('#startBtn', root)?.addEventListener('click', () => { $('.welcome', root).remove(); openForm(null); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
  $('#newBtn', root).addEventListener('click', () => { openForm(null); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
  $('#sampleBtn', root)?.addEventListener('click', () => { SAMPLES.forEach(p => store.upsert(sanitize({ ...p, name: L(p.name, p.nameEn), note: L(p.note, 'Sample data') }))); ctx.rerender(); });
  $('#shareAll', root)?.addEventListener('click', () => shareProfiles(store.profiles, L(`全部 ${store.profiles.length} 份档案`, `All ${store.profiles.length} charts`)));
  $('#importBtn', root).addEventListener('click', () => importSheet(() => ctx.rerender()));
  $('#scanBtn', root).addEventListener('click', () => scanSheet(() => ctx.rerender()));
  $$('[data-more]', root).forEach(b => b.addEventListener('click', () => {
    const p = store.get(b.dataset.more);
    openSheet(p.name, `<div class="menu">
      <a class="menu-item" href="#p-${esc(p.id)}" data-close>${ICON.chev}${L('看命盘', 'Open chart')}</a>
      <button type="button" class="menu-item" id="mShare">${ICON.share}${L('分享到其他设备', 'Share to another device')}</button>
      <button type="button" class="menu-item" id="mEdit">${ICON.edit}${L('编辑', 'Edit')}</button>
      <button type="button" class="menu-item danger" id="mDel">${ICON.trash}${L('删除', 'Delete')}</button></div>`, (d, close) => {
      d.querySelector('#mShare').addEventListener('click', () => { close(); shareProfiles([p], p.name); });
      d.querySelector('#mEdit').addEventListener('click', () => { close(); openForm(p); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
      const del = d.querySelector('#mDel');
      del.addEventListener('click', () => {
        if (del.dataset.armed) { store.remove(p.id); close(); ctx.rerender(); return; }
        del.dataset.armed = '1'; del.lastChild.textContent = L('再点一次，确认删除', 'Tap again to delete'); 
      });
    });
  }));
}

function renderForm(wrap, p, ctx) {
  const v = p ? sanitize(p) : { id: '', name: '', gender: 'M', calendar: 'solar', leap: false, date: '', time: '', place: { name: '', lon: '', tz: 8, dst: false }, note: '' };
  const [ly, lm, ld] = v.calendar === 'lunar' && v.date ? v.date.split('-').map(Number) : ['', '', ''];
  wrap.innerHTML = `<form class="card form" id="pform" novalidate>
    <h3>${p ? L('编辑档案', 'Edit chart') : L('新建档案', 'New chart')}</h3>
    <div class="stepbar" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <p class="stepnum" id="fstepnum" aria-live="polite"></p>
    <fieldset class="fs" data-step="1"><legend>${L('这份档案是谁的？', 'Whose chart is this?')}</legend><div class="grid-f">
      <label>${L('名字', 'Name')}<input id="f-name" maxlength="40" value="${esc(v.name)}" placeholder="${L('例如：自己 / 对方的昵称', 'e.g. me, or a nickname')}" required></label>
      <div class="segf" role="radiogroup" aria-labelledby="lg-g"><span class="seglab" id="lg-g">${L('性别', 'Gender')}</span><div class="segbtns">
        <label><input type="radio" name="g" value="M" ${v.gender !== 'F' ? 'checked' : ''}>${L('男', 'Male')}</label>
        <label><input type="radio" name="g" value="F" ${v.gender === 'F' ? 'checked' : ''}>${L('女', 'Female')}</label></div></div>
    </div></fieldset>
    <fieldset class="fs" data-step="2"><legend>${L('哪天出生？', 'When were they born?')}</legend><div class="grid-f">
      <div class="segf" role="radiogroup" aria-labelledby="lg-c"><span class="seglab" id="lg-c">${L('历法', 'Calendar')}</span><div class="segbtns">
        <label><input type="radio" name="cal" value="solar" ${v.calendar !== 'lunar' ? 'checked' : ''}>${L('公历', 'Gregorian')}</label>
        <label><input type="radio" name="cal" value="lunar" ${v.calendar === 'lunar' ? 'checked' : ''}>${L('农历', 'Lunar')}</label></div></div>
      <label class="solar-only">${L('出生日期', 'Birth date')}<input type="date" id="f-date" value="${v.calendar !== 'lunar' ? esc(v.date) : ''}" min="1900-01-01" max="2100-12-31"></label>
      <div class="lunar-only lunar-row"><label>${L('农历年', 'Lunar year')}<input type="number" id="f-ly" value="${ly}" min="1900" max="2100" inputmode="numeric"></label><label>${L('月', 'Month')}<input type="number" id="f-lm" value="${lm}" min="1" max="12" inputmode="numeric"></label><label>${L('日', 'Day')}<input type="number" id="f-ld" value="${ld}" min="1" max="30" inputmode="numeric"></label><label class="inline"><input type="checkbox" id="f-leap" ${v.leap ? 'checked' : ''}>${L('闰月', 'Leap month')}</label></div>
    </div></fieldset>
    <fieldset class="fs" data-step="3"><legend>${L('几点出生？', 'What time?')}</legend><div class="grid-f">
      <label>${L('出生时间', 'Birth time')}<input type="time" id="f-time" value="${esc(v.time)}"></label>
      <label class="inline"><input type="checkbox" id="f-unk" ${v.time ? '' : (p ? 'checked' : '')}>${L('时辰未知', 'Time unknown')}</label>
    </div><p class="hint">${L('不知道时辰也可以排，只是少了时柱。', "You can still make a chart without the time; it just won't have an hour pillar.")}</p></fieldset>
    <fieldset class="fs" data-step="4"><legend>${L('在哪里出生？', 'Where were they born?')}</legend><div class="grid-f">
      ${cityFieldHtml(v.place.name === '自定义' ? '' : placeName(v.place.name))}
      <label>${L('经度（东经为正，西经为负）', 'Longitude (east +, west −)')}<input type="number" id="f-lon" step="0.01" min="-180" max="180" inputmode="decimal" value="${v.place.lon}" placeholder="${L('例如 114.17', 'e.g. 114.17')}"></label>
      <label>${L('出生时的时区（UTC±）', 'Time zone at birth (UTC±)')}<input type="number" id="f-tz" step="0.25" min="-12" max="14" inputmode="decimal" value="${v.place.tz}"></label>
      <label class="inline"><input type="checkbox" id="f-dst" ${v.place.dst ? 'checked' : ''}>${L('出生时实行夏令时', 'Summer time was in effect')}</label>
    </div>
    <p class="hint city-note" id="f-city-note" aria-live="polite"></p>
    <p class="hint">${L('时区要填<b>出生当时</b>的：例如马来西亚半岛 1982 年以前是 UTC+7.5，中国 1986–1991 年夏季有夏令时。', 'Use the time zone <b>at the time of birth</b>: for example Peninsular Malaysia was UTC+7.5 before 1982, and China had summer time in 1986–1991.')}</p></fieldset>
    <div class="preview" id="fprev" aria-live="polite"></div>
    <p class="formerr" id="ferr" role="alert"></p>
    <div class="actions"><button type="button" class="btn ghost" id="fback">${L('上一步', 'Back')}</button><button type="button" class="btn" id="fnext">${L('下一步', 'Next')}</button><button type="submit" class="btn" id="fsave">${L('保存', 'Save')}</button><button type="button" class="btn ghost" id="fcancel">${L('取消', 'Cancel')}</button></div>
  </form>`;
  const f = $('#pform', wrap);
  // phones, new profile: one question per screen (fields stay in the DOM, so the same code reads them)
  const stepper = !p && matchMedia('(max-width: 719px)').matches;
  let step = 1;
  const show = n => {
    step = n;
    f.classList.toggle('stepper', stepper); f.dataset.step = n;
    if (!stepper) return;
    $$('.fs', f).forEach(x => x.classList.toggle('cur', +x.dataset.step === n));
    $$('.stepbar i', f).forEach((x, i) => x.classList.toggle('on', i < n));
    $('#fstepnum', f).textContent = L(`第 ${n} 步，共 4 步`, `Step ${n} of 4`);
    $('#ferr', f).textContent = '';
    $('.fs.cur input, .fs.cur select', f)?.focus({ preventScroll: true });
  };
  const stepOk = n => {
    if (n === 2 && !preview()) { $('#ferr', f).textContent = $('#ferr', f).textContent || L('请先填好出生日期。', 'Enter the birth date first.'); return false; }
    if (n === 3 && !$('#f-unk', f).checked && !$('#f-time', f).value) { $('#ferr', f).textContent = L('请填出生时间，或勾选"时辰未知"。', 'Enter the birth time, or tick "Time unknown".'); return false; }
    return true;
  };
  $('#fnext', f).addEventListener('click', () => { if (stepOk(step)) show(Math.min(4, step + 1)); });
  $('#fback', f).addEventListener('click', () => show(Math.max(1, step - 1)));
  const syncCal = () => { const lunar = $('input[name=cal]:checked', f).value === 'lunar'; f.classList.toggle('is-lunar', lunar); };
  const syncUnk = () => { $('#f-time', f).disabled = $('#f-unk', f).checked; };
  const read = () => {
    const lunar = $('input[name=cal]:checked', f).value === 'lunar';
    const pad = n => String(n).padStart(2, '0');
    const date = lunar ? `${$('#f-ly', f).value}-${pad($('#f-lm', f).value)}-${pad($('#f-ld', f).value)}` : $('#f-date', f).value;
    const typed = $('#f-city', f).value.trim(), known = findCity(typed);
    const city = known ? known[0] : typed; // store the Chinese city name, so both languages can show it
    return sanitize({
      id: v.id || newId(), name: $('#f-name', f).value.trim() || L('未命名', 'Untitled'), gender: $('input[name=g]:checked', f).value,
      calendar: lunar ? 'lunar' : 'solar', leap: $('#f-leap', f).checked, date,
      time: $('#f-unk', f).checked ? '' : $('#f-time', f).value,
      place: { name: city, lon: $('#f-lon', f).value === '' ? '' : Number($('#f-lon', f).value), tz: Number($('#f-tz', f).value || 8), dst: $('#f-dst', f).checked },
      note: v.note,
    });
  };
  const preview = () => {
    const prev = $('#fprev', f), err = $('#ferr', f);
    err.textContent = '';
    const p2 = read();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p2.date)) { prev.innerHTML = `<span class="muted">${L('填好日期后，这里会显示四柱。', 'The four pillars appear here once the date is in.')}</span>`; return null; }
    try {
      if (p2.calendar === 'lunar') { const [y, m, d] = p2.date.split('-').map(Number); lunarToSolar(y, m, d, p2.leap); }
      const c = buildChart(p2, S());
      const t = c.times;
      const hm = `${String(t.solar.h).padStart(2, '0')}:${String(t.solar.mi).padStart(2, '0')}`;
      const hasLon = p2.place.lon !== '' && p2.place.lon != null;
      const solarLine = !c.hourKnown ? L('时辰未知，只排三柱', 'Time unknown: three pillars only')
        : t.applied ? L(`真太阳时：${hm}（比钟表时间${t.shiftMin > 0 ? '晚' : '早'} ${Math.abs(t.shiftMin)} 分钟${p2.place.dst ? '，含夏令时 1 小时' : ''}）`, `True solar time: ${hm} (${Math.abs(t.shiftMin)} min ${t.shiftMin > 0 ? 'later' : 'earlier'} than the clock${p2.place.dst ? ', including 1 h of summer time' : ''})`)
        : L(`${hasLon ? '设置里关了真太阳时' : '未填经度'}，按钟表时间排盘${p2.place.dst ? `（去掉夏令时，${hm}）` : ''}`, `${hasLon ? 'True solar time is off in Settings' : 'No longitude'}: using clock time${p2.place.dst ? ` (summer time removed, ${hm})` : ''}`);
      prev.innerHTML = `<div class="mini big">${pillarsMini({ chart: c })}</div><p class="muted">${solarLine}${c.times.solarChanged ? L(`<br><b>注意：</b>修正后时柱/日柱由 ${esc(c.times.solarChanged.from)} 变为 ${esc(c.times.solarChanged.to)}`, `<br><b>Note:</b> after the correction the hour/day pillar changes from ${esc(c.times.solarChanged.from)} to ${esc(c.times.solarChanged.to)}`) : ''}</p>`;
      return p2;
    } catch (e) { prev.innerHTML = ''; err.textContent = L('这个日期排不出来：', "Can't chart this date: ") + (e.message || L('请检查', 'please check it')); return null; }
  };
  wireCityField(f, { lon: $('#f-lon', f), tz: $('#f-tz', f), dst: $('#f-dst', f), note: $('#f-city-note', f), onChange: () => preview() });
  f.addEventListener('input', preview);
  f.addEventListener('change', () => { syncCal(); syncUnk(); preview(); });
  $('#fcancel', f).addEventListener('click', () => { wrap.innerHTML = ''; if (ctx.editId) location.hash = '#profiles'; });
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (stepper && step < 4) { if (stepOk(step)) show(step + 1); return; }
    const p2 = preview();
    if (!p2) { $('#ferr', f).textContent = $('#ferr', f).textContent || L('请先填好出生日期。', 'Enter the birth date first.'); return; }
    if (!$('#f-unk', f).checked && !$('#f-time', f).value) { $('#ferr', f).textContent = L('请填出生时间，或勾选"时辰未知"。', 'Enter the birth time, or tick "Time unknown".'); return; }
    store.upsert(p2);
    location.hash = '#p-' + p2.id;
  });
  syncCal(); syncUnk(); preview(); show(1);
}

// ============ 个人 ============
const DIM_KEYS = ['fortune', 'career', 'wealth', 'romance'];
const yearChips = list => list.length ? list.map(y => `<button type="button" class="ychip" data-goto="${y}">${y}</button>`).join('') : `<span class="muted">${L('未来十年没有特别突出的年份', 'No standout year in the next ten')}</span>`;

const TABS = [['now', '今年', 'Now'], ['pillars', '四柱', 'Pillars'], ['years', '流年', 'Years'], ['reading', '解读', 'Reading']];

export function renderPersonal(root, ctx) {
  const p = store.get(ctx.id);
  if (!p) { root.innerHTML = `<section class="band"><div class="wrap"><h2>${L('找不到这份档案', "This chart isn't here")}</h2><p><a href="#profiles">${L('返回档案', 'Back to charts')}</a></p></div></section>`; return; }
  safe(() => {
    const A = analyze(p), c = A.chart, st = A.strength, y = A.yong;
    const ahead = yearTable(A, THIS_YEAR, 10, S());
    const cur = dayunAt(c, THIS_YEAR);
    const sm = summarize(A, ahead, { year: THIS_YEAR, dayun: cur, dayunRate: cur ? ratePeriodSafe(A, cur.gz) : null });
    const t = c.times;
    const hm = `${String(t.solar.h).padStart(2, '0')}:${String(t.solar.mi).padStart(2, '0')}`;
    const solar = c.hourKnown ? (t.applied ? L(`真太阳时 ${hm}`, `true solar time ${hm}`) : t.shiftMin ? L(`标准时间 ${hm}`, `standard time ${hm}`) : '') : L('时辰未知', 'hour unknown');
    const J = L('、', ', '), SC = L('；', '; '), DOT = L('。', '.');
    const tab = TABS.some(x => x[0] === ctx.ptab) ? ctx.ptab : 'now';
    const ti = TABS.findIndex(x => x[0] === tab);
    root.innerHTML = `
    <section class="page cpage">
      <header class="ph"><h1>${esc(p.name)}</h1>
        <div class="actions">
          <button type="button" class="iconbtn" id="shareP" aria-label="${L('分享到其他设备', 'Share to another device')}">${ICON.share}</button>
          <a class="iconbtn" href="#edit-${esc(p.id)}" aria-label="${L('编辑档案', 'Edit chart')}">${ICON.edit}</a></div>
        <p class="lede"><span>${GENDER(p.gender)}</span><span>${p.calendar === 'lunar' ? L('农历 ', 'Lunar ') : ''}${esc(p.date)} ${esc(p.time || '')}</span><span>${fmtPlace(p)}</span>${solar ? `<span>${esc(solar)}</span>` : ''}</p></header>
      <div class="ctabs-bar"><div class="ctabs" role="tablist" aria-label="${L('命盘分页', 'Chart sections')}" style="--i:${ti}">
        <span class="ctab-pill" aria-hidden="true"></span>
        ${TABS.map(([k, zh, en]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="tp-${k}" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" data-tab="${k}">${L(zh, en)}</button>`).join('')}
      </div></div>
      <div class="tpanel" id="tp-now" role="tabpanel" aria-labelledby="tab-now" ${tab === 'now' ? '' : 'hidden'}>${nowPanel(A, ahead, cur)}</div>
      <div class="tpanel" id="tp-pillars" role="tabpanel" aria-labelledby="tab-pillars" ${tab === 'pillars' ? '' : 'hidden'}>${pillarsPanel(A, cur, p)}</div>
      <div class="tpanel" id="tp-years" role="tabpanel" aria-labelledby="tab-years" ${tab === 'years' ? '' : 'hidden'}>
        <div id="explorer"></div>
        <section class="sec" id="s-dayun">
          <h2>${cur ? L(`现在走${esc(cur.gz)}大运（${cur.startYear}–${cur.endYear}）`, `Current luck pillar: ${esc(cur.gz)} (${cur.startYear}–${cur.endYear})`) : L('大运', 'Luck pillars 大运')}</h2>
          <p class="sub">${L('大运十年一换，年龄按虚岁。红色刻度是今年。', 'Luck pillars change every ten years; ages are counted the Chinese way (虚岁). The red mark is this year.')}</p>
          ${dayunBand([{ label: L('大运', 'Luck'), list: c.dayun }], { from: Math.max(c.dayun[0].startYear - 2, c.birthYear), to: Math.max(...c.dayun.filter(d => d.endYear + 1 <= c.dayun[0].startYear + 62).map(d => d.endYear + 1)), today: THIS_YEAR + 0.9 })}
          <div class="scroll"><table class="tbl dytbl"><thead><tr><th>${L('大运', 'Pillar')}</th><th>${L('年份', 'Years')}</th><th>${L('十神', 'Ten gods')}</th>${DIM_KEYS.map(k => `<th>${dimName(k)}</th>`).join('')}</tr></thead><tbody>
          ${c.dayun.slice(0, 9).map(d => { const r = ratePeriodSafe(A, d.gz); return `<tr class="${d === cur ? 'now' : ''}"><td class="gz"><b class="${wxClass(d.gz[0])}">${d.gz[0]}</b><b class="${wxClass(d.gz[1])}">${d.gz[1]}</b></td><td class="nowrap">${d.startYear}–${d.endYear}<small>${L(`${d.startAge}–${d.endAge} 岁`, `age ${d.startAge}–${d.endAge}`)}</small></td><td class="tg2"><span>${esc(te(tenGod(c.dm, d.gz[0])))}</span><span>${esc(te(tenGodZhi(c.dm, d.gz[1])))}</span></td>${DIM_KEYS.map(k => `<td>${rateChip(r[k].label)}</td>`).join('')}</tr>`; }).join('')}
          </tbody></table></div>
        </section>
      </div>
      <div class="tpanel" id="tp-reading" role="tabpanel" aria-labelledby="tab-reading" ${tab === 'reading' ? '' : 'hidden'}>${readingPanel(A, sm, { J, SC, DOT })}</div>
    </section>`;

    // tabs: tap, or arrow keys inside the tab bar
    const bar = $('.ctabs', root);
    const show = (k, { focus = false } = {}) => {
      ctx.ptab = k;
      const i = TABS.findIndex(x => x[0] === k);
      bar.style.setProperty('--i', i);
      $$('[role=tab]', bar).forEach(b => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      $$('.tpanel', root).forEach(pn => { const on = pn.id === 'tp-' + k; if (on && pn.hidden) { pn.classList.remove('enter'); void pn.offsetWidth; pn.classList.add('enter'); } pn.hidden = !on; });
      const top = bar.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) bar.closest('.ctabs-bar').scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    bar.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
    bar.addEventListener('keydown', e => {
      const i = TABS.findIndex(x => x[0] === (ctx.ptab || tab));
      const k = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: TABS.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); show(TABS[(k + TABS.length) % TABS.length][0], { focus: true });
    });
    $$('[data-tab-go]', root).forEach(b => b.addEventListener('click', () => show(b.dataset.tabGo)));

    // 四柱: tap a character to explain it
    $$('.bp .ch', root).forEach(b => b.addEventListener('click', () => { $$('.bp .ch', root).forEach(x => x.classList.toggle('on', x === b)); $('#capP', root).innerHTML = charInfo(A, b.dataset.k); }));
    const xp = mountExplorer($('#explorer', root), A, {
      settings: S(), thisYear: THIS_YEAR, n: S().yearsAhead, from: store.ui.yearFrom || THIS_YEAR,
      onRange: v => { if (v == null || v === THIS_YEAR) delete store.ui.yearFrom; else store.ui.yearFrom = v; store.saveUi(); },
    });
    $('#copyP', root).addEventListener('click', e => copyText(personalPrompt(A, xp.years(), sm), e.currentTarget));
    $('#shareP', root).addEventListener('click', () => shareProfiles([p], p.name));
    if (matchMedia('(min-width: 900px)').matches) $$('#tp-reading .srow', root).forEach(d => { d.open = true; });
    // a year anywhere on the page opens it in 流年
    $$('[data-goto]', root).forEach(b => b.addEventListener('click', () => { show('years'); xp.goto(+b.dataset.goto); }));
  }, root);
}
const ratePeriodSafe = (A, gz) => ratePeriod(A, gz, S(), { kind: 'dayun' });

// ---------- 今年 tab: this year in plain words, four ratings, this month, the next three years ----------
const VERDICT = { 利: ['今年整体顺，适合主动推进', 'A smooth year overall: a good time to push ahead'], 平: ['今年整体平稳，按部就班就好', 'A steady year overall: keep to your plan'], 忌: ['今年整体偏紧，稳中求进，多留余地', 'A tighter year overall: move steadily and leave yourself room'] };
const DIMCODE = { fortune: 'f', career: 'c', wealth: 'w', romance: 'r' };
const toneOf = l => ({ 利: 'good', 旺: 'good', 忌: 'bad', 扰: 'bad' }[l] || 'mid');
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 100) / 100);
function currentMonth(A) {
  const now = new Date(), key = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const ms = [...monthTable(A, THIS_YEAR - 1, S()), ...monthTable(A, THIS_YEAR, S())];
  let cur = null;
  for (const m of ms) if (m.startYear * 10000 + m.startMonth * 100 + m.startDay <= key) cur = m;
  return cur;
}
function nowPanel(A, ahead, cur) {
  const yr = ahead.find(r => r.year === THIS_YEAR);
  if (!yr) return '';
  const reasons = k => yr.reasons.filter(x => x.dim === DIMCODE[k] && x.delta).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const row = k => {
    const v = yr[k], rs = reasons(k), tone = toneOf(v.label), w = (Math.min(Math.abs(v.score), 3) / 3 * 50).toFixed(1);
    return `<li><details class="drow"><summary>
      <span class="dn">${dimName(k)}</span><span class="dv ${tone}">${esc(te(v.label))}</span>
      <span class="dbar" aria-hidden="true"><i class="${tone}${v.score < 0 ? ' neg' : ''}" style="width:${w}%"></i></span>
      <span class="ds">${sgn(v.score)}</span>
      <span class="dw">${esc(rs[0]?.text || L('没有特别的作用', 'Nothing in particular'))}</span></summary>
      ${rs.length > 1 ? `<ul class="reasons">${rs.slice(1).map(x => `<li class="${x.delta > 0 ? 'pos' : 'neg'}">${esc(x.text)}<b>${sgn(x.delta)}</b></li>`).join('')}</ul>` : ''}
      <p class="drow-src">${ruleLink(rs[0]?.rule || 'H-rating')}</p></details></li>`;
  };
  const m = currentMonth(A);
  const mOff = m ? DIM_KEYS.filter(k => m[k].label !== '平') : [];
  const mLine = !m ? '' : mOff.length ? L(`${mOff.map(k => dimName(k) + m[k].label).join('、')}，其余平稳`, `${mOff.map(k => `${dimName(k)} ${te(m[k].label).toLowerCase()}`).join(', ')}; the rest fair`) : L('四项都平稳', 'all four fair');
  const next = ahead.filter(r => r.year > THIS_YEAR).slice(0, 3);
  const nth = cur ? THIS_YEAR - cur.startYear + 1 : 0;
  return `<div class="nowgrid"><div><section class="now">
      <p class="now-k">${L(`${yr.year} 流年`, `${yr.year} year pillar`)}</p>
      <div class="now-gz"><span class="gzbig"><b class="${wxClass(yr.gz[0])}">${yr.gz[0]}</b><b class="${wxClass(yr.gz[1])}">${yr.gz[1]}</b></span><span class="now-badge">${L('今年', 'This year')}</span></div>
      <p class="now-v">${L(...(VERDICT[yr.fortune.label] || VERDICT['平']))}${L('。', '.')}</p>
      ${cur ? `<p class="now-dy">${L(`${esc(cur.gz)}大运 ${cur.startYear}–${cur.endYear}，今年是第 ${nth} 年`, `Luck pillar ${esc(cur.gz)}, ${cur.startYear}–${cur.endYear}: year ${nth} of 10`)}</p>` : ''}
    </section>
    <ul class="dimlist">${DIM_KEYS.map(row).join('')}</ul>
    <p class="hint dimhint">${L('点一行看全部理由', 'Tap a row for all the reasons')}</p></div><div>
    ${m ? `<section class="now-m"><h2>${L('本月', 'This month')}</h2><b class="gzm"><span class="${wxClass(m.gz[0])}">${m.gz[0]}</span><span class="${wxClass(m.gz[1])}">${m.gz[1]}</span></b><p>${L(`${md(m)}起，${mLine}`, `from ${md(m)}, ${mLine}`)}</p></section>` : ''}
    <section class="now-next"><h2>${L('接下来', 'Coming up')}</h2>
      <div class="nextgrid">${next.map(r => `<button type="button" class="nextc" data-goto="${r.year}"><span class="nc-y">${r.year}</span><b class="gzm"><span class="${wxClass(r.gz[0])}">${r.gz[0]}</span><span class="${wxClass(r.gz[1])}">${r.gz[1]}</span></b><span class="nc-r ${toneOf(r.fortune.label)}">${L(`运势 ${r.fortune.label}`, `Fortune ${te(r.fortune.label).toLowerCase()}`)}</span></button>`).join('')}</div>
      <button type="button" class="btn wide" data-tab-go="years">${L('看十年走势', 'See ten years')}</button>
    </section></div></div>`;
}

// ---------- 四柱 tab: the eight characters, what the tapped one means, the key facts ----------
// 时柱: say when 真太阳时 vs clock time gives a different hour pillar, when the time sits near a 时辰 edge,
// and when summer time is ticked for a place that never had it
const hmOf = f => `${String(f.h).padStart(2, '0')}:${String(f.mi).padStart(2, '0')}`;
function hourNote(p, c) {
  const hc = c.times.hourCheck; if (!hc) return '';
  const out = [];
  if (hc.solar && hc.solar.gz !== hc.clock.gz) {
    const [u, o] = hc.useSolar ? [hc.solar, hc.clock] : [hc.clock, hc.solar];
    const ck = hc.dst ? L('标准时间', 'standard time') : L('钟表时间', 'clock time'); // with summer time ticked the clock side is clock − 1 h
    const un = hc.useSolar ? L('真太阳时', 'true solar time') : ck, on = hc.useSolar ? ck : L('真太阳时', 'true solar time');
    out.push(L(`现在按${un} ${hmOf(u.hm)} 排，是 <b>${esc(u.gz)}</b>；按${on} ${hmOf(o.hm)} 是 <b>${esc(o.gz)}</b>。很多排盘网站用钟表时间。<a href="#settings">在设置里切换</a>`,
      `Charted by ${un} ${hmOf(u.hm)}: <b>${esc(u.gz)}</b>. By ${on} ${hmOf(o.hm)} it would be <b>${esc(o.gz)}</b>. Many Bazi sites use clock time. <a href="#settings">Switch in Settings</a>`));
  }
  if (hc.edgeMin <= 15) out.push(L(`离换时辰只差 ${hc.edgeMin} 分钟，出生时间差几分钟，时柱就会不同。`, `Only ${hc.edgeMin} min from the next 时辰: a few minutes' error in the birth time changes the hour pillar.`));
  if (hc.dst) {
    const city = findCity(p.place?.name), x = city && cityInfo(city);
    out.push(x && !x.dstMatters
      ? L(`${esc(x.country)}没有实行过夏令时，这份档案却勾了"夏令时"，时间被多减了 1 小时。<a href="#edit-${esc(p.id)}">去改</a>`, `${esc(x.country)} never used summer time, but this chart has "Summer time" ticked, so an extra hour was taken off. <a href="#edit-${esc(p.id)}">Fix it</a>`)
      : L('已按夏令时减去 1 小时。', 'Summer time: one hour taken off the clock.'));
  }
  return out.length ? `<dt>${L('时柱', 'Hour')}</dt><dd class="hnote">${out.join('<br>')}</dd>` : '';
}

function pillarsPanel(A, cur, p) {
  const c = A.chart, st = A.strength, y = A.yong, sp = A.spouse;
  const J = L('、', ', ');
  const uniq = a => [...new Set(a)];
  const COLW = { y: L('年', 'year'), m: L('月', 'month'), d: L('日', 'day'), h: L('时', 'hour') };
  const vis = sp.visible[0], hid = sp.hidden.find(h => h.main) || sp.hidden[0];
  const spouseLine = vis ? L(`${sp.wxName}：${vis.god}透在${COLW[vis.col]}干${vis.char}`, `${sp.wxName}: ${tn(vis.god)} shows on the ${COLW[vis.col]} stem ${vis.char}`)
    : hid ? L(`${sp.wxName}：藏在${COLW[hid.col]}支${hid.zhi}`, `${sp.wxName}: hidden in the ${COLW[hid.col]} branch ${hid.zhi}`) : L(`${sp.wxName}：原局没有`, `${sp.wxName}: not in the chart`);
  const palaceRels = uniq(A.internal.filter(r => !r.minor && r.keys?.includes('A-d-z')).map(r => r.name));
  const rels = uniq(A.internal.filter(r => !r.minor).map(r => r.name));
  const ss = ['y', 'm', 'd', 'h'].filter(k => A.shensha?.[k]?.length).map(k => `${COLW[k]} ${A.shensha[k].map(x => te(x.name)).join(J)}`);
  const fact = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  return `<div class="pgrid2"><div>${bigPillars(A, 'A')}
    <div class="cap" id="capP" aria-live="polite">${charInfo(A, 'A-d-g')}</div>
    <p class="hint">${L('点任意一个字，看它的五行、十神和神煞', 'Tap any character to see its element, ten god and symbolic stars')}</p></div><div>
    <dl class="facts">
      ${hourNote(p, c)}
      ${fact(L('强弱', 'Strength'), L(`${esc(st.label)}，帮身力量占 ${Math.round(st.share * 100)}%`, `${esc(tn(st.label))}, support ${Math.round(st.share * 100)}%`))}
      ${fact(L('用神', 'Useful'), `${y.yong.map(v => esc(v.name)).join(J)}<span class="muted">　${L('忌', 'avoid')} ${y.ji.map(v => esc(v.name)).join(J)}</span>`)}
      ${fact(L('配偶星', 'Spouse star'), esc(spouseLine))}
      ${fact(L('夫妻宫', 'Spouse palace'), `${esc(sp.palace.zhi)}${L(`（${esc(sp.palace.god)}）`, ` (${esc(te(sp.palace.god))})`)}${palaceRels.length ? `<span class="muted">${L('；', '; ')}${palaceRels.map(esc).join(J)}</span>` : ''}`)}
      ${rels.length ? fact(L('原局', 'In the chart'), rels.map(esc).join(J)) : ''}
      ${ss.length ? fact(L('神煞', 'Stars'), ss.map(esc).join(L('；', '; '))) : ''}
      ${cur ? fact(L('大运', 'Luck pillar'), L(`${esc(cur.gz)} ${cur.startYear}–${cur.endYear}，${cur.startAge}–${cur.endAge} 岁`, `${esc(cur.gz)} ${cur.startYear}–${cur.endYear}, age ${cur.startAge}–${cur.endAge}`)) : ''}
    </dl>
    <div class="folds">
      <details class="fold"><summary>${L('藏干十神、纳音、星运、神煞', 'Hidden stems, Nayin, life stages, stars')}</summary>${pillarDetails(A, { settings: S() })}
        <p class="note">${L(`胎元 ${esc(c.extra.taiYuan)}${c.extra.mingGong ? `，命宫 ${esc(c.extra.mingGong)}` : ''}；出生后 ${c.yun.years} 年 ${c.yun.months} 个月起运${c.yun.approx ? '（时辰未知，约数）' : ''}`, `Conception pillar 胎元 ${esc(c.extra.taiYuan)}${c.extra.mingGong ? `, life palace 命宫 ${esc(c.extra.mingGong)}` : ''}; luck pillars start ${c.yun.years} years ${c.yun.months} months after birth${c.yun.approx ? ' (hour unknown, approximate)' : ''}`)}</p></details>
      <details class="fold"><summary>${L('强弱与用神是怎么算的', 'How strength and useful elements are worked out')}</summary>${balanceBlock(A)}</details>
      <details class="fold"><summary>${L(`命局内部的关系（${A.internal.length}）`, `Relations inside the chart (${A.internal.length})`)}</summary>
        <ul class="rels">${A.internal.filter(r => !r.minor).map(r => `<li><b>${esc(r.name)}</b><span class="rx">${esc(explainRelation(r))}</span></li>`).join('') || `<li class="muted">${L('没有明显的合冲刑害', 'No clear harmonies, clashes, punishments or harms')}</li>`}
        ${A.internal.filter(r => r.minor).map(r => `<li class="muted">${esc(r.name)}</li>`).join('')}</ul>${ruleLink('R-zhi-liuhe')}</details>
    </div></div></div>`;
}
function balanceBlock(A) {
  const c = A.chart, st = A.strength, y = A.yong;
  return `<p class="sub">${L('强弱和用神是<b>启发式估算</b>：按月令、通根、透干给每个字打分。', 'Strength and useful elements are a <b>heuristic estimate</b>: each character is scored by the month, roots and visible stems.')} ${ruleLink('H-strength')}</p>
    <div class="two">
      <div><h3>${L('五行数量', 'Element count')}</h3>${elementBars(A.totals.visible, L('五行（天干加地支本气）', 'Five elements (stems plus branch main qi)'))}<p class="note">${L(`天干加地支本气，共 ${c.hourKnown ? 8 : 6} 个字。`, `Stems plus each branch's main qi: ${c.hourKnown ? 8 : 6} characters.`)}</p></div>
      <div><h3>${L(`帮身占比 ${Math.round(st.share * 100)}%`, `Support: ${Math.round(st.share * 100)}%`)}</h3>
        <div class="meter" role="img" aria-label="${L(`帮身占比 ${Math.round(st.share * 100)}%`, `Support ${Math.round(st.share * 100)}%`)}"><span class="mv" style="width:${Math.min(100, st.share * 100)}%"></span><span class="mk" style="left:42%"></span><span class="mk" style="left:55%"></span></div>
        <p class="note">${L(`42% 以下算身弱，55% 以上算身强。${st.deLing ? '得令' : '不得令'}；${st.deDi ? '日主在地支有根' : '日主在地支无根'}。`, `Below 42% counts as weak, above 55% as strong. ${st.deLing ? 'In season (得令)' : 'Out of season (不得令)'}; ${st.deDi ? 'the Day Master has roots in the branches' : 'the Day Master has no roots in the branches'}.`)}</p>
        ${st.flags.map(x => `<p class="warn">${esc(x)}</p>`).join('')}
        <ul class="plain">${y.reasons.map(r => `<li>${esc(r)}</li>`).join('')}${y.tiaohou ? `<li>${esc(y.tiaohou)}</li>` : ''}</ul></div>
    </div>
    <details><summary>${L('看每个字的分数', 'Score for each character')}</summary><table class="tbl"><thead><tr><th>${L('位置', 'Where')}</th><th>${L('十神', 'Ten god')}</th><th>${L('归类', 'Group')}</th><th class="num">${L('分', 'Score')}</th></tr></thead><tbody>${st.rows.map(r => `<tr><td>${esc(r.where)}</td><td>${esc(te(r.god))}</td><td>${esc(te(r.grp))}</td><td class="num">${r.w}</td></tr>`).join('')}</tbody></table>
      <p class="note">${L('合计：', 'Totals: ')}${Object.entries(st.groups).map(([k, v]) => `${te(k)} ${v}`).join(L('，', ', '))}</p></details>`;
}

// ---------- 解读 tab: the overview in sentences, then career, wealth and love ----------
function readingPanel(A, sm, { J, SC, DOT }) {
  const sp = A.spouse, cp = A.career, wp = A.wealth, c = A.chart, st = A.strength, y = A.yong;
  const row = (key, label, lead, body) => `<details class="srow" data-k="${key}"><summary><span class="sl">${label}</span><span class="sk">${lead}</span></summary><div class="sb">${body}</div></details>`;
  const strongYears = L('走强的年份', 'Strong years');
  return `<section class="rd-head"><p class="rd-q ${wxClass(c.dm)}">${esc(sm.quote)}</p><p class="rd-img">${esc(sm.image)}</p><p class="rd-src">${L('《滴天髓》', 'From 《滴天髓》')}</p></section>
    <div class="reading">
      ${row('self', L('日主', 'Day Master'), esc(L(`${c.dm}${WX[wxOf(c.dm)]}，${st.label}，用神${y.yong.map(v => v.name).join('、')}`, `${c.dm} ${wxName(wxOf(c.dm))}, ${te(st.label).toLowerCase()}, useful: ${y.yong.map(v => v.name).join(', ')}`)), `<p>${esc(sm.self)}${sm.tiaohou ? ` ${esc(sm.tiaohou)}${DOT}` : ''}</p>`)}
      ${row('career', L('事业', 'Career'), esc(sm.career[0] || ''), `<p>${sm.career.map(esc).join(SC)}${DOT}</p><p class="yrs"><span>${strongYears}</span>${yearChips(sm.best.career)}</p>`)}
      ${row('wealth', L('财富', 'Wealth'), esc(sm.wealth[0] || ''), `<p>${sm.wealth.map(esc).join(SC)}${DOT}</p><p class="yrs"><span>${strongYears}</span>${yearChips(sm.best.wealth)}</p>`)}
      ${row('love', L('感情', 'Love'), esc(sm.love[0] || ''), `<p>${sm.love.map(esc).join(SC)}${DOT}</p><p class="yrs"><span>${strongYears}</span>${yearChips(sm.best.romance)}</p>`)}
      ${row('watch', L('留意', 'Watch'), sm.watch.length ? esc(L(sm.watch.join('、') + ' 年', sm.watch.join(', '))) : L('未来十年没有特别要留意的年份', 'No year in the next ten needs special care'), `<p class="yrs"><span>${L('运势偏弱或有冲克的年份', 'Years with weaker fortune or clashes')}</span>${yearChips(sm.watch)}</p>`)}
      ${row('yi', L('宜', 'Favourable'), esc(sm.yi.map(v => `${v.name}${L('：', ': ')}${v.color}${L('，', '; ')}${v.dir}`).join(SC)), `<ul class="yi">${sm.yi.map(v => `<li><b class="${WX_KEY[v.wx]}">${esc(v.name)}</b><span>${L('颜色', 'Colours')} ${esc(v.color)}</span><span>${L('方位', 'Direction')} ${esc(v.dir)}</span><span>${L('行业', 'Fields')} ${esc(v.trade)}</span></li>`).join('')}</ul>
        <p>${L('做法：', 'What to do: ')}${sm.actions.map(esc).join(SC)}${DOT}${sm.ji ? L(`少用${esc(sm.ji.name)}的颜色（${esc(sm.ji.color)}）。`, ` Go easy on ${esc(sm.ji.name)} colours (${esc(sm.ji.color)}).`) : ''}</p>`)}
    </div>
    <p class="hint">${L('点一行展开理由。这些文字都由公开的规则推导，是读盘的提纲，不是断语。', 'Tap a row for the reasons. All of this comes from open rules: an outline for reading the chart, not a verdict.')} ${ruleLink('H-summary')}</p>

    <section class="sec"><h2>${L('事业与财富', 'Career and wealth')}</h2>
      <div class="two">
        <div><h3>${L('事业', 'Career')}</h3>
          <ul class="plain">${cp.themes.map(x => `<li>${esc(x.t)}</li>`).join('')}${cp.risks.map(x => `<li class="warn">${esc(x.t)}</li>`).join('')}</ul>
          <p class="note">${L('按用神发力：', 'Play to your useful elements: ')}${cp.actions.map(esc).join(SC)}${DOT} ${ruleLink('H-career')}</p></div>
        <div><h3>${L('财富', 'Wealth')}</h3>
          <p class="big-l">${esc(wp.levelText)}<small>${L(`财星占命局 ${Math.round(wp.share * 100)}%`, `Wealth stars: ${Math.round(wp.share * 100)}% of the chart`)}</small></p>
          <ul class="plain">${wp.notes.map(x => `<li>${esc(x.t)}</li>`).join('')}<li>${esc(wp.style)}</li></ul>${ruleLink('H-wealth')}</div>
      </div>
    </section>

    <section class="sec"><h2>${L(`感情：配偶星${esc(sp.wxName)}，夫妻宫${esc(sp.palace.zhi)}`, `Love: spouse star ${esc(sp.wxName)}, spouse palace ${esc(sp.palace.zhi)}`)}</h2>
      <p class="sub">${sp.male ? L('男命看财星：正财是妻，偏财是异性缘。', "For a man, look at the Wealth stars: Direct Wealth 正财 is the wife, Indirect Wealth 偏财 is romantic luck. ") : L('女命看官杀：正官是丈夫，七杀是情人或丈夫。', 'For a woman, look at the Power stars: Direct Officer 正官 is the husband, Seven Killings 七杀 a lover or husband. ')}${L('日支是夫妻宫。', 'The day branch is the spouse palace.')} ${ruleLink('R-spouse')}</p>
      <ul class="plain">${sm.love.map(x => `<li>${esc(x)}</li>`).join('')}
        <li>${L('夫妻宫被合，感情易动、易成；被冲、被害、被刑，易有变动或摩擦。', 'A combined spouse palace means love moves and comes together easily; clashed, harmed or punished, it brings change or friction.')}</li></ul>
    </section>

    <section class="sec claude"><h2>${L('想要更深入的解读？', 'Want a deeper reading?')}</h2>
      <p class="sub">${L('把这份命盘的数据和评分复制下来，粘贴给 Claude。', "Copy this chart's data and scores and paste them into Claude.")}</p>
      <button type="button" class="btn ghost" id="copyP">${L('复制给 Claude', 'Copy for Claude')}</button></section>`;
}

// ============ 合婚 ============
export function renderPair(root, ctx) {
  const list = store.profiles;
  if (list.length < 2) { root.innerHTML = `<section class="band"><div class="wrap"><header class="ph"><h1>${L('合婚', 'Match')}</h1></header><h2>${L('合婚需要两份档案', 'Matching needs two charts')}</h2><p>${L('先去<a href="#profiles">档案</a>新建两份（一男一女最常见，也可以任意两份）。', 'First make two in <a href="#profiles">Charts</a> (usually a man and a woman, but any two work).')}</p></div></section>`; return; }
  let a = store.ui.pairA, b = store.ui.pairB;
  if (!store.get(a)) a = (list.find(p => p.gender === 'M') || list[0]).id;
  if (!store.get(b) || b === a) b = (list.find(p => p.id !== a && p.gender !== store.get(a).gender) || list.find(p => p.id !== a)).id;
  const stage = store.ui.pairStage || 'warm';
  safe(() => {
    const A = analyze(store.get(a)), B = analyze(store.get(b));
    const years = jointYears(A, B, THIS_YEAR, 8, S());
    const tScore = timingScore(years.slice(0, 5));
    const pr = pairAnalysis(A, B, S(), tScore);
    const now = new Date();
    const months = jointMonths(A, B, new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)), S().monthsAhead, S());
    const ym = Object.fromEntries(years.map(y => [y.year, y]));
    const plan = stagePlan(months, stage, ym);
    const planAt = m => plan.find(p => p.month === m);
    const bestYears = years.slice().sort((x, y) => y.joint - x.joint).slice(0, 2).map(y => y.year).sort();
    const groups = groupRelations(pr.cross);
    const good = groups.filter(r => r.tone === 'good' && !r.minor), bad = groups.filter(r => r.tone !== 'good' && !r.minor), minor = groups.filter(r => r.minor);
    const gWhere = r => r.where.length > 1 ? L(`${r.where.length} 处：${r.where.join('；')}`, `${r.where.length} places: ${r.where.join('; ')}`) : r.where[0];
    const names = { A: A.label, B: B.label };
    const relBtn = r => `<li><button type="button" data-rel="${groups.indexOf(r)}">${toneChip(r.tone, te(r.type))}<b>${esc(r.name)}</b>${r.where.length > 1 ? ` <span class="cnt">×${r.where.length}</span>` : ''}<br><small>${esc(gWhere(r))}</small><span class="rx">${esc(explainRelation(r, names))}</span></button></li>`;
    const opt = sel => list.map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}${L(`（${p.gender === 'F' ? '女' : '男'}）`, ` (${p.gender === 'F' ? 'F' : 'M'})`)}</option>`).join('');
    const capHint = L('<b>点任意一个字或一条连线</b><br>看它的五行、十神，以及两盘之间的关系。', '<b>Tap any character or line</b><br>to see its element, ten god and the relations between the two charts.');
    const SC = L('；', '; ');
    root.innerHTML = `
    <section class="band top"><div class="wrap">
      <header class="ph"><h1>${L('合婚', 'Match')}</h1><div class="actions"><button type="button" class="btn sm" id="copyPair">${L('复制给 Claude', 'Copy for Claude')}</button></div><p>${L(`${esc(A.label)} 和 ${esc(B.label)} 的两张命盘放在一起看。`, `${esc(A.label)} and ${esc(B.label)}: the two charts side by side.`)}</p></header>
      <div class="pickers"><label>${L('甲方', 'Person A')}<select id="pa">${opt(a)}</select></label><span>×</span><label>${L('乙方', 'Person B')}<select id="pb">${opt(b)}</select></label></div>
      <div class="hero">
        <div class="paper">${pairDiagramHtml(A, B, S())}<div class="cap" id="capPair" aria-live="polite">${capHint}</div></div>
        <div class="scorecol">
          <div class="score">${pr.total}<small> / 10</small></div>
          <p class="kl">${L('合婚评分（启发式，公式见', 'Match score (heuristic; formula in ')}${ruleLink('H-pair')}${L('）', ')')}${A.chart.hourKnown && B.chart.hourKnown ? '' : L(' · 有人时辰未知', ' · a birth hour is unknown')}</p>
          <ul class="crit">${pr.parts.map(x => `<li><div class="crow"><b>${esc(x.name)}</b><span>${x.score}</span></div><div class="cbar"><span style="width:${x.score * 10}%"></span></div><small>${esc(x.detail)}</small></li>`).join('')}</ul>
          <p class="kl">${L('两人同时走强的年份：', 'Years strong for both: ')}<b>${bestYears.join(L('、', ', '))}</b></p>
        </div>
      </div>
    </div></section>
    <section class="band" id="s-rel"><div class="wrap">
      <h2>${L(`两盘之间：${good.length} 种加分关系，${bad.length} 种要注意`, `Between the charts: ${good.length} helpful relations, ${bad.length} to watch`)}</h2>
      <p class="sub">${L('点一条，上方命盘会把相关的字框出来、连线加粗。', 'Tap one to outline its characters and thicken its line in the charts above. ')}<button type="button" class="linkbtn" id="toDiagram">${L('回到命盘查看', 'Back to the charts')}</button></p>
      <div class="grid2">
        <div><h3>${L('加分的关系', 'Helpful')}</h3><ul class="rels btns">${good.map(relBtn).join('') || `<li class="muted">${L('没有', 'None')}</li>`}</ul></div>
        <div><h3>${L('要注意的关系', 'To watch')}</h3><ul class="rels btns">${bad.map(relBtn).join('') || `<li class="muted">${L('没有', 'None')}</li>`}</ul>
        ${minor.length ? `<details><summary>${L(`较弱的关系（${minor.length}）`, `Weaker relations (${minor.length})`)}</summary><ul class="rels">${minor.map(r => `<li>${toneChip(r.tone, te(r.type))}${esc(r.name)} <small>${esc(gWhere(r))}</small><span class="rx">${esc(explainRelation(r, names))}</span></li>`).join('')}</ul></details>` : ''}</div>
      </div>
    </div></section>
    <section class="band alt"><div class="wrap">
      <h2>${L('五行交换：谁给谁什么', 'Element exchange: who gives what')}</h2>
      <p class="sub">${L('看每个五行对两人各是什么角色，以及谁的命局里多。占比是这个五行在各自命局里的加权份量。', "What each element means for each of you, and whose chart has more of it. The share is the element's weighted amount in each chart.")}</p>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>${L('五行', 'Element')}</th><th>${esc(A.label)}</th><th>${esc(B.label)}</th><th>${L('结论', 'Verdict')}</th></tr></thead><tbody>
      ${pr.exchange.map(e => `<tr><td data-l="${L('五行', 'Element')}"><span><b class="${WX_KEY[e.wx]}">${e.name}</b></span></td><td data-l="${esc(A.label)}"><span>${esc(e.A.role)} · ${Math.round(e.A.share * 100)}%</span></td><td data-l="${esc(B.label)}"><span>${esc(e.B.role)} · ${Math.round(e.B.share * 100)}%</span></td><td data-l="${L('结论', 'Verdict')}"><span>${toneChip(e.tone, { good: '✓', mid: '△', bad: '✕' }[e.tone])} ${esc(e.verdict)}</span></td></tr>`).join('')}
      </tbody></table></div>
      ${pr.notes.length ? `<ul class="plain notes">${pr.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <p class="note">${L(`民俗参考（不计分）：生肖${esc(pr.zodiac.a)}与${esc(pr.zodiac.b)}${pr.zodiac.rel.length ? '：' + esc(pr.zodiac.rel.join('、')) : '：无合无冲'}；年命纳音 ${esc(pr.nayin.a)} 与 ${esc(pr.nayin.b)}，${esc(pr.nayin.rel)}。`,
        `Folk references (not scored): zodiac ${esc(zodiacName(pr.zodiac.a))} and ${esc(zodiacName(pr.zodiac.b))}${pr.zodiac.rel.length ? ': ' + esc(pr.zodiac.rel.map(tn).join(', ')) : ': no harmony or clash'}; year Nayin ${esc(tn(pr.nayin.a))} and ${esc(tn(pr.nayin.b))}, ${esc(pr.nayin.rel)}.`)}</p>
    </div></section>
    <section class="band" id="s-years"><div class="wrap">
      <h2>${L(`联合流年：${bestYears.join(' 和 ')} 两人的感情运最同步`, `Years for both: love luck lines up best in ${bestYears.join(' and ')}`)}</h2>
      <p class="sub">${L('"联合分"取两人中较弱的一方为主，有人夫妻宫被冲害会扣分。', 'The joint score leans on the weaker of the two, and drops when either spouse palace is clashed or harmed. ')}${ruleLink('H-timing')}</p>
      ${dayunBand([{ label: A.label.slice(0, isEn() ? 8 : 4), list: A.chart.dayun }, { label: B.label.slice(0, isEn() ? 8 : 4), list: B.chart.dayun }], { from: THIS_YEAR - 6, to: THIS_YEAR + 16, today: THIS_YEAR + 0.9, windows: bestYears.map(y => [y, y + 1]) })}
      <div class="scroll"><table class="tbl stack"><thead><tr><th>${L('年份', 'Year')}</th><th>${L('流年', 'Pillar')}</th><th>${esc(A.label)}</th><th>${esc(B.label)}</th><th class="num">${L('联合', 'Joint')}</th></tr></thead><tbody>
      ${years.map(y => `<tr class="${bestYears.includes(y.year) ? 'hl' : ''}"><td data-l="${L('年份', 'Year')}"><span>${y.year}</span></td><td data-l="${L('流年', 'Pillar')}"><span class="gz"><b class="${wxClass(y.gz[0])}">${y.gz[0]}</b><b class="${wxClass(y.gz[1])}">${y.gz[1]}</b></span></td><td data-l="${esc(A.label)}"><span>${rateChip(y.a.romance.label, L('情', 'Love '))}${rateChip(y.a.fortune.label, L('运', 'Fortune '))}<small class="rsn">${esc(topReason(y.a))}</small></span></td><td data-l="${esc(B.label)}"><span>${rateChip(y.b.romance.label, L('情', 'Love '))}${rateChip(y.b.fortune.label, L('运', 'Fortune '))}<small class="rsn">${esc(topReason(y.b))}</small></span></td><td data-l="${L('联合', 'Joint')}" class="num"><span><b>${y.joint}</b></span></td></tr>`).join('')}
      </tbody></table></div>
    </div></section>
    <section class="band alt" id="s-plan"><div class="wrap">
      <h2>${L('行动月历', 'Action calendar')}</h2>
      <p class="sub">${L('流月按节气换月，日期是交节当天。把各阶段排在联合分最高、且没有人夫妻宫受冲害的月份，阶段之间留出间隔。结婚会避开农历七月（可在设置里关掉）。', "Months change at the solar terms (节气); each date is the day a new month begins. Each stage goes in the month with the highest joint score where neither spouse palace is clashed or harmed, with gaps between stages. Weddings avoid the lunar 7th month (you can turn this off in Settings).")}</p>
      <div class="rangebar"><label>${L('你们现在处于', 'Where you are now')}<select id="stage">${STAGES.map(s => `<option value="${s.key}" ${s.key === stage ? 'selected' : ''}>${s.key === 'warm' ? L(`${s.name}（还没在一起）`, `${s.name} (not together yet)`) : L(`${s.name}之前`, `before: ${s.name}`)}</option>`).join('')}</select></label></div>
      <ol class="plan">${plan.map(x => `<li><b>${esc(x.stage.name)}</b><span class="nowrap">${L(`${x.month.startYear}.${md(x.month)}`, `${md(x.month)} ${x.month.startYear}`)}</span><span>${L(`${esc(x.month.gz)}月`, `${esc(x.month.gz)} month`)}</span></li>`).join('')}</ol>
      <ul class="months-list">${months.map(m => { const st = planAt(m), yj = yiJi(m, st); return `<li class="${st ? 'star' : ''}"><div class="md"><span class="nowrap">${md(m)}</span><small>${m.startYear}</small></div><div><div class="mg"><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b>${L('月', '')}${st ? `<span class="chip star">${esc(st.stage.name)}</span>` : ''}${m.ghost ? `<span class="chip mid">${L('农历七月', 'Lunar 7th month')}</span>` : ''}<span class="jt">${L('联合', 'Joint')} ${m.joint}</span></div>
        <div class="mrow">${rateChip(m.a.romance.label, A.label.slice(0, isEn() ? 8 : 2) + ' ')}<small>${esc(topReason(m.a, 'r'))}</small></div>
        <div class="mrow">${rateChip(m.b.romance.label, B.label.slice(0, isEn() ? 8 : 2) + ' ')}<small>${esc(topReason(m.b, 'r'))}</small></div>
        <div class="yj"><span class="y"><b>${L('宜', 'Do')}</b>${esc(yj.yi)}</span><span class="j"><b>${L('忌', 'Avoid')}</b>${esc(yj.ji)}</span></div></div></li>`; }).join('')}</ul>
    </div></section>`;
    const charOf = k => { const [o] = k.split('-'); return charInfo(o === 'A' ? A : B, k); };
    const diag = mountPairDiagram(root, pr.cross, ev => {
      const cap = $('#capPair', root);
      if (ev.reset) cap.innerHTML = capHint;
      else if (ev.key) cap.innerHTML = `<b>${esc(ev.key[0] === 'A' ? A.label : B.label)}</b> · ` + charOf(ev.key);
      else if (ev.rel) cap.innerHTML = `<b>${esc(ev.rel.name)}</b> ${toneChip(ev.rel.tone, te(ev.rel.type))}<br>${esc(ev.rel.where ? gWhere(ev.rel) : relWhere(ev.rel))}　${ruleLink(ev.rel.rule)}<p>${esc(explainRelation(ev.rel, names))}</p>`;
    });
    ctx.cleanup = () => diag.disconnect && diag.disconnect();
    $$('[data-rel]', root).forEach(btn => btn.addEventListener('click', () => {
      const top = btn.getBoundingClientRect().top;
      $$('[data-rel]', root).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      diag.setRel(groups[+btn.dataset.rel]);
      const moved = btn.getBoundingClientRect().top - top; // the caption above may have grown
      if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
    }));
    $('#toDiagram', root).addEventListener('click', () => $('#pair', root).scrollIntoView({ behavior: 'smooth', block: 'center' }));
    $('#pa', root).addEventListener('change', e => { store.ui.pairA = e.target.value; if (store.ui.pairB === e.target.value) delete store.ui.pairB; store.saveUi(); ctx.rerender(); });
    $('#pb', root).addEventListener('change', e => { store.ui.pairB = e.target.value; store.saveUi(); ctx.rerender(); });
    $('#stage', root).addEventListener('change', e => { store.ui.pairStage = e.target.value; store.saveUi(); ctx.rerender(); });
    store.ui.pairA = a; store.ui.pairB = b; store.saveUi();
    $('#copyPair', root).addEventListener('click', e => copyText(pairPrompt(A, B, pr, years), e.currentTarget));
  }, root);
}
const relWhere = r => r.items.map(i => i.label || '').filter(Boolean).join(' · ');
const topReason = (x, dim) => {
  const rs = x.reasons.filter(r => (dim ? r.dim === dim : r.dim === 'f' || r.dim === 'r') && r.delta).sort((p, q) => Math.abs(q.delta) - Math.abs(p.delta));
  return rs.slice(0, 2).map(r => r.text).join(L('；', '; '));
};

// ============ 学习 ============
export function renderLearn(root) {
  let dm = store.ui.learnDm || '癸';
  const meaning = isEn() ? GOD_MEANING_EN : GOD_MEANING;
  root.innerHTML = `
  <section class="band"><div class="wrap">
    <header class="ph"><h1>${L('学习', 'Learn')}</h1><p>${L('练习工具：先自己推一遍，再看答案。', 'Practice tools: work it out yourself first, then check.')}</p></header>
    <p class="sub">${L(`每条规则的出处见 <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a>。`, `Sources for every rule are in <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a> (Chinese).`)}</p>
    <div class="grid2">
      <div class="card"><h3>${L('十神速查', 'Ten gods lookup 十神')}</h3><p class="note">${L('选一个日主，看其他天干、地支（取本气）对它是什么十神。', 'Pick a Day Master to see what ten god every stem and branch (by its main qi) is to it.')}</p>
        <div class="dmpick" id="dmpick"></div><div class="tgs" id="tgsS"></div><div class="tgs" id="tgsB"></div>
        <ul class="tgm">${Object.entries(meaning).map(([k, v]) => `<li><b>${esc(tn(k))}</b>${esc(v)}</li>`).join('')}</ul></div>
      <div class="card"><h3>${L('地支关系查询', 'Branch relations')}</h3><p class="note">${L('选两个或三个地支，看合、冲、刑、害、破、暗合、三合、三会。', 'Pick two or three branches to see harmonies, clashes, punishments, harms, destructions, hidden harmonies, three harmonies and directional combos.')}</p>
        <div class="sel"><select id="z1">${ZHI.map((z, i) => `<option value="${z}" ${i === 7 ? 'selected' : ''}>${esc(charName(z))}</option>`).join('')}</select><span>×</span><select id="z2">${ZHI.map((z, i) => `<option value="${z}" ${i === 0 ? 'selected' : ''}>${esc(charName(z))}</option>`).join('')}</select><span>×</span><select id="z3"><option value="">${L('（可选）', '(optional)')}</option>${ZHI.map(z => `<option value="${z}">${esc(charName(z))}</option>`).join('')}</select></div>
        <div class="learn-wheel" id="lwheel"></div>
        <ul class="relout" id="zout"></ul>
        <h3 style="margin-top:20px">${L('天干关系查询', 'Stem relations')}</h3>
        <div class="sel"><select id="g1">${GAN.map((g, i) => `<option value="${g}" ${i === 3 ? 'selected' : ''}>${esc(charName(g))}</option>`).join('')}</select><span>×</span><select id="g2">${GAN.map((g, i) => `<option value="${g}" ${i === 8 ? 'selected' : ''}>${esc(charName(g))}</option>`).join('')}</select></div>
        <ul class="relout" id="gout"></ul></div>
    </div>
  </div></section>
  <section class="band alt"><div class="wrap"><h2>${L('术语', 'Glossary')}</h2><div class="terms">${terms().map(t => `<div><b>${esc(t[0])}</b>${esc(t[1])}</div>`).join('')}</div></div></section>`;
  const drawTg = () => {
    $('#dmpick', root).innerHTML = GAN.map(g => `<button type="button" class="${wxClass(g)}" aria-pressed="${g === dm}" data-dm="${g}">${g}</button>`).join('');
    $('#tgsS', root).innerHTML = GAN.map(g => `<div><b class="${wxClass(g)}">${g}</b>${esc(te(g === dm ? '日主' : tenGod(dm, g)))}</div>`).join('');
    $('#tgsB', root).innerHTML = ZHI.map(z => `<div><b class="${wxClass(z)}">${z}</b>${esc(te(tenGodZhi(dm, z)))}</div>`).join('');
  };
  $('#dmpick', root).addEventListener('click', e => { const b = e.target.closest('[data-dm]'); if (!b) return; dm = b.dataset.dm; store.ui.learnDm = dm; store.saveUi(); drawTg(); });
  drawTg();
  const drawZ = () => {
    const cs = [$('#z1', root).value, $('#z2', root).value, $('#z3', root).value].filter(Boolean);
    const items = cs.map((c, i) => ({ key: 'z' + i, char: c, part: 'zhi', owner: 'A', col: 'ymd'[i], label: c }));
    const rs = sortRelations(findRelations(items, 'internal', S()));
    lw.setNatal(cs.map((z, i) => ({ zhi: z, labels: [String(i + 1)] })).filter((p, i, a) => a.findIndex(q => q.zhi === p.zhi) === i), rs.filter(r => r.kind === 'zhi').map(toWheelRel));
    $('#zout', root).innerHTML = rs.length ? rs.map(r => `<li>${toneChip(r.tone, te(r.type))}${esc(r.name)} ${ruleLink(r.rule)}</li>`).join('') : `<li class="muted">${L('没有明显的合冲刑害', 'No clear harmony, clash, punishment or harm')}</li>`;
  };
  const lw = createWheel($('#lwheel', root), { title: L('所选地支在地支盘上的位置', 'Where the chosen branches sit on the branch wheel') });
  ['#z1', '#z2', '#z3'].forEach(id => $(id, root).addEventListener('change', drawZ));
  drawZ();
  const drawG = () => {
    const a = $('#g1', root).value, b = $('#g2', root).value, out = [];
    const he = GAN_HE.find(h => (h[0] === a && h[1] === b) || (h[0] === b && h[1] === a));
    if (he) out.push(['good', L('五合', 'Combination 五合'), L(`${a}${b}合，可化${WX[he[2]]}。在命盘里要同时满足三条才化：两干相邻、${WX[he[2]]}得月令、没有别的天干克${WX[he[2]]}；争合、妒合一律不化。不相邻只算遥合，力量弱。`, `${a} and ${b} combine and can transform to ${wxName(he[2])}. In a chart it takes all three: the two stems side by side, ${wxName(he[2])} holding the month, and no other stem controlling ${wxName(he[2])}. Contested combinations never transform. Stems that are not side by side are only a weak distant combination (遥合).`), 'R-gan-he']);
    if (pairHas(GAN_CHONG, a, b)) out.push(['bad', L('相冲', 'Clash 相冲'), L(`${a}${b}冲`, `${a} and ${b} clash`), 'R-gan-chong']);
    const ea = ganWx(a), eb = ganWx(b);
    if (a !== b) {
      if (sheng(ea, eb)) out.push(['good', L('相生', 'Support 相生'), L(`${a}生${b}`, `${a} supports ${b}`), 'R-base-wuxing']);
      if (sheng(eb, ea)) out.push(['good', L('相生', 'Support 相生'), L(`${b}生${a}`, `${b} supports ${a}`), 'R-base-wuxing']);
      if (ke(ea, eb)) out.push(['mid', L('相克', 'Control 相克'), L(`${a}克${b}`, `${a} controls ${b}`), 'R-base-wuxing']);
      if (ke(eb, ea)) out.push(['mid', L('相克', 'Control 相克'), L(`${b}克${a}`, `${b} controls ${a}`), 'R-base-wuxing']);
    } else out.push(['mid', L('比和', 'Same 比和'), L('同一个天干', 'the same stem'), 'R-base-wuxing']);
    out.push(['mid', L('十神', 'Ten gods'), L(`以${a}为日主，${b}是${tenGod(a, b) || '日主'}；以${b}为日主，${a}是${tenGod(b, a) || '日主'}`, `With ${a} as Day Master, ${b} is ${tn(tenGod(a, b) || '日主')}; with ${b} as Day Master, ${a} is ${tn(tenGod(b, a) || '日主')}`), 'R-base-shishen']);
    $('#gout', root).innerHTML = out.map(o => `<li>${toneChip(o[0], o[1])}${esc(o[2])} ${ruleLink(o[3])}</li>`).join('');
  };
  ['#g1', '#g2'].forEach(id => $(id, root).addEventListener('change', drawG));
  drawG();
}

const TERMS = [
  ['日主', '日柱的天干，代表本人。', 'Day Master 日主', 'The stem of the day pillar. It stands for the person.'],
  ['身强身弱', '日主得到的帮扶（印、比劫）多不多。本应用用加权打分估算，公式公开。', 'Strong or weak 身强身弱', 'How much support (Resource 印, Companions 比劫) the Day Master gets. This app estimates it with an open, weighted score.'],
  ['用神', '命局最需要的五行。身弱取印、比劫；身强取食伤、财、官杀；冬夏另看调候。', 'Useful element 用神', 'The element the chart needs most. A weak Day Master takes Resource and Companions; a strong one takes Output, Wealth and Power; winter and summer births also weigh climate balance (调候).'],
  ['十神', '以日主为中心，其他字与它的生克、阴阳关系，共十种。', 'Ten gods 十神', 'The ten kinds of relationship every other character has with the Day Master, by element (support or control) and yin/yang.'],
  ['配偶星', '男命看财星（正财是妻，偏财是异性缘）；女命看官杀（正官是丈夫，七杀是情人或丈夫）。', 'Spouse star 配偶星', "For a man, the Wealth stars (Direct Wealth is the wife, Indirect Wealth romantic luck); for a woman, the Power stars (Direct Officer is the husband, Seven Killings a lover or husband)."],
  ['夫妻宫', '日支。被合，感情易动、易成；被冲、害、刑，易有变动或摩擦。', 'Spouse palace 夫妻宫', 'The day branch. When it is combined, love moves and comes together easily; when clashed, harmed or punished, there is change or friction.'],
  ['六合 · 三合 · 三会', '都代表吸引、牵绊。三会力量最强，三合次之，六合偏亲近。三合缺一字时，含中间"旺"字的叫半合，不含的叫拱合。', 'Six Harmony 六合 · Three Harmony 三合 · Directional 三会', 'All mean attraction and bonds. Directional combos are strongest, then Three Harmony; Six Harmony is the most intimate. A Three Harmony missing one branch is a Half Harmony 半合 if it keeps the middle "peak" branch, and an Arched Harmony 拱合 if not.'],
  ['冲 · 害 · 刑 · 破', '冲是正面对撞、带来变动；害是暗里别扭；刑是摩擦；破力量最小。', 'Clash 冲 · Harm 害 · Punishment 刑 · Destruction 破', 'A clash is a head-on collision that brings change; harm is hidden awkwardness; punishment is friction; destruction is the weakest.'],
  ['暗合', '两个地支的藏干相合，例如寅中甲与丑中己。表面看不出来的牵连。', 'Hidden Harmony 暗合', 'The hidden stems of two branches combine, e.g. 甲 inside 寅 with 己 inside 丑. A bond you cannot see on the surface.'],
  ['伏吟 · 反吟', '伏吟：运岁与原局干支相同，事情被重复引动。反吟：天干相克、地支相冲（天克地冲）。', 'Fu Yin 伏吟 · Fan Yin 反吟', 'Fu Yin: a luck pillar or year repeats a pillar of the chart, so matters are stirred again. Fan Yin: the stems control each other and the branches clash (天克地冲).'],
  ['五合 · 遥合', '天干相合。相邻的才算合；隔着别的字只算遥合，力量弱。要化，还得化神得月令、不被克，而且不是争合。', 'Combination 五合 · distant 遥合', 'Two stems combine. Only stems side by side truly combine; with another stem between them it is a weak distant combination. To transform, the new element must also hold the month, not be controlled, and the combination must not be contested.'],
  ['争合 · 妒合', '两个相同的天干去合同一个天干，合而不专，一律不化。男命比劫合财，常见"朋友区"或竞争者。', 'Contested combination 争合 · 妒合', 'Two identical stems try to combine with the same stem, so the bond is divided and never transforms. When Companions combine a man\'s Wealth star, think "friend zone" or a rival.'],
  ['太岁', '流年地支与自己年支的关系：值太岁（相同）、冲、刑、害、破。', 'Tai Sui 太岁', "How the year's branch relates to your own year branch: the same (值太岁), clash, punishment, harm or destruction."],
  ['真太阳时', '按出生地经度和均时差修正钟表时间。时柱、日柱用真太阳时；年柱、月柱看节气交接的时刻。', 'True solar time 真太阳时', 'Clock time corrected for the birthplace longitude and the equation of time. The hour and day pillars use it; the year and month pillars follow the exact moment of the solar terms.'],
  ['大运 · 流年 · 流月', '大运十年一换；流年一年一换（以立春为界）；流月按节气换（立春、惊蛰……），不是农历初一。', 'Luck pillar 大运 · Year 流年 · Month 流月', 'Luck pillars change every ten years; years change at 立春 (start of spring); months change at the solar terms (立春, 惊蛰…), not at the lunar new moon.'],
];
const terms = () => TERMS.map(t => (isEn() ? [t[2], t[3]] : [t[0], t[1]]));

// ============ 设置 ============
export function renderSettings(root, ctx) {
  const s = S();
  const opt = (id, cur, list) => `<select id="${id}">${list.map(([v, zh, en]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(L(zh, en))}</option>`).join('')}</select>`;
  const lang = getLang(), theme = store.theme;
  root.innerHTML = `<section class="band"><div class="wrap">
    <header class="ph"><h1>${L('设置', 'Settings')}</h1><p>${L('语言、外观、流派选择与参数。', 'Language, appearance, school variants and options.')}</p></header>
    <div class="card langcard" role="radiogroup" aria-labelledby="langlab"><h3 id="langlab">语言 · Language</h3>
      <div class="segbtns">
        <button type="button" class="seg-l" role="radio" aria-checked="${lang === 'zh'}" data-lang="zh" lang="zh-CN">中文</button>
        <button type="button" class="seg-l" role="radio" aria-checked="${lang === 'en'}" data-lang="en" lang="en">English</button></div>
      <p class="note">${L('切换后整个应用都会换成所选语言。英文模式下，八字术语会同时显示中文。', 'The whole app switches at once. In English, Bazi terms are shown with their Chinese.')}</p></div>
    <div class="card langcard" role="radiogroup" aria-labelledby="themelab"><h3 id="themelab">${L('外观', 'Appearance')}</h3>
      <div class="segbtns">${[['system', '跟随系统', 'System'], ['light', '浅色', 'Light'], ['dark', '深色', 'Dark']].map(([v, zh, en]) =>
        `<button type="button" class="seg-l" role="radio" aria-checked="${theme === v}" data-theme-pick="${v}">${L(zh, en)}</button>`).join('')}</div>
      <p class="note">${L('跟随系统：设备换深浅色时，应用一起换。', 'System: the app follows your phone or computer when it switches between light and dark.')}</p></div>
    <p class="sub">${L(`各家说法不一的地方，都放在这里让你选。每一项的出处见 <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a>。默认值取有两个以上出处支持的说法；与常见排盘网站不同的地方，在 RULES.md 里有说明。`,
      `Where schools disagree, you choose here. The sources for each option are in <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a> (Chinese). Defaults follow the reading backed by at least two sources; where they differ from common charting sites, RULES.md says why.`)}</p>
    <form class="card form settings" id="sform">
      <label>${L('子时换日', 'Day change at 子 hour')}${opt('ziHour', s.ziHour, [[1, '23:00 换日（晚子时算次日）', 'At 23:00 (late 子 hour counts as the next day)'], [2, '晚子时日柱仍按当天', 'Late 子 hour keeps the same day pillar']])}</label>
      <label>${L('十二长生', 'Twelve life stages 十二长生')}${opt('changShengSchool', s.changShengSchool, [['yangshun', '阳顺阴逆（乙长生在午）', 'Yang forward, yin backward (乙 born at 午)'], ['tongsheng', '阴阳同生同死', 'Yin and yang share one cycle']])}</label>
      <label>${L('午未合', '午未 harmony')}${opt('wuweiHe', s.wuweiHe, [['none', '只合不化（日月合，《渊海子平》）', 'Combine without transforming (《渊海子平》)'], ['huo', '化火', 'Transforms to Fire'], ['tu', '化土', 'Transforms to Earth']])}</label>
      <label>${L('暗合范围', 'Hidden harmony pairs')}${opt('anheList', s.anheList, [['common', '常见三组：寅丑、午亥、卯申', 'The common three: 寅丑, 午亥, 卯申'], ['extended', '扩展：另加子巳、子戌、巳酉、寅未', 'Extended: also 子巳, 子戌, 巳酉, 寅未']])}</label>
      <label>${L('天乙贵人', 'Nobleman 天乙贵人')}${opt('tianyiSchool', s.tianyiSchool, [['common', '甲戊庚牛羊，六辛逢马虎', '甲戊庚 → 丑未, 辛 → 寅午'], ['gengxin', '甲戊兼牛羊，庚辛逢马虎', '甲戊 → 丑未, 庚辛 → 寅午']])}</label>
      <label>${L('阴干羊刃', 'Goat Blade for yin stems')}${opt('yangrenSchool', s.yangrenSchool, [['luqian', '禄前一辰（乙辰 丁己未 辛戌 癸丑；《渊海子平》《三命通会》）', 'One branch after the Prosperity branch (乙辰 丁己未 辛戌 癸丑; 《渊海子平》《三命通会》)'], ['diwang', '帝旺位（乙寅 丁己巳 辛申 癸亥；现代部分书籍）', 'At the Peak stage (乙寅 丁己巳 辛申 癸亥; some modern books)'], ['yangonly', '只有阳干有羊刃（《三命通会》引《子平》）', 'Yang stems only (《三命通会》 quoting 《子平》)']])}</label>
      <fieldset class="checks"><legend>${L('驿马、桃花、亡神、劫煞的起法', 'Count Travelling Horse, Peach Blossom, Lost Spirit, Robbery Star from')}</legend>
        <label class="inline"><input type="checkbox" id="fromYear" ${s.branchShenshaFrom.includes('year') ? 'checked' : ''}>${L('从年支起', 'the year branch')}</label>
        <label class="inline"><input type="checkbox" id="fromDay" ${s.branchShenshaFrom.includes('day') ? 'checked' : ''}>${L('从日支起', 'the day branch')}</label></fieldset>
      <label class="inline"><input type="checkbox" id="yincuoAllPillars" ${s.yincuoAllPillars ? 'checked' : ''}>${L('阴错阳差查所有柱（默认只查日柱）', 'Check Yin-Yang Mismatch on every pillar (default: day pillar only)')}</label>
      <label class="inline"><input type="checkbox" id="showUnverified" ${s.showUnverified ? 'checked' : ''}>${L('显示来源不足两个的神煞（十灵、天医）', 'Show stars with fewer than two sources (十灵, 天医)')}</label>
      <label class="inline"><input type="checkbox" id="trueSolarTime" ${s.trueSolarTime ? 'checked' : ''}>${L('使用真太阳时（填了经度时）', 'Use true solar time (when a longitude is given)')}</label>
      <label>${L('起运算法', 'Luck pillar start')}${opt('yunSect', s.yunSect, [[1, '三天折一年（按天）', '3 days = 1 year (by day)'], [2, '按分钟精确计算', 'Exact, to the minute']])}</label>
      <label>${L('流年表长度', 'Years in the year table')}<input type="number" id="yearsAhead" min="5" max="30" value="${s.yearsAhead}"></label>
      <label>${L('合婚月历长度（月）', 'Months in the match calendar')}<input type="number" id="monthsAhead" min="12" max="48" value="${s.monthsAhead}"></label>
      <label class="inline"><input type="checkbox" id="avoidGhostMonth" ${s.avoidGhostMonth ? 'checked' : ''}>${L('结婚避开农历七月', 'Avoid the lunar 7th month for weddings')}</label>
      <div class="actions"><button type="submit" class="btn">${L('保存设置', 'Save settings')}</button><button type="button" class="btn ghost" id="sreset">${L('恢复默认', 'Reset to defaults')}</button><span id="smsg" class="muted"></span></div>
    </form>
    <div class="card about"><h3>${L('关于', 'About')}</h3><p>${L('排盘历法用 <a href="https://github.com/6tail/lunar-javascript" target="_blank" rel="noopener">lunar-javascript</a>（MIT）。强弱、用神和各项评分是公开的启发式规则，不是古籍原文，仅供学习参考。八字合婚只是传统参考，实际相处更重要。',
      'The calendar uses <a href="https://github.com/6tail/lunar-javascript" target="_blank" rel="noopener">lunar-javascript</a> (MIT). Strength, useful elements and all scores are open heuristic rules, not quotations from the classics, and are for learning only. Bazi matching is a traditional reference; how you actually get along matters more.')}</p></div>
  </div></section>`;
  $$('[data-lang]', root).forEach(b => b.addEventListener('click', () => { if (b.dataset.lang !== getLang()) ctx.setLang(b.dataset.lang); }));
  $$('[data-theme-pick]', root).forEach(b => b.addEventListener('click', () => { if (b.dataset.themePick !== store.theme) ctx.setTheme(b.dataset.themePick); }));
  $('#sform', root).addEventListener('submit', e => {
    e.preventDefault();
    const g = id => $('#' + id, root);
    const from = [g('fromYear').checked && 'year', g('fromDay').checked && 'day'].filter(Boolean);
    Object.assign(store.settings, {
      ziHour: +g('ziHour').value, changShengSchool: g('changShengSchool').value, wuweiHe: g('wuweiHe').value, anheList: g('anheList').value,
      tianyiSchool: g('tianyiSchool').value, yangrenSchool: g('yangrenSchool').value, branchShenshaFrom: from.length ? from : ['day'],
      yincuoAllPillars: g('yincuoAllPillars').checked, showUnverified: g('showUnverified').checked, trueSolarTime: g('trueSolarTime').checked,
      yunSect: +g('yunSect').value, yearsAhead: Math.max(5, Math.min(30, +g('yearsAhead').value || 10)), monthsAhead: Math.max(12, Math.min(48, +g('monthsAhead').value || 36)),
      avoidGhostMonth: g('avoidGhostMonth').checked,
    });
    store.saveSettings();
    $('#smsg', root).textContent = L('已保存', 'Saved');
  });
  $('#sreset', root).addEventListener('click', () => { store.resetSettings(); ctx.rerender(); });
}
export { DEFAULT_SETTINGS };
