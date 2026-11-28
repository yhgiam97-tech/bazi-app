// App shell: hash router and top navigation.
import { renderProfiles, renderPersonal, renderPair, renderLearn, renderSettings } from './views.js';
import { $, $$ } from './components.js';

const main = $('#main');
const ctx = { cleanup: null, rerender: () => route() };

function route() {
  if (ctx.cleanup) { try { ctx.cleanup(); } catch { /* ignore */ } ctx.cleanup = null; }
  const h = (location.hash || '#profiles').slice(1);
  let tab = 'profiles';
  delete ctx.id; delete ctx.editId;
  if (h.startsWith('p-')) { tab = 'profiles'; ctx.id = h.slice(2); renderPersonal(main, ctx); }
  else if (h.startsWith('edit-')) { tab = 'profiles'; ctx.editId = h.slice(5); renderProfiles(main, ctx); }
  else if (h === 'pair') { tab = 'pair'; renderPair(main, ctx); }
  else if (h === 'learn') { tab = 'learn'; renderLearn(main, ctx); }
  else if (h === 'settings') { tab = 'settings'; renderSettings(main, ctx); }
  else renderProfiles(main, ctx);
  $$('.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
  if (!h.startsWith('p-') || !ctx.keepScroll) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ });
}
