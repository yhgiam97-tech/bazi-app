// Birthplace search box (ARIA combobox): type 中文, English or 拼音; pick a city or keep what you typed.
import { searchCities, findCity, cityInfo } from './cities.js';
import { esc } from './components.js';
import { L, isEn } from '../core/i18n.js';

export function cityFieldHtml(name) {
  return `<div class="combo">
    <label for="f-city">${L('出生地', 'Birthplace')}</label>
    <input id="f-city" type="text" role="combobox" aria-expanded="false" aria-controls="f-city-list" aria-autocomplete="list" aria-describedby="f-city-note"
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="40" value="${esc(name)}" placeholder="${L('例如 香港、Hong Kong、xianggang', 'e.g. Hong Kong, Kuala Lumpur, 香港')}">
    <ul id="f-city-list" class="combo-list" role="listbox" aria-label="${L('城市', 'Cities')}" hidden></ul>
  </div>`;
}

// lon/tz: the inputs to fill when a city is picked. onChange runs after any change.
export function wireCityField(root, { lon, tz, dst, note, onChange }) {
  const input = root.querySelector('#f-city'), list = root.querySelector('#f-city-list');
  let items = [], active = -1, startVal = input.value;
  const optId = i => `f-city-o${i}`;
  // while typing, only a known city's note; the "not in the list" help waits until the box is left
  const setNote = (typing = false) => {
    const c = findCity(input.value), typed = input.value.trim();
    if (c) note.textContent = cityInfo(c).note;
    else if (typed && !typing) note.innerHTML = L(`列表里没有"${esc(typed)}"，会按你输入的名字保存。请在下面填经度和时区：在地图应用里长按出生地，就能看到经度（东经为正，西经为负）。`,
      `"${esc(typed)}" isn't in the list, so it will be saved as you typed it. Fill in the longitude and time zone below: long-press the birthplace in a maps app to see its longitude (east is positive, west negative).`);
    else note.textContent = '';
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const open = () => {
    const typed = input.value.trim();
    items = searchCities(typed, 8);
    const exact = findCity(typed);
    let html = items.map((c, i) => {
      const x = cityInfo(c);
      return `<li id="${optId(i)}" role="option" aria-selected="false" data-i="${i}"><b>${esc(x.label)}</b><small>${esc(x.sub)}</small><span class="combo-tz">UTC${x.tz >= 0 ? '+' : ''}${x.tz}</span></li>`;
    }).join('');
    if (typed && !exact) html += `<li id="${optId(items.length)}" role="option" aria-selected="false" data-free="1" class="combo-free"><b>${L(`就用"${esc(typed)}"`, `Use "${esc(typed)}"`)}</b><small>${L('自己填经度和时区', 'fill in longitude and time zone yourself')}</small></li>`;
    if (!html) { close(); return; }
    list.innerHTML = (typed ? '' : `<li class="combo-head" role="presentation">${L('常用', 'Common')}</li>`) + html;
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); active = -1;
  };
  const options = () => [...list.querySelectorAll('[role=option]')];
  const pick = el => {
    if (!el) return;
    if (el.dataset.free) { close(); setNote(); onChange?.(); lon.focus(); return; }
    const c = items[+el.dataset.i], x = cityInfo(c);
    input.value = startVal = x.label; lon.value = x.lon; tz.value = x.tz;
    if (dst && !x.dstMatters) dst.checked = false; // never had summer time there
    close(); setNote(); onChange?.();
  };
  input.addEventListener('input', () => { open(); setNote(true); });
  input.addEventListener('focus', () => { startVal = input.value; open(); });
  input.addEventListener('keydown', e => {
    const opts = options();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) { open(); return; }
      const n = opts.length; if (!n) return;
      const cur = opts.findIndex(o => o.getAttribute('aria-selected') === 'true');
      const next = e.key === 'ArrowDown' ? (cur + 1) % n : (cur <= 0 ? n - 1 : cur - 1);
      opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === next)));
      input.setAttribute('aria-activedescendant', opts[next].id); opts[next].scrollIntoView({ block: 'nearest' });
      active = next;
    } else if (e.key === 'Enter') {
      if (!list.hidden && active >= 0) { e.preventDefault(); pick(opts[active]); }
      else if (!list.hidden && opts.length && !opts[0].dataset.free) { e.preventDefault(); pick(opts[0]); }
      else { e.preventDefault(); close(); }
    } else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); e.stopPropagation(); close(); } }
  });
  // keep focus in the input while tapping an option, so the keyboard doesn't jump
  list.addEventListener('pointerdown', e => { if (e.target.closest('[role=option]')) e.preventDefault(); });
  list.addEventListener('click', e => pick(e.target.closest('[role=option]')));
  input.addEventListener('blur', () => {
    setTimeout(() => {
      if (root.contains(document.activeElement) && document.activeElement === input) return;
      close();
      // typed a known name without picking it: fill it in anyway (only if the text changed, so a hand-edited longitude survives)
      const c = input.value !== startVal && findCity(input.value);
      if (c) { const x = cityInfo(c); input.value = x.label; lon.value = x.lon; tz.value = x.tz; if (dst && !x.dstMatters) dst.checked = false; startVal = x.label; onChange?.(); }
      setNote();
    }, 120);
  });
  setNote();
}
