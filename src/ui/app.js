// App shell: hash router and top navigation.
import { renderProfiles, renderPersonal, renderPair, renderLearn, renderSettings } from './views.js';
import { $, $$ } from './components.js';
import { isUnlocked, renderGate } from './gate.js';
import { renderImport } from './sheet.js';

const main = $('#main');
// rerender() redraws the current screen after a setting changes and keeps the reader where they were;
// only a real navigation (hash change) goes back to the top.
const ctx = { cleanup: null, rerender: () => route({ keep: true }) };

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
else renderGate(main, () => route());

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
