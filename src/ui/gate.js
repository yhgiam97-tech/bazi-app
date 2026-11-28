// Landing page with a shared access password.
// This is a soft gate for a static site: it keeps casual visitors out, but the app's code is public.
// Only a salted SHA-256 of the password is stored here, never the password itself.
import { createWheel } from './wheel.js';
import { L, getLang } from '../core/i18n.js';

const KEY = 'bazi.access.v1';
const SALT = 'bazi-app/gate/v1:';
export const GATE_HASH = '8068b8028181199cbe47d020406151782f722f8483ada1c347505153a3dede25';

let openThisVisit = false; // works even where storage is blocked (some private-browsing modes)
export function isUnlocked() {
  if (openThisVisit) return true;
  try { return localStorage.getItem(KEY) === GATE_HASH; } catch { return false; }
}
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function renderGate(main, onOpen, onLang) {
  document.body.classList.add('locked');
  const lang = getLang();
  main.innerHTML = `
  <section class="gate">
    <div class="gate-lang" role="radiogroup" aria-label="语言 Language">
      <button type="button" role="radio" aria-checked="${lang === 'zh'}" data-lang="zh" lang="zh-CN">中文</button>
      <button type="button" role="radio" aria-checked="${lang === 'en'}" data-lang="en" lang="en">English</button></div>
    <div class="gate-hero">
      <div class="gate-wheel" id="gateWheel"></div>
      <div class="gate-copy">
        <h1>八字命盘</h1>
        <p class="gate-lede">${L('排四柱，看大运和每一年的运势，给两个人合婚、挑时间。每条规则都公开写明出处。', 'Bazi (Four Pillars) charts: your luck pillars and every year ahead, matching two people, and picking good times. Every rule shows its source.')}</p>
        <form class="gate-form" id="gateForm" novalidate>
          <label for="gatePw">${L('访问密码', 'Access password')}</label>
          <div class="gate-row">
            <input id="gatePw" name="password" type="password" autocomplete="current-password" required aria-describedby="gateErr">
            <button type="submit" class="btn">${L('进入', 'Enter')}</button>
          </div>
          <p class="gate-err" id="gateErr" role="alert"></p>
          <p class="gate-hint">${L('这是私人分享的版本，密码请向分享链接给你的人要。', 'This is a privately shared copy. Ask the person who sent you the link for the password.')}</p>
        </form>
      </div>
    </div>
    <ul class="gate-feats">${L(`
      <li><b>命盘与流年</b>四柱、十神、神煞；在地支盘上看每一年和命局的合冲，附事业、财富、感情的评分和理由。</li>
      <li><b>合婚</b>两张命盘之间的合冲连线、五行互补，以及两人都走强的年份和月份。</li>
      <li><b>学习</b>十神速查、地支关系、术语表，规则都对照过《三命通会》《渊海子平》。</li>`, `
      <li><b>Chart and years</b>Four pillars, ten gods, symbolic stars. See how each year harmonises or clashes with your chart on the branch wheel, with career, wealth and love ratings and their reasons.</li>
      <li><b>Match</b>Harmony and clash lines between two charts, how your elements complement each other, and the years and months that are strong for both.</li>
      <li><b>Learn</b>Ten-god lookup, branch relations and a glossary. The rules are checked against 《三命通会》 and 《渊海子平》.</li>`)}
    </ul>
    <p class="gate-note">${L('你输入的生日只保存在这台设备的浏览器里，不会上传。强弱、用神和各项评分是公开的启发式方法，仅供学习参考。', 'The birth details you enter stay in this browser on this device and are never uploaded. Strength, useful elements and the scores are open heuristics, for learning only.')}</p>
  </section>`;
  main.querySelectorAll('.gate-lang [data-lang]').forEach(b => b.addEventListener('click', () => { if (b.dataset.lang !== getLang()) onLang?.(b.dataset.lang); }));
  try {
    const w = createWheel(main.querySelector('#gateWheel'), { title: L('地支盘：午在上、子在下', 'Branch wheel: 午 at the top, 子 at the bottom') });
    w.setNatal([{ zhi: '申', labels: [L('年', 'Y')] }, { zhi: '寅', labels: [L('日', 'D')] }, { zhi: '卯', labels: [L('时', 'H')] }],
      [{ type: '六冲', tone: 'bad', zhis: ['申', '寅'] }]);
    const y = new Date().getFullYear(), k = y - 4;
    const gz = '甲乙丙丁戊己庚辛壬癸'[((k % 10) + 10) % 10] + '子丑寅卯辰巳午未申酉戌亥'[((k % 12) + 12) % 12];
    setTimeout(() => w.setPeriod({ zhi: gz[1], top: String(y), mid: gz, sub: L('今年', 'this year'), relations: [] }), 700);
  } catch { /* the wheel is decoration here */ }
  const form = main.querySelector('#gateForm'), pw = main.querySelector('#gatePw'), err = main.querySelector('#gateErr');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!pw.value) { err.textContent = L('请输入访问密码。', 'Enter the access password.'); pw.focus(); return; }
    if (!crypto?.subtle) { err.textContent = L('这个浏览器无法验证密码。请用 https 链接打开。', "This browser can't check the password. Open the https link."); return; }
    if (await sha256(SALT + pw.value.trim()) === GATE_HASH) {
      openThisVisit = true;
      try { localStorage.setItem(KEY, GATE_HASH); } catch { /* still open for this visit */ }
      document.body.classList.remove('locked');
      onOpen();
    } else {
      err.textContent = L('密码不对。请检查大小写，或向分享链接给你的人确认。', 'Wrong password. Check upper and lower case, or ask the person who sent you the link.');
      pw.select();
    }
  });
  pw.focus({ preventScroll: true });
}
