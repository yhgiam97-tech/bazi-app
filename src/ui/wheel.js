// 地支盘: the 12 branches on a ring, 午 at the top and 子 at the bottom (南上北下, 左东右西).
// Relations are drawn as geometry: 六合 are parallel chords, 六冲 are diameters, 三合 are triangles.
// A period (流年 / 流月) marker travels round the ring and its relations draw in.
import { L } from '../core/i18n.js';
import { ZHI, zi, WX_KEY, zhiWx } from '../core/tables.js';
import { esc } from './components.js';

const C = 160, R_OUT = 152, R_IN = 114, R_CH = 133, R_LAB = 103, R_ANC = 88;
const NS = 'http://www.w3.org/2000/svg';
const ang = z => 90 + 30 * zi(z);
const pt = (z, r) => { const a = (ang(z) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
const f = n => n.toFixed(1);
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const DOTTED = ['六害', '相刑', '六破', '三刑', '自刑'];

// relation → svg markup. rel = { type, tone, zhis:[...], minor }
function relShape(rel, cls) {
  const zs = [...new Set(rel.zhis)];
  const style = DOTTED.includes(rel.type) ? ' dot' : '';
  const k = `w-rel ${esc(rel.tone)}${style}${rel.minor ? ' minor' : ''} ${cls}`;
  const pl = style ? '' : ' pathLength="1"'; // dotted lines keep real units so the dots stay evenly spaced
  if (zs.length === 1) { const [x, y] = pt(zs[0], R_ANC); return `<circle class="${k} same" cx="${f(x)}" cy="${f(y)}" r="9"${pl}/>`; }
  if (zs.length === 3) {
    const p = zs.map(z => pt(z, R_ANC));
    return `<path class="${k} tri" d="M${p.map(q => q.map(f).join(' ')).join('L')}Z"${pl}/>`;
  }
  const [a, b] = zs.map(z => pt(z, R_ANC));
  return `<path class="${k}" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"${pl}/>`;
}

export function createWheel(host, { title = L('地支盘', 'Branch wheel') } = {}) {
  const sep = ZHI.map(z => { const a = ((ang(z) + 15) * Math.PI) / 180; return `<line class="w-sep" x1="${f(C + R_IN * Math.cos(a))}" y1="${f(C + R_IN * Math.sin(a))}" x2="${f(C + R_OUT * Math.cos(a))}" y2="${f(C + R_OUT * Math.sin(a))}"/>`; }).join('');
  const chars = ZHI.map(z => { const [x, y] = pt(z, R_CH); return `<text class="w-ch ${WX_KEY[zhiWx(z)]}" data-z="${z}" x="${f(x)}" y="${f(y)}" style="--i:${(zi(z) + 6) % 12}">${z}</text>`; }).join('');
  host.innerHTML = `<svg class="wheel intro" viewBox="0 0 320 320" role="img" aria-label="${esc(title)}">
    <circle class="w-face" cx="${C}" cy="${C}" r="${R_CH}"/>
    <circle class="w-edge" cx="${C}" cy="${C}" r="${R_OUT}"/><circle class="w-edge" cx="${C}" cy="${C}" r="${R_IN}"/>
    ${sep}
    <g class="w-natal"></g><g class="w-period"></g>
    <g class="w-dayun" style="display:none"><circle cx="${C + R_CH}" cy="${C}" r="18"/></g>
    <g class="w-mark" style="display:none"><circle cx="${C + R_CH}" cy="${C}" r="18"/></g>
    <g class="w-chars">${chars}</g><g class="w-labs"></g>
    <g class="w-center"></g></svg>`;
  const svg = host.firstElementChild, $g = s => svg.querySelector(s);
  const state = { mark: null, dayun: null };
  const rotateTo = (g, key, z) => {
    if (!z) { g.style.display = 'none'; state[key] = null; return; }
    const target = ang(z);
    const first = state[key] == null || g.style.display === 'none';
    let cur = first ? target : state[key];
    cur += ((((target - cur) % 360) + 540) % 360) - 180;
    state[key] = cur;
    g.style.display = '';
    if (first) { g.style.transition = 'none'; g.style.transform = `rotate(${cur}deg)`; g.getBoundingClientRect(); g.style.transition = ''; }
    else g.style.transform = `rotate(${cur}deg)`;
  };
  const drawIn = (group, delay) => {
    const els = [...group.querySelectorAll('.w-rel')];
    if (reduced()) return;
    els.forEach((el, i) => {
      el.classList.add('pre');
      el.style.transitionDelay = `${delay + i * 70}ms`;
    });
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(el => el.classList.remove('pre'))));
  };
  setTimeout(() => svg.classList.remove('intro'), 1400);
  return {
    el: svg,
    // points: [{ zhi, labels: ['年','日'] }]; relations: [{ type, tone, zhis, minor }]
    setNatal(points, relations) {
      const on = new Set(points.map(p => p.zhi));
      svg.querySelectorAll('.w-ch').forEach(t => t.classList.toggle('on', on.has(t.dataset.z)));
      $g('.w-labs').innerHTML = points.map(p => { const [x, y] = pt(p.zhi, R_LAB); return `<text class="w-lab" x="${f(x)}" y="${f(y)}">${esc(p.labels.join(''))}</text>`; }).join('');
      $g('.w-natal').innerHTML = relations.map(r => relShape(r, 'natal')).join('');
    },
    // period: { zhi, top, mid, sub, relations } or null
    setPeriod(p) {
      const g = $g('.w-period'), mark = $g('.w-mark'), center = $g('.w-center');
      svg.classList.toggle('has-period', !!p);
      if (!p) { g.innerHTML = ''; center.innerHTML = ''; rotateTo(mark, 'mark', null); return; }
      const moved = state.mark != null && ang(p.zhi) !== (((state.mark % 360) + 360) % 360);
      rotateTo(mark, 'mark', p.zhi);
      g.innerHTML = p.relations.map(r => relShape(r, 'per')).join('');
      drawIn(g, moved ? 380 : 60);
      center.innerHTML = `<g class="w-ctext">${p.top ? `<text class="w-top" x="${C}" y="${C - 34}">${esc(p.top)}</text>` : ''}<text class="w-gz" x="${C}" y="${C + 4}">${esc(p.mid)}</text>${p.sub ? `<text class="w-sub" x="${C}" y="${C + 42}">${esc(p.sub)}</text>` : ''}</g>`;
      svg.querySelectorAll('.w-ch').forEach(t => t.classList.toggle('cur', t.dataset.z === p.zhi));
    },
    setDayun(z) { rotateTo($g('.w-dayun'), 'dayun', z); },
  };
}

// helpers to turn engine relations into wheel relations
export const toWheelRel = r => ({ type: r.type, tone: r.tone, minor: !!r.minor, zhis: r.items.filter(i => i.part === 'zhi').map(i => i.char), name: r.name, rule: r.rule });
export function natalPoints(chart) {
  const by = {};
  for (const [c, lab] of [['y', L('年', 'Y')], ['m', L('月', 'M')], ['d', L('日', 'D')], ['h', L('时', 'H')]]) {
    const p = chart.pillars[c];
    if (p) (by[p.zhi] = by[p.zhi] || []).push(lab);
  }
  return Object.entries(by).map(([zhi, labels]) => ({ zhi, labels }));
}
