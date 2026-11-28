// App shell: hash router and top navigation.
import { renderProfiles, renderPersonal, renderPair, renderLearn, renderSettings } from './views.js';
import { $, $$ } from './components.js';
import { isUnlocked, renderGate } from './gate.js';
import { renderImport } from './sheet.js';
import { store } from './store.js';
import { setLang, L } from '../core/i18n.js';

const main = $('#main');
// rerender() redraws the current screen after a setting changes and keeps the reader where they were;
// only a real navigation (hash change) goes back to the top.
const ctx = { cleanup: null, rerender: () => route({ keep: true }), setLang: l => { applyLang(l); route({ keep: true }); }, setTheme: t => { applyTheme(t); route({ keep: true }); } };

// language: the screens are rebuilt in the new language; the fixed page chrome is relabelled here
const NAV = { profiles: ['命盘', 'Charts'], pair: ['合婚', 'Match'], learn: ['学习', 'Learn'], settings: ['设置', 'Settings'] };
export function applyLang(l) {
  if (l) store.saveLang(l);
  setLang(store.lang);
  document.documentElement.lang = store.lang === 'en' ? 'en' : 'zh-CN';
  document.title = L('八字命盘', '八字命盘 · Bazi charts');
  $$('.navbar a[data-tab]').forEach(a => { const n = NAV[a.dataset.tab]; const sp = a.querySelector('span'); if (n && sp) sp.textContent = L(n[0], n[1]); });
  $('.navbar')?.setAttribute('aria-label', L('主导航', 'Main navigation'));
  const foot = $('.foot p');
  if (foot) foot.innerHTML = L('排盘用 lunar-javascript；规则与出处见 <a href="https://github.com/yhgiam97-tech/bazi-app/blob/main/RULES.md" target="_blank" rel="noopener">RULES.md</a>。强弱、用神与评分为公开的启发式方法，仅供学习参考。数据只保存在本机浏览器。',
    'Calendar by lunar-javascript. Rules and their sources are in <a href="https://github.com/yhgiam97-tech/bazi-app/blob/main/RULES.md" target="_blank" rel="noopener">RULES.md</a> (Chinese). Strength, useful elements and the scores are open heuristics, for learning only. Your data stays in this browser.');
}
applyLang();

// 外观: the resolved theme lives on <html data-theme>; the browser bar colour follows it
const darkMq = window.matchMedia?.('(prefers-color-scheme: dark)');
export function applyTheme(t) {
  if (t) store.saveTheme(t);
  const dark = store.theme === 'dark' || (store.theme === 'system' && !!darkMq?.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $$('meta[name=theme-color]').forEach(m => { m.removeAttribute('media'); m.content = dark ? '#16171a' : '#ffffff'; });
}
darkMq?.addEventListener?.('change', () => { if (store.theme === 'system') applyTheme(); });
applyTheme();

// a table wider than the screen fades out on the side it continues past, so it reads as "swipe for more"
const edgeFade = el => {
  const more = el.scrollWidth - el.clientWidth > 2;
  el.classList.toggle('fade-r', more && el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  el.classList.toggle('fade-l', more && el.scrollLeft > 2);
};
const fadeRo = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => edgeFade(e.target))) : null;
document.addEventListener('scroll', e => { if (e.target?.classList?.contains('scroll')) edgeFade(e.target); }, true);
if (fadeRo) new MutationObserver(() => $$('.scroll', main).forEach(el => fadeRo.observe(el))).observe(main, { childList: true, subtree: true });

function route({ keep = false } = {}) {
  const y = window.scrollY;
  // the control that caused a rerender (a select, a button) stays at the same spot on screen and keeps focus
  const cand = [ctx.anchor, document.activeElement].find(el => el?.id && document.contains(el));
  const act = keep ? cand : null;
  const actId = act?.id, actTop = act?.getBoundingClientRect().top;
  if (ctx.cleanup) { try { ctx.cleanup(); } catch { /* ignore */ } ctx.cleanup = null; }
  const h = (location.hash || '#profiles').slice(1);
  let tab = 'profiles';
  delete ctx.id; delete ctx.editId;
  if (!keep) ctx.ptab = null; // a chart opened fresh starts on 今年; a redraw keeps the tab
  if (h.startsWith('import=')) { tab = 'profiles'; renderImport(main, h.slice(7)); }
  else if (h.startsWith('p-')) { tab = 'profiles'; ctx.id = h.slice(2); renderPersonal(main, ctx); }
  else if (h.startsWith('edit-')) { tab = 'profiles'; ctx.editId = h.slice(5); renderProfiles(main, ctx); }
  else if (h === 'pair') { tab = 'pair'; renderPair(main, ctx); }
  else if (h === 'learn') { tab = 'learn'; renderLearn(main, ctx); }
  else if (h === 'settings') { tab = 'settings'; renderSettings(main, ctx); }
  else renderProfiles(main, ctx);
  $$('.navbar a[data-tab]').forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
  if (keep) {
    window.scrollTo({ top: y, behavior: 'instant' });
    const again = actId && document.getElementById(actId);
    if (again) {
      window.scrollBy({ top: again.getBoundingClientRect().top - actTop, behavior: 'instant' });
      // give focus back only to keyboard users: on iPhone, focusing a <select> during its change event reopens its menu,
      // so choosing a person took two taps
      if (lastInput === 'key') again.focus({ preventScroll: true });
    }
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.focus({ preventScroll: true });
  }
}

// remember the last control the person touched, so a rerender can keep it in place
for (const ev of ['change', 'click']) document.addEventListener(ev, e => { if (e.target?.id) ctx.anchor = e.target; }, true);
// was the last input a tap/click or the keyboard?
let lastInput = 'pointer';
document.addEventListener('pointerdown', () => { lastInput = 'pointer'; }, true);
document.addEventListener('touchstart', () => { lastInput = 'pointer'; }, { capture: true, passive: true });
document.addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey) lastInput = 'key'; }, true);

// keep the sticky section bar right under the app bar, whatever height the app bar wraps to
const bar = $('.topbar');
if (bar && 'ResizeObserver' in window) new ResizeObserver(() => document.documentElement.style.setProperty('--appbar-h', bar.offsetHeight + 'px')).observe(bar);

window.addEventListener('hashchange', () => { if (isUnlocked()) route(); });
if (isUnlocked()) route();
else openGate();
function openGate() { renderGate(main, () => route(), l => { applyLang(l); openGate(); }); }

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
