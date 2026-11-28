// All screens. Each render(root, ctx) fills root and wires its own events.
import { buildChart, lunarToSolar, dayunAt } from '../core/calendar.js';
import { analyzePerson, yearTable, monthTable, ratePeriod } from '../core/personal.js';
import { pairAnalysis } from '../core/match.js';
import { jointYears, jointMonths, timingScore, stagePlan, yiJi, STAGES } from '../core/timing.js';
import { personalPrompt, pairPrompt } from '../core/prompt.js';
import { findRelations, sortRelations } from '../core/relations.js';
import { GAN, ZHI, WX, WX_KEY, tenGod, tenGodZhi, GOD_MEANING, HIDDEN, wxOf, GAN_HE, GAN_CHONG, pairHas, ganWx, sheng, ke, nayin } from '../core/tables.js';
import { DEFAULT_SETTINGS } from '../core/config.js';
import { summarize } from '../core/summary.js';
import { explainRelation } from '../core/explain.js';
import { mountExplorer } from './explorer.js';
import { createWheel, toWheelRel } from './wheel.js';
import { openSheet, shareProfiles, importSheet, ICON } from './sheet.js';
import { store, newId, sanitize, CITIES, SAMPLES } from './store.js';
import { esc, $, $$, wxClass, ruleLink, RULES_URL, toneChip, rateChip, pillarGrid, pillarCards, charInfo, elementBars, dayunBand, pairDiagramHtml, mountPairDiagram, copyText, COLNAME, groupRelations } from './components.js';

const THIS_YEAR = new Date().getFullYear();
const S = () => store.settings;
const analyze = p => { const A = analyzePerson(buildChart(p, S()), S()); A.label = p.name; A.profile = p; return A; };
const pillarsMini = A => ['y', 'm', 'd', 'h'].map(k => A.chart.pillars[k] ? `<span class="${wxClass(A.chart.pillars[k].gan)}">${A.chart.pillars[k].gan}</span><span class="${wxClass(A.chart.pillars[k].zhi)}">${A.chart.pillars[k].zhi}</span>` : '<span class="muted">??</span>').join('<i></i>');
const fmtPlace = p => p.place?.name ? `${esc(p.place.name)}${p.place.lon !== '' ? `（${p.place.lon}°）` : ''}` : (p.place?.lon !== '' && p.place?.lon != null ? `${p.place.lon}°` : '未填出生地');
const ymd = (y, m, d) => `${y}.${m}.${d}`;
const md = m => `${m.startMonth}/${m.startDay}`;
const safe = (fn, root) => { try { return fn(); } catch (e) { root.innerHTML = `<section class="band"><div class="wrap"><h2>出错了</h2><p>${esc(e.message)}</p><p><a href="#profiles">返回档案</a></p></div></section>`; console.error(e); return null; } };

// ============ 档案 ============
export function renderProfiles(root, ctx) {
  const list = store.profiles;
  const editing = ctx.editId ? store.get(ctx.editId) : null;
  root.innerHTML = `
  <section class="page">
    <header class="ph"><h1>命盘</h1>
      <div class="actions"><button type="button" class="btn" id="newBtn">新建档案</button></div>
      <p>档案只存在这台设备上。换手机、换电脑，用"分享到其他设备"扫码就能带过去。</p></header>
    <div id="formWrap"></div>
    <ul class="plist" id="cards">${list.length ? list.map(p => {
      let A = null; try { A = analyze(p); } catch { /* bad date */ }
      const dm = A?.chart.dm;
      return `<li class="prow">
        <a class="prow-main" href="#p-${esc(p.id)}">
          <span class="avatar ${dm ? wxClass(dm) : ''}" aria-hidden="true">${dm ? esc(dm) : '?'}</span>
          <span class="prow-text"><b>${esc(p.name)}</b>
            <span class="mini">${A ? pillarsMini(A) : '<span class="muted">日期有误</span>'}</span>
            <small>${p.gender === 'F' ? '女' : '男'}　${p.calendar === 'lunar' ? '农历 ' : ''}${esc(p.date)}${p.leap ? '（闰）' : ''}　${p.time ? esc(p.time) : '时辰未知'}　${fmtPlace(p)}</small></span>
          <span class="chev">${ICON.chev}</span></a>
        <button type="button" class="iconbtn" data-more="${esc(p.id)}" aria-label="${esc(p.name)} 的更多操作">${ICON.more}</button>
      </li>`;
    }).join('') : `<li class="welcome"><h2>先建一份自己的命盘</h2>
      <ol class="steps"><li><b>建档案</b>名字、出生日期、时间和地点，一分钟填完。</li><li><b>看今年和每一年</b>运势、事业、财富、感情各有评分，每条都写明理由。</li><li><b>合婚或分享</b>两份档案放在一起看，或者扫码带到另一台设备。</li></ol>
      <div class="actions"><button type="button" class="btn" id="startBtn">新建我的档案</button><button type="button" class="btn ghost" id="sampleBtn">先看示例</button></div></li>`}</ul>
    ${list.length >= 2 ? `<p class="next"><a class="btn ghost" href="#pair">选两份档案合婚</a></p>` : ''}
    <div class="io">
      ${list.length ? `<button type="button" class="btn ghost" id="shareAll">${ICON.share}分享全部到其他设备</button>` : ''}
      <button type="button" class="btn ghost" id="importBtn">${ICON.file}从其他设备导入</button>
    </div>
  </section>`;
  const openForm = p => renderForm($('#formWrap', root), p, ctx);
  if (editing) openForm(editing);
  $('#startBtn', root)?.addEventListener('click', () => { $('.welcome', root).remove(); openForm(null); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
  $('#newBtn', root).addEventListener('click', () => { openForm(null); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
  $('#sampleBtn', root)?.addEventListener('click', () => { SAMPLES.forEach(p => store.upsert(sanitize(p))); ctx.rerender(); });
  $('#shareAll', root)?.addEventListener('click', () => shareProfiles(store.profiles, `全部 ${store.profiles.length} 份档案`));
  $('#importBtn', root).addEventListener('click', () => importSheet(() => ctx.rerender()));
  $$('[data-more]', root).forEach(b => b.addEventListener('click', () => {
    const p = store.get(b.dataset.more);
    openSheet(p.name, `<div class="menu">
      <a class="menu-item" href="#p-${esc(p.id)}" data-close>${ICON.chev}看命盘</a>
      <button type="button" class="menu-item" id="mShare">${ICON.share}分享到其他设备</button>
      <button type="button" class="menu-item" id="mEdit">${ICON.edit}编辑</button>
      <button type="button" class="menu-item danger" id="mDel">${ICON.trash}删除</button></div>`, (d, close) => {
      d.querySelector('#mShare').addEventListener('click', () => { close(); shareProfiles([p], p.name); });
      d.querySelector('#mEdit').addEventListener('click', () => { close(); openForm(p); $('#formWrap', root).scrollIntoView({ behavior: 'smooth' }); });
      const del = d.querySelector('#mDel');
      del.addEventListener('click', () => {
        if (del.dataset.armed) { store.remove(p.id); close(); ctx.rerender(); return; }
        del.dataset.armed = '1'; del.lastChild.textContent = '再点一次，确认删除'; 
      });
    });
  }));
}

function renderForm(wrap, p, ctx) {
  const v = p ? sanitize(p) : { id: '', name: '', gender: 'M', calendar: 'solar', leap: false, date: '', time: '', place: { name: '', lon: '', tz: 8, dst: false }, note: '' };
  const [ly, lm, ld] = v.calendar === 'lunar' && v.date ? v.date.split('-').map(Number) : ['', '', ''];
  wrap.innerHTML = `<form class="card form" id="pform" novalidate>
    <h3>${p ? '编辑档案' : '新建档案'}</h3>
    <div class="stepbar" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <p class="stepnum" id="fstepnum" aria-live="polite"></p>
    <fieldset class="fs" data-step="1"><legend>这份档案是谁的？</legend><div class="grid-f">
      <label>名字<input id="f-name" maxlength="40" value="${esc(v.name)}" placeholder="例如：自己 / 对方的昵称" required></label>
      <div class="segf" role="radiogroup" aria-labelledby="lg-g"><span class="seglab" id="lg-g">性别</span><div class="segbtns">
        <label><input type="radio" name="g" value="M" ${v.gender !== 'F' ? 'checked' : ''}>男</label>
        <label><input type="radio" name="g" value="F" ${v.gender === 'F' ? 'checked' : ''}>女</label></div></div>
    </div></fieldset>
    <fieldset class="fs" data-step="2"><legend>哪天出生？</legend><div class="grid-f">
      <div class="segf" role="radiogroup" aria-labelledby="lg-c"><span class="seglab" id="lg-c">历法</span><div class="segbtns">
        <label><input type="radio" name="cal" value="solar" ${v.calendar !== 'lunar' ? 'checked' : ''}>公历</label>
        <label><input type="radio" name="cal" value="lunar" ${v.calendar === 'lunar' ? 'checked' : ''}>农历</label></div></div>
      <label class="solar-only">出生日期<input type="date" id="f-date" value="${v.calendar !== 'lunar' ? esc(v.date) : ''}" min="1900-01-01" max="2100-12-31"></label>
      <div class="lunar-only lunar-row"><label>农历年<input type="number" id="f-ly" value="${ly}" min="1900" max="2100" inputmode="numeric"></label><label>月<input type="number" id="f-lm" value="${lm}" min="1" max="12" inputmode="numeric"></label><label>日<input type="number" id="f-ld" value="${ld}" min="1" max="30" inputmode="numeric"></label><label class="inline"><input type="checkbox" id="f-leap" ${v.leap ? 'checked' : ''}>闰月</label></div>
    </div></fieldset>
    <fieldset class="fs" data-step="3"><legend>几点出生？</legend><div class="grid-f">
      <label>出生时间<input type="time" id="f-time" value="${esc(v.time)}"></label>
      <label class="inline"><input type="checkbox" id="f-unk" ${v.time ? '' : (p ? 'checked' : '')}>时辰未知</label>
    </div><p class="hint">不知道时辰也可以排，只是少了时柱。</p></fieldset>
    <fieldset class="fs" data-step="4"><legend>在哪里出生？</legend><div class="grid-f">
      <label>出生地<select id="f-city"><option value="">选择城市（用于真太阳时）</option>${CITIES.map(c => `<option value="${esc(c[0])}" ${v.place.name === c[0] ? 'selected' : ''}>${esc(c[0])}</option>`).join('')}<option value="__custom" ${v.place.name && !CITIES.some(c => c[0] === v.place.name) ? 'selected' : ''}>其他（手动填经度）</option></select></label>
      <label>经度（东经为正）<input type="number" id="f-lon" step="0.01" min="-180" max="180" value="${v.place.lon}" placeholder="例如 101.69"></label>
      <label>出生时的时区（UTC±）<input type="number" id="f-tz" step="0.5" min="-12" max="14" value="${v.place.tz}"></label>
      <label class="inline"><input type="checkbox" id="f-dst" ${v.place.dst ? 'checked' : ''}>出生时实行夏令时</label>
    </div>
    <p class="hint">时区要填<b>出生当时</b>的：例如马来西亚半岛 1982 年以前是 UTC+7.5，中国 1986–1991 年夏季有夏令时。</p></fieldset>
    <div class="preview" id="fprev" aria-live="polite"></div>
    <p class="formerr" id="ferr" role="alert"></p>
    <div class="actions"><button type="button" class="btn ghost" id="fback">上一步</button><button type="button" class="btn" id="fnext">下一步</button><button type="submit" class="btn" id="fsave">保存</button><button type="button" class="btn ghost" id="fcancel">取消</button></div>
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
    $('#fstepnum', f).textContent = `第 ${n} 步，共 4 步`;
    $('#ferr', f).textContent = '';
    $('.fs.cur input, .fs.cur select', f)?.focus({ preventScroll: true });
  };
  const stepOk = n => {
    if (n === 2 && !preview()) { $('#ferr', f).textContent = $('#ferr', f).textContent || '请先填好出生日期。'; return false; }
    if (n === 3 && !$('#f-unk', f).checked && !$('#f-time', f).value) { $('#ferr', f).textContent = '请填出生时间，或勾选"时辰未知"。'; return false; }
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
    const city = $('#f-city', f).value;
    return sanitize({
      id: v.id || newId(), name: $('#f-name', f).value.trim() || '未命名', gender: $('input[name=g]:checked', f).value,
      calendar: lunar ? 'lunar' : 'solar', leap: $('#f-leap', f).checked, date,
      time: $('#f-unk', f).checked ? '' : $('#f-time', f).value,
      place: { name: city === '__custom' ? '自定义' : city, lon: $('#f-lon', f).value === '' ? '' : Number($('#f-lon', f).value), tz: Number($('#f-tz', f).value || 8), dst: $('#f-dst', f).checked },
      note: v.note,
    });
  };
  const preview = () => {
    const prev = $('#fprev', f), err = $('#ferr', f);
    err.textContent = '';
    const p2 = read();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p2.date)) { prev.innerHTML = '<span class="muted">填好日期后，这里会显示四柱。</span>'; return null; }
    try {
      if (p2.calendar === 'lunar') { const [y, m, d] = p2.date.split('-').map(Number); lunarToSolar(y, m, d, p2.leap); }
      const c = buildChart(p2, S());
      const t = c.times;
      const solarLine = c.hourKnown && t.shiftMin ? `真太阳时：${String(t.solar.h).padStart(2, '0')}:${String(t.solar.mi).padStart(2, '0')}（比钟表时间${t.shiftMin > 0 ? '晚' : '早'} ${Math.abs(t.shiftMin)} 分钟）` : (c.hourKnown ? '未填经度，按钟表时间排盘' : '时辰未知，只排三柱');
      prev.innerHTML = `<div class="mini big">${pillarsMini({ chart: c })}</div><p class="muted">${solarLine}${c.times.solarChanged ? `<br><b>注意：</b>修正后时柱/日柱由 ${esc(c.times.solarChanged.from)} 变为 ${esc(c.times.solarChanged.to)}` : ''}</p>`;
      return p2;
    } catch (e) { prev.innerHTML = ''; err.textContent = '这个日期排不出来：' + (e.message || '请检查'); return null; }
  };
  $('#f-city', f).addEventListener('change', e => {
    const c = CITIES.find(x => x[0] === e.target.value);
    if (c) { $('#f-lon', f).value = c[1]; $('#f-tz', f).value = c[2]; }
    preview();
  });
  f.addEventListener('input', preview);
  f.addEventListener('change', () => { syncCal(); syncUnk(); preview(); });
  $('#fcancel', f).addEventListener('click', () => { wrap.innerHTML = ''; if (ctx.editId) location.hash = '#profiles'; });
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (stepper && step < 4) { if (stepOk(step)) show(step + 1); return; }
    const p2 = preview();
    if (!p2) { $('#ferr', f).textContent = $('#ferr', f).textContent || '请先填好出生日期。'; return; }
    if (!$('#f-unk', f).checked && !$('#f-time', f).value) { $('#ferr', f).textContent = '请填出生时间，或勾选"时辰未知"。'; return; }
    store.upsert(p2);
    location.hash = '#p-' + p2.id;
  });
  syncCal(); syncUnk(); preview(); show(1);
}

// ============ 个人 ============
const DIM_NAMES = { fortune: '运势', career: '事业', wealth: '财富', romance: '感情' };
const yearChips = list => list.length ? list.map(y => `<button type="button" class="ychip" data-goto="${y}">${y}</button>`).join('') : '<span class="muted">未来十年没有特别突出的年份</span>';

export function renderPersonal(root, ctx) {
  const p = store.get(ctx.id);
  if (!p) { root.innerHTML = `<section class="band"><div class="wrap"><h2>找不到这份档案</h2><p><a href="#profiles">返回档案</a></p></div></section>`; return; }
  safe(() => {
    const A = analyze(p), c = A.chart, st = A.strength, y = A.yong;
    const ahead = yearTable(A, THIS_YEAR, 10, S());
    const cur = dayunAt(c, THIS_YEAR);
    const sm = summarize(A, ahead, { year: THIS_YEAR, dayun: cur, dayunRate: cur ? ratePeriodSafe(A, cur.gz) : null });
    const t = c.times;
    const solar = c.hourKnown ? (t.shiftMin ? `真太阳时 ${String(t.solar.h).padStart(2, '0')}:${String(t.solar.mi).padStart(2, '0')}（修正 ${t.shiftMin} 分钟）` : '按钟表时间排盘') : '时辰未知，只排三柱';
    const sp = A.spouse, cp = A.career, wp = A.wealth;
    const ty = sm.thisYear;
    const row = (key, label, lead, body) => `<details class="srow" data-k="${key}"><summary><span class="sl">${label}</span><span class="sk">${lead}</span></summary><div class="sb">${body}</div></details>`;
    root.innerHTML = `
    <section class="page phead">
      <header class="ph"><h1>${esc(p.name)}</h1>
        <div class="actions">
          <button type="button" class="iconbtn" id="shareP" aria-label="分享到其他设备">${ICON.share}</button>
          <a class="iconbtn" href="#edit-${esc(p.id)}" aria-label="编辑档案">${ICON.edit}</a>
          <button type="button" class="btn sm" id="copyP">复制给 Claude</button></div>
        <p class="lede"><span>${p.gender === 'F' ? '女' : '男'}</span><span>${p.calendar === 'lunar' ? '农历 ' : ''}${esc(p.date)} ${esc(p.time || '')}</span><span>${fmtPlace(p)}</span><span>${esc(solar)}</span></p></header>
      ${todayCard(A, ahead.find(r => r.year === THIS_YEAR))}
      ${pillarCards(A, 'A', { settings: S() })}
      <div class="cap" id="capP" aria-live="polite">${charInfo(A, 'A-d-g')}<p class="muted">点任意一个干支，看它的五行、十神、藏干和神煞。</p></div>
      <p class="muted small">胎元 ${esc(c.extra.taiYuan)}${c.extra.mingGong ? `，命宫 ${esc(c.extra.mingGong)}` : ''}；出生后 ${c.yun.years} 年 ${c.yun.months} 个月起运${c.yun.approx ? '（时辰未知，约数）' : ''}</p>
    </section>
    <nav class="secnav" aria-label="本页章节"><div class="scroll"><a href="#s-years" data-jump>流年</a><a href="#s-sum" data-jump>总览</a><a href="#s-dayun" data-jump>大运</a><a href="#s-work" data-jump>事业财富</a><a href="#s-love" data-jump>感情</a><a href="#s-balance" data-jump>强弱用神</a></div></nav>

    <section class="band" id="s-years"><div class="wrap">
      <h2>流年与流月</h2>
      <p class="sub">每年按同一套规则打分：用神与忌神、太岁、夫妻宫、配偶星、财星与官杀。${ruleLink('H-rating')}</p>
      <div id="explorer"></div>
    </div></section>

    <section class="band alt" id="s-sum"><div class="wrap">
      <h2><span class="gzq">${esc(sm.quote)}</span>${esc(sm.image)}</h2>
      <div class="reading">
        ${row('self', '日主', esc(`${c.dm}${WX[wxOf(c.dm)]}，${st.label}，用神${y.yong.map(v => v.name).join('、')}`), `<p>${esc(sm.self)}${sm.tiaohou ? ` ${esc(sm.tiaohou)}。` : ''}</p>`)}
        ${ty ? row('now', '今年', `<span class="dimrow"><b>${ty.year} ${esc(ty.gz)}</b>${ty.dims.map(d => `<span class="dimc"><span class="dn">${d.name}</span>${rateChip(d.label)}</span>`).join('')}</span>`,
          `<p>${ty.dims.filter(d => d.why).map(d => `${d.name}：${esc(d.why)}`).join('；') || '今年各方面都比较平稳。'}${sm.dayun ? `　现在走${esc(sm.dayun.gz)}大运（${sm.dayun.startYear}–${sm.dayun.endYear}），运势${esc(sm.dayun.rate?.fortune.label || '平')}。` : ''}</p>`) : ''}
        ${row('career', '事业', esc(sm.career[0] || ''), `<p>${sm.career.map(esc).join('；')}。</p><p class="yrs"><span>走强的年份</span>${yearChips(sm.best.career)}</p>`)}
        ${row('wealth', '财富', esc(sm.wealth[0] || ''), `<p>${sm.wealth.map(esc).join('；')}。</p><p class="yrs"><span>走强的年份</span>${yearChips(sm.best.wealth)}</p>`)}
        ${row('love', '感情', esc(sm.love[0] || ''), `<p>${sm.love.map(esc).join('；')}。</p><p class="yrs"><span>走强的年份</span>${yearChips(sm.best.romance)}</p>`)}
        ${row('watch', '留意', sm.watch.length ? esc(sm.watch.join('、') + ' 年') : '未来十年没有特别要留意的年份', `<p class="yrs"><span>运势偏弱或有冲克的年份</span>${yearChips(sm.watch)}</p>`)}
        ${row('yi', '宜', esc(sm.yi.map(v => `${v.name}：${v.color}，${v.dir}`).join('；')), `<ul class="yi">${sm.yi.map(v => `<li><b class="${WX_KEY[v.wx]}">${esc(v.name)}</b><span>颜色 ${esc(v.color)}</span><span>方位 ${esc(v.dir)}</span><span>行业 ${esc(v.trade)}</span></li>`).join('')}</ul>
          <p>做法：${sm.actions.map(esc).join('；')}。${sm.ji ? `少用${esc(sm.ji.name)}的颜色（${esc(sm.ji.color)}）。` : ''}</p>`)}
      </div>
      <p class="note">点任意一行展开理由。这些文字都由公开的规则推导：用神、十神和每年的打分。它是读盘的提纲，不是断语。${ruleLink('H-summary')}</p>
    </div></section>

    <section class="band" id="s-dayun"><div class="wrap">
      <h2>${cur ? `现在走${esc(cur.gz)}大运（${cur.startYear}–${cur.endYear}）` : '大运'}</h2>
      <p class="sub">大运十年一换，年龄按虚岁。红色刻度是今年。</p>
      ${dayunBand([{ label: '大运', list: c.dayun }], { from: Math.max(c.dayun[0].startYear - 2, c.birthYear), to: Math.min(c.dayun[0].startYear + 62, c.dayun[c.dayun.length - 1].endYear + 1), today: THIS_YEAR + 0.9 })}
      <div class="scroll"><table class="tbl dytbl"><thead><tr><th>大运</th><th>年份</th><th>虚岁</th><th>十神</th>${Object.values(DIM_NAMES).map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>
      ${c.dayun.slice(0, 9).map(d => { const r = ratePeriodSafe(A, d.gz); return `<tr class="${d === cur ? 'now' : ''}"><td class="gz"><b class="${wxClass(d.gz[0])}">${d.gz[0]}</b><b class="${wxClass(d.gz[1])}">${d.gz[1]}</b></td><td class="nowrap">${d.startYear}–${d.endYear}</td><td class="nowrap">${d.startAge}–${d.endAge}</td><td class="nowrap">${esc(tenGod(c.dm, d.gz[0]))} / ${esc(tenGodZhi(c.dm, d.gz[1]))}</td>${Object.keys(DIM_NAMES).map(k => `<td>${rateChip(r[k].label)}</td>`).join('')}</tr>`; }).join('')}
      </tbody></table></div>
    </div></section>

    <section class="band alt" id="s-work"><div class="wrap">
      <h2>事业看官杀与月令，财富看财星和身能否任财</h2>
      <p class="sub">${esc(cp.monthGod ? `月令是${cp.monthGod}` : '')}；${esc(wp.level)}，${esc(wp.style)}。财星和官杀在流年里被引动时，事业、财富两项分数就会变化。</p>
      <div class="two">
        <div><h3>事业 ${ruleLink('H-career')}</h3>
          <ul class="plain">${cp.themes.map(x => `<li>${esc(x.t)}</li>`).join('')}${cp.risks.map(x => `<li class="warn">${esc(x.t)}</li>`).join('')}</ul>
          <p class="note">按用神发力：${cp.actions.map(esc).join('；')}。</p>
          <p class="yrs"><span>事业走强</span>${yearChips(sm.best.career)}</p></div>
        <div><h3>财富 ${ruleLink('H-wealth')}</h3>
          <p class="big-l">${esc(wp.level)}<small>财星占命局 ${Math.round(wp.share * 100)}%</small></p>
          <ul class="plain">${wp.notes.map(x => `<li>${esc(x.t)}</li>`).join('')}<li>${esc(wp.style)}</li></ul>
          <p class="yrs"><span>财富走强</span>${yearChips(sm.best.wealth)}</p></div>
      </div>
    </div></section>

    <section class="band" id="s-love"><div class="wrap">
      <h2>配偶星是${esc(sp.wxName)}，夫妻宫是${esc(sp.palace.zhi)}</h2>
      <p class="sub">${sp.male ? '男命看财星：正财是妻，偏财是异性缘。' : '女命看官杀：正官是丈夫，七杀是情人或丈夫。'}日支是夫妻宫。${ruleLink('R-spouse')}</p>
      <div class="three">
        <div><h3>配偶星（${esc(sp.starNames)}）</h3>
          <p>天干透出：${sp.visible.length ? sp.visible.map(x => `<span class="chip good">${esc(COLNAME[x.col])} ${esc(x.char)} ${esc(x.god)}</span>`).join(' ') : '<span class="muted">没有透出</span>'}</p>
          <p>地支藏：${sp.hidden.length ? sp.hidden.map(x => `<span class="chip mid">${esc(x.zhi)}中${esc(x.char)}${x.main ? '（本气）' : ''}</span>`).join(' ') : '<span class="muted">没有</span>'}</p></div>
        <div><h3>夫妻宫 ${esc(sp.palace.zhi)}（${esc(sp.palace.god)}）</h3>
          <p>藏干：${sp.palace.hidden.map(h => `${esc(h.g)}（${esc(h.god)}）`).join('、')}</p>
          <p class="note">夫妻宫被合，感情易动、易成；被冲、被害、被刑，易有变动或摩擦。</p></div>
        <div><h3>命局内部的关系</h3>
          <ul class="rels">${A.internal.filter(r => !r.minor).map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name)}${ruleLink(r.rule)}<span class="rx">${esc(explainRelation(r))}</span></li>`).join('') || '<li class="muted">没有明显的合冲刑害</li>'}</ul>
          ${A.internal.some(r => r.minor) ? `<details><summary>较弱的关系</summary><ul class="rels">${A.internal.filter(r => r.minor).map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name)}</li>`).join('')}</ul></details>` : ''}</div>
      </div>
    </div></section>

    <section class="band alt" id="s-balance"><div class="wrap">
      <h2>${esc(c.dm)}${WX[wxOf(c.dm)]}日主，${esc(st.label)}，用神${y.yong.map(v => esc(v.name)).join('、')}</h2>
      <p class="sub">强弱和用神是<b>启发式估算</b>：按月令、通根、透干给每个字打分。公式见 ${ruleLink('H-strength')}</p>
      <div class="three">
        <div><h3>五行数量</h3>${elementBars(A.totals.visible, '五行（天干加地支本气）')}<p class="note">天干加地支本气，共 ${c.hourKnown ? 8 : 6} 个字。</p></div>
        <div><h3>帮身占比 ${Math.round(st.share * 100)}%</h3>
          <div class="meter" role="img" aria-label="帮身占比 ${Math.round(st.share * 100)}%"><span class="mv" style="width:${Math.min(100, st.share * 100)}%"></span><span class="mk" style="left:42%"></span><span class="mk" style="left:55%"></span></div>
          <p class="note">42% 以下算身弱，55% 以上算身强。${st.deLing ? '得令' : '不得令'}；${st.deDi ? '日主在地支有根' : '日主在地支无根'}。</p>
          ${st.flags.map(x => `<p class="warn">${esc(x)}</p>`).join('')}
          <details><summary>看每个字的分数</summary><table class="tbl"><thead><tr><th>位置</th><th>十神</th><th>归类</th><th class="num">分</th></tr></thead><tbody>${st.rows.map(r => `<tr><td>${esc(r.where)}</td><td>${esc(r.god)}</td><td>${esc(r.grp)}</td><td class="num">${r.w}</td></tr>`).join('')}</tbody></table>
          <p class="note">合计：${Object.entries(st.groups).map(([k, v]) => `${k} ${v}`).join('，')}</p></details></div>
        <div><h3>用神与忌神</h3>
          <p>${y.yong.map((v, i) => `<span class="chip good">${i === 0 ? '第一用神 ' : '用神 '}${esc(v.name)}（${esc(v.grp)}）</span>`).join(' ')}</p>
          <p>${y.ji.map((v, i) => `<span class="chip bad">${i === 0 ? '最忌 ' : '忌 '}${esc(v.name)}（${esc(v.grp)}）</span>`).join(' ')}</p>
          <ul class="plain">${y.reasons.map(r => `<li>${esc(r)}</li>`).join('')}${y.tiaohou ? `<li>${esc(y.tiaohou)}</li>` : ''}</ul></div>
      </div>
    </div></section>`;
    $$('.ch', root).forEach(b => b.addEventListener('click', () => { $$('.ch', root).forEach(x => x.classList.toggle('on', x === b)); $('#capP', root).innerHTML = charInfo(A, b.dataset.k); }));
    const xp = mountExplorer($('#explorer', root), A, {
      settings: S(), thisYear: THIS_YEAR, n: S().yearsAhead, from: store.ui.yearFrom || THIS_YEAR,
      onRange: v => { if (v == null || v === THIS_YEAR) delete store.ui.yearFrom; else store.ui.yearFrom = v; store.saveUi(); },
    });
    xp.goto(xp.years().some(r => r.year === THIS_YEAR) ? THIS_YEAR : xp.years()[0].year);
    $('#copyP', root).addEventListener('click', e => copyText(personalPrompt(A, xp.years(), sm), e.currentTarget));
    $('#shareP', root).addEventListener('click', () => shareProfiles([p], p.name));
    if (matchMedia('(min-width: 900px)').matches) $$('.srow', root).forEach(d => { d.open = true; });
    $$('[data-goto]', root).forEach(b => b.addEventListener('click', () => { xp.goto(+b.dataset.goto); $('#s-years', root).scrollIntoView({ behavior: 'smooth' }); }));
    $$('[data-jump]', root).forEach(a => a.addEventListener('click', e => { e.preventDefault(); $(a.getAttribute('href'), root)?.scrollIntoView({ behavior: 'smooth' }); }));
  }, root);
}
const ratePeriodSafe = (A, gz) => ratePeriod(A, gz, S(), { kind: 'dayun' });

// 今年 / 本月 at a glance (dashboard card). Plain words first, numbers second.
const VERDICT = { 利: '今年整体顺，适合主动推进', 平: '今年整体平稳，按部就班就好', 忌: '今年整体偏紧，稳中求进，多留余地' };
function currentMonth(A) {
  const now = new Date(), key = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const ms = [...monthTable(A, THIS_YEAR - 1, S()), ...monthTable(A, THIS_YEAR, S())];
  let cur = null;
  for (const m of ms) if (m.startYear * 10000 + m.startMonth * 100 + m.startDay <= key) cur = m;
  return cur;
}
function todayCard(A, yr) {
  if (!yr) return '';
  const dims = Object.entries(DIM_NAMES).map(([k, name]) => {
    const v = yr[k], why = yr.reasons.filter(x => x.dim === { fortune: 'f', career: 'c', wealth: 'w', romance: 'r' }[k] && x.delta).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
    return { k, name, v, why: why ? why.text : '没有特别的作用' };
  });
  const best = dims.filter(d => d.k !== 'fortune' && d.v.score >= 1).sort((a, b) => b.v.score - a.v.score)[0];
  const m = currentMonth(A);
  const tone = l => ({ 利: 'good', 旺: 'good', 忌: 'bad', 扰: 'bad' }[l] || 'mid');
  return `<section class="nowcard" aria-label="今年和本月">
    <div class="today-head"><div><span class="today-k">今年</span><b class="today-gz"><span class="${wxClass(yr.gz[0])}">${yr.gz[0]}</span><span class="${wxClass(yr.gz[1])}">${yr.gz[1]}</span></b><span class="today-y">${yr.year}</span></div>
      <button type="button" class="btn ghost sm" data-goto="${yr.year}">看流年</button></div>
    <p class="today-v">${VERDICT[yr.fortune.label] || VERDICT['平']}${best ? `；${best.name}是今年最好的一项` : ''}。</p>
    <div class="tiles">${dims.map(d => `<button type="button" class="tile ${tone(d.v.label)}" data-goto="${yr.year}">
      <span class="tl">${d.name}</span><span class="tv">${esc(d.v.label)}</span>
      <span class="meter2" aria-hidden="true"><i class="${tone(d.v.label)}${d.v.score < 0 ? ' neg' : ''}" style="--w:${(Math.min(Math.abs(d.v.score), 3) / 6).toFixed(3)}"></i></span>
      <span class="tw">${esc(d.why)}</span></button>`).join('')}</div>
    ${m ? `<div class="today-m"><span class="today-k">本月</span><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b><small>${m.startMonth}/${m.startDay} 起</small>
      <span class="today-mr">${Object.entries(DIM_NAMES).map(([k, n]) => `<span class="dimc"><span class="dn">${n}</span>${rateChip(m[k].label)}</span>`).join('')}</span></div>` : ''}
  </section>`;
}

// ============ 合婚 ============
export function renderPair(root, ctx) {
  const list = store.profiles;
  if (list.length < 2) { root.innerHTML = `<section class="band"><div class="wrap"><header class="ph"><h1>合婚</h1></header><h2>合婚需要两份档案</h2><p>先去<a href="#profiles">档案</a>新建两份（一男一女最常见，也可以任意两份）。</p></div></section>`; return; }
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
    const gWhere = r => r.where.length > 1 ? `${r.where.length} 处：${r.where.join('；')}` : r.where[0];
    const names = { A: A.label, B: B.label };
    const relBtn = r => `<li><button type="button" data-rel="${groups.indexOf(r)}">${toneChip(r.tone, r.type)}<b>${esc(r.name)}</b>${r.where.length > 1 ? ` <span class="cnt">×${r.where.length}</span>` : ''}<br><small>${esc(gWhere(r))}</small><span class="rx">${esc(explainRelation(r, names))}</span></button></li>`;
    const opt = sel => list.map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}（${p.gender === 'F' ? '女' : '男'}）</option>`).join('');
    root.innerHTML = `
    <section class="band top"><div class="wrap">
      <header class="ph"><h1>合婚</h1><div class="actions"><button type="button" class="btn sm" id="copyPair">复制给 Claude</button></div><p>${esc(A.label)} 和 ${esc(B.label)} 的两张命盘放在一起看。</p></header>
      <div class="pickers"><label>甲方<select id="pa">${opt(a)}</select></label><span>×</span><label>乙方<select id="pb">${opt(b)}</select></label></div>
      <div class="hero">
        <div class="paper">${pairDiagramHtml(A, B, S())}<div class="cap" id="capPair" aria-live="polite"><b>点任意一个字或一条连线</b><br>看它的五行、十神，以及两盘之间的关系。</div></div>
        <div class="scorecol">
          <div class="score">${pr.total}<small> / 10</small></div>
          <p class="kl">合婚评分（启发式，公式见${ruleLink('H-pair')}）${A.chart.hourKnown && B.chart.hourKnown ? '' : ' · 有人时辰未知'}</p>
          <ul class="crit">${pr.parts.map(x => `<li><div class="crow"><b>${esc(x.name)}</b><span>${x.score}</span></div><div class="cbar"><span style="width:${x.score * 10}%"></span></div><small>${esc(x.detail)}</small></li>`).join('')}</ul>
          <p class="kl">两人同时走强的年份：<b>${bestYears.join('、')}</b></p>
        </div>
      </div>
    </div></section>
    <section class="band" id="s-rel"><div class="wrap">
      <h2>两盘之间：${good.length} 种加分关系，${bad.length} 种要注意</h2>
      <p class="sub">点一条，上方命盘会把相关的字框出来、连线加粗。<button type="button" class="linkbtn" id="toDiagram">回到命盘查看</button></p>
      <div class="grid2">
        <div><h3>加分的关系</h3><ul class="rels btns">${good.map(relBtn).join('') || '<li class="muted">没有</li>'}</ul></div>
        <div><h3>要注意的关系</h3><ul class="rels btns">${bad.map(relBtn).join('') || '<li class="muted">没有</li>'}</ul>
        ${minor.length ? `<details><summary>较弱的关系（${minor.length}）</summary><ul class="rels">${minor.map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name)} <small>${esc(gWhere(r))}</small><span class="rx">${esc(explainRelation(r, names))}</span></li>`).join('')}</ul></details>` : ''}</div>
      </div>
    </div></section>
    <section class="band alt"><div class="wrap">
      <h2>五行交换：谁给谁什么</h2>
      <p class="sub">看每个五行对两人各是什么角色，以及谁的命局里多。占比是这个五行在各自命局里的加权份量。</p>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>五行</th><th>${esc(A.label)}</th><th>${esc(B.label)}</th><th>结论</th></tr></thead><tbody>
      ${pr.exchange.map(e => `<tr><td data-l="五行"><span><b class="${WX_KEY[e.wx]}">${e.name}</b></span></td><td data-l="${esc(A.label)}"><span>${esc(e.A.role)} · ${Math.round(e.A.share * 100)}%</span></td><td data-l="${esc(B.label)}"><span>${esc(e.B.role)} · ${Math.round(e.B.share * 100)}%</span></td><td data-l="结论"><span>${toneChip(e.tone, { good: '✓', mid: '△', bad: '✕' }[e.tone])} ${esc(e.verdict)}</span></td></tr>`).join('')}
      </tbody></table></div>
      ${pr.notes.length ? `<ul class="plain notes">${pr.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <p class="note">民俗参考（不计分）：生肖${esc(pr.zodiac.a)}与${esc(pr.zodiac.b)}${pr.zodiac.rel.length ? '：' + esc(pr.zodiac.rel.join('、')) : '：无合无冲'}；年命纳音 ${esc(pr.nayin.a)} 与 ${esc(pr.nayin.b)}，${esc(pr.nayin.rel)}。</p>
    </div></section>
    <section class="band" id="s-years"><div class="wrap">
      <h2>联合流年：${bestYears.join(' 和 ')} 两人的感情运最同步</h2>
      <p class="sub">"联合分"取两人中较弱的一方为主，有人夫妻宫被冲害会扣分。${ruleLink('H-timing')}</p>
      ${dayunBand([{ label: A.label.slice(0, 4), list: A.chart.dayun }, { label: B.label.slice(0, 4), list: B.chart.dayun }], { from: THIS_YEAR - 6, to: THIS_YEAR + 16, today: THIS_YEAR + 0.9, windows: bestYears.map(y => [y, y + 1]) })}
      <div class="scroll"><table class="tbl stack"><thead><tr><th>年份</th><th>流年</th><th>${esc(A.label)}</th><th>${esc(B.label)}</th><th class="num">联合</th></tr></thead><tbody>
      ${years.map(y => `<tr class="${bestYears.includes(y.year) ? 'hl' : ''}"><td data-l="年份"><span>${y.year}</span></td><td data-l="流年"><span class="gz"><b class="${wxClass(y.gz[0])}">${y.gz[0]}</b><b class="${wxClass(y.gz[1])}">${y.gz[1]}</b></span></td><td data-l="${esc(A.label)}"><span>${rateChip(y.a.romance.label, '情')}${rateChip(y.a.fortune.label, '运')}<small class="rsn">${esc(topReason(y.a))}</small></span></td><td data-l="${esc(B.label)}"><span>${rateChip(y.b.romance.label, '情')}${rateChip(y.b.fortune.label, '运')}<small class="rsn">${esc(topReason(y.b))}</small></span></td><td data-l="联合" class="num"><span><b>${y.joint}</b></span></td></tr>`).join('')}
      </tbody></table></div>
    </div></section>
    <section class="band alt" id="s-plan"><div class="wrap">
      <h2>行动月历</h2>
      <p class="sub">流月按节气换月，日期是交节当天。把各阶段排在联合分最高、且没有人夫妻宫受冲害的月份，阶段之间留出间隔。结婚会避开农历七月（可在设置里关掉）。</p>
      <div class="rangebar"><label>你们现在处于<select id="stage">${STAGES.map(s => `<option value="${s.key}" ${s.key === stage ? 'selected' : ''}>${s.name}${s.key === 'warm' ? '（还没在一起）' : '之前'}</option>`).join('')}</select></label></div>
      <ol class="plan">${plan.map(x => `<li><b>${esc(x.stage.name)}</b><span class="nowrap">${x.month.startYear}.${md(x.month)}</span><span>${esc(x.month.gz)}月</span></li>`).join('')}</ol>
      <ul class="months-list">${months.map(m => { const st = planAt(m), yj = yiJi(m, st); return `<li class="${st ? 'star' : ''}"><div class="md"><span class="nowrap">${md(m)}</span><small>${m.startYear}</small></div><div><div class="mg"><b class="${wxClass(m.gz[0])}">${m.gz[0]}</b><b class="${wxClass(m.gz[1])}">${m.gz[1]}</b>月${st ? `<span class="chip star">${esc(st.stage.name)}</span>` : ''}${m.ghost ? '<span class="chip mid">农历七月</span>' : ''}<span class="jt">联合 ${m.joint}</span></div>
        <div class="mrow">${rateChip(m.a.romance.label, A.label.slice(0, 2) + ' ')}<small>${esc(topReason(m.a, 'r'))}</small></div>
        <div class="mrow">${rateChip(m.b.romance.label, B.label.slice(0, 2) + ' ')}<small>${esc(topReason(m.b, 'r'))}</small></div>
        <div class="yj"><span class="y"><b>宜</b>${esc(yj.yi)}</span><span class="j"><b>忌</b>${esc(yj.ji)}</span></div></div></li>`; }).join('')}</ul>
    </div></section>`;
    const charOf = k => { const [o] = k.split('-'); return charInfo(o === 'A' ? A : B, k); };
    const diag = mountPairDiagram(root, pr.cross, ev => {
      const cap = $('#capPair', root);
      if (ev.reset) cap.innerHTML = '<b>点任意一个字或一条连线</b><br>看它的五行、十神，以及两盘之间的关系。';
      else if (ev.key) cap.innerHTML = `<b>${esc(ev.key[0] === 'A' ? A.label : B.label)}</b> · ` + charOf(ev.key);
      else if (ev.rel) cap.innerHTML = `<b>${esc(ev.rel.name)}</b> ${toneChip(ev.rel.tone, ev.rel.type)}<br>${esc(ev.rel.where ? gWhere(ev.rel) : relWhere(ev.rel))}　${ruleLink(ev.rel.rule)}<p>${esc(explainRelation(ev.rel, names))}</p>`;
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
  return rs.slice(0, 2).map(r => r.text).join('；');
};

// ============ 学习 ============
export function renderLearn(root) {
  let dm = store.ui.learnDm || '癸';
  root.innerHTML = `
  <section class="band"><div class="wrap">
    <header class="ph"><h1>学习</h1><p>练习工具：先自己推一遍，再看答案。</p></header>
    <p class="sub">每条规则的出处见 <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a>。</p>
    <div class="grid2">
      <div class="card"><h3>十神速查</h3><p class="note">选一个日主，看其他天干、地支（取本气）对它是什么十神。</p>
        <div class="dmpick" id="dmpick"></div><div class="tgs" id="tgsS"></div><div class="tgs" id="tgsB"></div>
        <ul class="tgm">${Object.entries(GOD_MEANING).map(([k, v]) => `<li><b>${k}</b>${esc(v)}</li>`).join('')}</ul></div>
      <div class="card"><h3>地支关系查询</h3><p class="note">选两个或三个地支，看合、冲、刑、害、破、暗合、三合、三会。</p>
        <div class="sel"><select id="z1">${ZHI.map((z, i) => `<option ${i === 7 ? 'selected' : ''}>${z}</option>`).join('')}</select><span>×</span><select id="z2">${ZHI.map((z, i) => `<option ${i === 0 ? 'selected' : ''}>${z}</option>`).join('')}</select><span>×</span><select id="z3"><option value="">（可选）</option>${ZHI.map(z => `<option>${z}</option>`).join('')}</select></div>
        <div class="learn-wheel" id="lwheel"></div>
        <ul class="relout" id="zout"></ul>
        <h3 style="margin-top:20px">天干关系查询</h3>
        <div class="sel"><select id="g1">${GAN.map((g, i) => `<option ${i === 3 ? 'selected' : ''}>${g}</option>`).join('')}</select><span>×</span><select id="g2">${GAN.map((g, i) => `<option ${i === 8 ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
        <ul class="relout" id="gout"></ul></div>
    </div>
  </div></section>
  <section class="band alt"><div class="wrap"><h2>术语</h2><div class="terms">${TERMS.map(t => `<div><b>${esc(t[0])}</b>${esc(t[1])}</div>`).join('')}</div></div></section>`;
  const drawTg = () => {
    $('#dmpick', root).innerHTML = GAN.map(g => `<button type="button" class="${wxClass(g)}" aria-pressed="${g === dm}" data-dm="${g}">${g}</button>`).join('');
    $('#tgsS', root).innerHTML = GAN.map(g => `<div><b class="${wxClass(g)}">${g}</b>${g === dm ? '日主' : tenGod(dm, g)}</div>`).join('');
    $('#tgsB', root).innerHTML = ZHI.map(z => `<div><b class="${wxClass(z)}">${z}</b>${tenGodZhi(dm, z)}</div>`).join('');
  };
  $('#dmpick', root).addEventListener('click', e => { const b = e.target.closest('[data-dm]'); if (!b) return; dm = b.dataset.dm; store.ui.learnDm = dm; store.saveUi(); drawTg(); });
  drawTg();
  const drawZ = () => {
    const cs = [$('#z1', root).value, $('#z2', root).value, $('#z3', root).value].filter(Boolean);
    const items = cs.map((c, i) => ({ key: 'z' + i, char: c, part: 'zhi', owner: 'A', col: 'ymd'[i], label: c }));
    const rs = sortRelations(findRelations(items, 'internal', S()));
    lw.setNatal(cs.map((z, i) => ({ zhi: z, labels: [String(i + 1)] })).filter((p, i, a) => a.findIndex(q => q.zhi === p.zhi) === i), rs.filter(r => r.kind === 'zhi').map(toWheelRel));
    $('#zout', root).innerHTML = rs.length ? rs.map(r => `<li>${toneChip(r.tone, r.type)}${esc(r.name)} ${ruleLink(r.rule)}</li>`).join('') : '<li class="muted">没有明显的合冲刑害</li>';
  };
  const lw = createWheel($('#lwheel', root), { title: '所选地支在地支盘上的位置' });
  ['#z1', '#z2', '#z3'].forEach(id => $(id, root).addEventListener('change', drawZ));
  drawZ();
  const drawG = () => {
    const a = $('#g1', root).value, b = $('#g2', root).value, out = [];
    const he = GAN_HE.find(h => (h[0] === a && h[1] === b) || (h[0] === b && h[1] === a));
    if (he) out.push(['good', '五合', `${a}${b}合，化${WX[he[2]]}（合化要看月令和局势，多数情况只合不化）`, 'R-gan-he']);
    if (pairHas(GAN_CHONG, a, b)) out.push(['bad', '相冲', `${a}${b}冲`, 'R-gan-chong']);
    const ea = ganWx(a), eb = ganWx(b);
    if (a !== b) {
      if (sheng(ea, eb)) out.push(['good', '相生', `${a}生${b}`, 'R-base-wuxing']);
      if (sheng(eb, ea)) out.push(['good', '相生', `${b}生${a}`, 'R-base-wuxing']);
      if (ke(ea, eb)) out.push(['mid', '相克', `${a}克${b}`, 'R-base-wuxing']);
      if (ke(eb, ea)) out.push(['mid', '相克', `${b}克${a}`, 'R-base-wuxing']);
    } else out.push(['mid', '比和', '同一个天干', 'R-base-wuxing']);
    out.push(['mid', '十神', `以${a}为日主，${b}是${tenGod(a, b) || '日主'}；以${b}为日主，${a}是${tenGod(b, a) || '日主'}`, 'R-base-shishen']);
    $('#gout', root).innerHTML = out.map(o => `<li>${toneChip(o[0], o[1])}${esc(o[2])} ${ruleLink(o[3])}</li>`).join('');
  };
  ['#g1', '#g2'].forEach(id => $(id, root).addEventListener('change', drawG));
  drawG();
}

const TERMS = [
  ['日主', '日柱的天干，代表本人。'],
  ['身强身弱', '日主得到的帮扶（印、比劫）多不多。本应用用加权打分估算，公式公开。'],
  ['用神', '命局最需要的五行。身弱取印、比劫；身强取食伤、财、官杀；冬夏另看调候。'],
  ['十神', '以日主为中心，其他字与它的生克、阴阳关系，共十种。'],
  ['配偶星', '男命看财星（正财是妻，偏财是异性缘）；女命看官杀（正官是丈夫，七杀是情人或丈夫）。'],
  ['夫妻宫', '日支。被合，感情易动、易成；被冲、害、刑，易有变动或摩擦。'],
  ['六合 · 三合 · 三会', '都代表吸引、牵绊。三会力量最强，三合次之，六合偏亲近。三合缺一字时，含中间"旺"字的叫半合，不含的叫拱合。'],
  ['冲 · 害 · 刑 · 破', '冲是正面对撞、带来变动；害是暗里别扭；刑是摩擦；破力量最小。'],
  ['暗合', '两个地支的藏干相合，例如寅中甲与丑中己。表面看不出来的牵连。'],
  ['伏吟 · 反吟', '伏吟：运岁与原局干支相同，事情被重复引动。反吟：天干相克、地支相冲（天克地冲）。'],
  ['争合 · 妒合', '两个相同的天干去合同一个天干，合而不专。男命比劫合财，常见"朋友区"或竞争者。'],
  ['太岁', '流年地支与自己年支的关系：值太岁（相同）、冲、刑、害、破。'],
  ['真太阳时', '按出生地经度和均时差修正钟表时间。时柱、日柱用真太阳时；年柱、月柱看节气交接的时刻。'],
  ['大运 · 流年 · 流月', '大运十年一换；流年一年一换（以立春为界）；流月按节气换（立春、惊蛰……），不是农历初一。'],
];

// ============ 设置 ============
export function renderSettings(root, ctx) {
  const s = S();
  const opt = (id, cur, list) => `<select id="${id}">${list.map(([v, t]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  root.innerHTML = `<section class="band"><div class="wrap">
    <header class="ph"><h1>设置</h1><p>流派选择与参数。</p></header>
    <p class="sub">各家说法不一的地方，都放在这里让你选。每一项的出处见 <a href="${RULES_URL}" target="_blank" rel="noopener">RULES.md</a>。默认值取有两个以上出处支持的说法；与常见排盘网站不同的地方，在 RULES.md 里有说明。</p>
    <form class="card form settings" id="sform">
      <label>子时换日${opt('ziHour', s.ziHour, [[1, '23:00 换日（晚子时算次日）'], [2, '晚子时日柱仍按当天']])}</label>
      <label>十二长生${opt('changShengSchool', s.changShengSchool, [['yangshun', '阳顺阴逆（乙长生在午）'], ['tongsheng', '阴阳同生同死']])}</label>
      <label>午未合${opt('wuweiHe', s.wuweiHe, [['none', '只合不化（日月合，《渊海子平》）'], ['huo', '化火'], ['tu', '化土']])}</label>
      <label>暗合范围${opt('anheList', s.anheList, [['common', '常见三组：寅丑、午亥、卯申'], ['extended', '扩展：另加子巳、子戌、巳酉、寅未']])}</label>
      <label>天乙贵人${opt('tianyiSchool', s.tianyiSchool, [['common', '甲戊庚牛羊，六辛逢马虎'], ['gengxin', '甲戊兼牛羊，庚辛逢马虎']])}</label>
      <label>阴干羊刃${opt('yangrenSchool', s.yangrenSchool, [['luqian', '禄前一辰（乙辰 丁己未 辛戌 癸丑；《渊海子平》《三命通会》）'], ['diwang', '帝旺位（乙寅 丁己巳 辛申 癸亥；现代部分书籍）'], ['yangonly', '只有阳干有羊刃（《三命通会》引《子平》）']])}</label>
      <fieldset class="checks"><legend>驿马、桃花、亡神、劫煞的起法</legend>
        <label class="inline"><input type="checkbox" id="fromYear" ${s.branchShenshaFrom.includes('year') ? 'checked' : ''}>从年支起</label>
        <label class="inline"><input type="checkbox" id="fromDay" ${s.branchShenshaFrom.includes('day') ? 'checked' : ''}>从日支起</label></fieldset>
      <label class="inline"><input type="checkbox" id="yincuoAllPillars" ${s.yincuoAllPillars ? 'checked' : ''}>阴错阳差查所有柱（默认只查日柱）</label>
      <label class="inline"><input type="checkbox" id="showUnverified" ${s.showUnverified ? 'checked' : ''}>显示来源不足两个的神煞（十灵、天医）</label>
      <label class="inline"><input type="checkbox" id="trueSolarTime" ${s.trueSolarTime ? 'checked' : ''}>使用真太阳时（填了经度时）</label>
      <label>起运算法${opt('yunSect', s.yunSect, [[1, '三天折一年（按天）'], [2, '按分钟精确计算']])}</label>
      <label>流年表长度<input type="number" id="yearsAhead" min="5" max="30" value="${s.yearsAhead}"></label>
      <label>合婚月历长度（月）<input type="number" id="monthsAhead" min="12" max="48" value="${s.monthsAhead}"></label>
      <label class="inline"><input type="checkbox" id="avoidGhostMonth" ${s.avoidGhostMonth ? 'checked' : ''}>结婚避开农历七月</label>
      <div class="actions"><button type="submit" class="btn">保存设置</button><button type="button" class="btn ghost" id="sreset">恢复默认</button><span id="smsg" class="muted"></span></div>
    </form>
    <div class="card about"><h3>关于</h3><p>排盘历法用 <a href="https://github.com/6tail/lunar-javascript" target="_blank" rel="noopener">lunar-javascript</a>（MIT）。强弱、用神和各项评分是公开的启发式规则，不是古籍原文，仅供学习参考。八字合婚只是传统参考，实际相处更重要。</p></div>
  </div></section>`;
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
    $('#smsg', root).textContent = '已保存';
  });
  $('#sreset', root).addEventListener('click', () => { store.resetSettings(); ctx.rerender(); });
}
export { DEFAULT_SETTINGS };
