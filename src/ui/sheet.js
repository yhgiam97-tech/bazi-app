// Bottom sheet (phones) / dialog (wide screens), the share sheet, and the import preview.
import qrcode from '../../vendor/qrcode.mjs';
import { encodeProfiles, decodeProfiles, shareLink } from '../core/share.js';
import { store, sanitize } from './store.js';
import { esc, copyText } from './components.js';
import { startScanner, scanImageFile } from './scan.js';
import { L } from '../core/i18n.js';

export function openSheet(title, bodyHtml, onMount) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.setAttribute('aria-label', title);
  d.innerHTML = `<div class="sheet-in"><div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head"><h2>${esc(title)}</h2><button type="button" class="iconbtn" data-close aria-label="${L('关闭', 'Close')}">${ICON.close}</button></div>
    <div class="sheet-body">${bodyHtml}</div></div>`;
  document.body.appendChild(d);
  const close = () => { d.classList.add('closing'); setTimeout(() => { d.close(); d.remove(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) close(); });
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.showModal();
  onMount?.(d, close);
  return { el: d, close };
}

export const ICON = {
  close: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
  share: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V3M6.5 6.5L10 3l3.5 3.5M4 10v6h12v-6"/></svg>',
  more: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg>',
  edit: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 16l1-4 8-8 3 3-8 8z"/></svg>',
  trash: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10"/></svg>',
  copy: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="2"/><path d="M4 13V5a1 1 0 0 1 1-1h8"/></svg>',
  file: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h7l3 3v11H5z"/><path d="M12 3v3h3"/></svg>',
  scan: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V4h3M14 4h3v3M17 13v3h-3M6 16H3v-3M3 10h14"/></svg>',
  image: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 13l4-4 4 4 2-2 4 4"/><circle cx="13" cy="8" r="1.3"/></svg>',
  chev: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>',
};

export function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="${L('分享链接的二维码', 'QR code for the share link')}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

const today = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
function backupBlob(list) {
  const json = JSON.stringify({ app: 'bazi-app', version: 1, profiles: list, settings: store.settings }, null, 2);
  return new Blob([json], { type: 'application/json' });
}

export async function shareProfiles(list, label) {
  const code = await encodeProfiles(list);
  const link = shareLink(code);
  let qr = '';
  try { qr = qrSvg(link); } catch { qr = `<p class="note">${L('档案太多，二维码放不下。请用下面的链接或备份文件。', 'Too many charts to fit in a QR code. Use the link or a backup file below.')}</p>`; }
  const canShare = !!navigator.share;
  const file = new File([backupBlob(list)], L(`八字档案-${today()}.json`, `bazi-charts-${today()}.json`), { type: 'application/json' });
  const canShareFile = !!navigator.canShare?.({ files: [file] });
  openSheet(L('分享到其他设备', 'Share to another device'), `
    <p class="sheet-sub">${esc(label)}</p>
    <div class="share-qr">${qr}</div>
    <p class="note center">${L('在另一台设备上打开八字命盘，点"扫码导入"扫这个码。<br>没装应用的话，用相机扫码也行：会在浏览器里打开。', 'On the other device, open 八字命盘 and tap "Scan to import" to scan this code.<br>Without the app, the camera works too: the link opens in the browser.')}</p>
    <div class="share-acts">
      ${canShare ? `<button type="button" class="btn" id="shLink">${ICON.share}${L('发送链接…', 'Send link…')}</button>` : ''}
      <button type="button" class="btn ${canShare ? 'ghost' : ''}" id="shCopy">${ICON.copy}${L('复制链接', 'Copy link')}</button>
      <button type="button" class="btn ghost" id="shFile">${ICON.file}${canShareFile ? L('发送备份文件…', 'Send backup file…') : L('下载备份文件', 'Download backup file')}</button>
    </div>
    <p class="note" id="shMsg" role="status"></p>
    <p class="note">${L('链接里带着生日信息，只发给你信任的人。链接本身不经过任何服务器：数据在"#"后面，网站收不到。', 'The link carries birth details, so only send it to people you trust. It never passes through a server: the data sits after the "#", which the website never receives.')}</p>`, d => {
    const msg = t => { d.querySelector('#shMsg').textContent = t; };
    d.querySelector('#shLink')?.addEventListener('click', async () => {
      try { await navigator.share({ title: L('八字档案', 'Bazi charts'), text: L(`${label}（用八字命盘打开）`, `${label} (open with 八字命盘)`), url: link }); } catch { /* cancelled */ }
    });
    d.querySelector('#shCopy').addEventListener('click', async e => { msg(await copyText(link) ? L('链接已复制。', 'Link copied.') : L('复制失败，请长按二维码下面的链接。', "Couldn't copy. Try a backup file instead.")); });
    d.querySelector('#shFile').addEventListener('click', async () => {
      if (canShareFile) { try { await navigator.share({ files: [file], title: L('八字档案备份', 'Bazi charts backup') }); return; } catch { /* cancelled or refused: fall back to download */ } }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      msg(L('备份文件已保存。在另一台设备上用"导入"打开它。', 'Backup file saved. Open it with "Other ways to import" on the other device.'));
    });
  });
}

// Import from a scanned QR code, a pasted code/link or a backup file: preview first, then merge.
export function importSheet(onDone) {
  openSheet(L('从其他设备导入', 'Import from another device'), `
    <div class="share-acts">
      <button type="button" class="btn" id="imScan">${ICON.scan}${L('扫码导入', 'Scan to import')}</button>
      <label class="btn ghost file">${ICON.file}${L('选择备份文件', 'Choose a backup file')}<input type="file" id="imFile" accept="application/json,.json"></label>
    </div>
    <label class="fld">${L('或者粘贴分享链接', 'Or paste a share link')}<textarea id="imCode" rows="3" placeholder="https://…#import=…"></textarea></label>
    <div class="share-acts"><button type="button" class="btn ghost" id="imGo">${L('读取链接', 'Read link')}</button></div>
    <p class="note" id="imMsg" role="status"></p><div id="imPrev"></div>`, (d, close) => {
    const msg = t => { d.querySelector('#imMsg').textContent = t; };
    const show = list => previewInto(d.querySelector('#imPrev'), list, () => { close(); onDone?.(); });
    const readCode = async quiet => {
      try { show(await decodeProfiles(d.querySelector('#imCode').value)); msg(''); } catch (e) { if (!quiet) msg(e.message); }
    };
    d.querySelector('#imScan').addEventListener('click', () => { close(); setTimeout(() => scanSheet(onDone), 200); });
    d.querySelector('#imGo').addEventListener('click', () => readCode(false));
    // a pasted link reads itself
    d.querySelector('#imCode').addEventListener('input', e => { if (/import=|^[zj][A-Za-z0-9_-]{16,}$/.test(e.target.value.trim())) readCode(true); });
    d.querySelector('#imFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const data = JSON.parse(await f.text()); const list = Array.isArray(data) ? data : data.profiles; if (!Array.isArray(list)) throw new Error(L('文件里没有档案列表', 'No list of charts in this file')); show(list); msg(''); }
      catch (err) { msg(L('读不了这个文件：', "Can't read this file: ") + err.message); }
    });
  });
}

// Camera scanner inside the app, so the profiles land in this app's storage (not Safari's).
export function scanSheet(onDone) {
  openSheet(L('扫码导入', 'Scan to import'), `
    <div class="scan-box" id="scBox"><video id="scVid" playsinline muted aria-label="${L('相机画面', 'Camera view')}"></video><div class="scan-aim" aria-hidden="true"></div></div>
    <p class="note center" id="scMsg" role="status">${L('正在打开相机…', 'Opening the camera…')}</p>
    <div class="share-acts" id="scActs">
      <label class="btn ghost file">${ICON.image}${L('从相册选二维码图片', 'Pick a QR picture')}<input type="file" id="scImg" accept="image/*"></label>
      <button type="button" class="btn ghost" id="scPaste">${ICON.copy}${L('改用粘贴链接', 'Paste a link instead')}</button>
    </div>
    <div id="scPrev"></div>`, (d, close) => {
    let stop = null;
    const $d = q => d.querySelector(q);
    const msg = t => { $d('#scMsg').textContent = t; };
    d.addEventListener('close', () => stop?.());
    const found = async text => {
      let list;
      try { list = await decodeProfiles(text); } catch { msg(L('这个二维码不是八字命盘的分享码。请扫"分享到其他设备"里的二维码。', 'This QR code is not a 八字命盘 share code. Scan the one under "Share to another device".')); return false; }
      stop?.();
      $d('#scBox').hidden = true; $d('#scActs').hidden = true;
      msg(L(`找到 ${list.length} 份档案。勾选后导入。`, `Found ${list.length} chart${list.length === 1 ? '' : 's'}. Tick the ones to import.`));
      previewInto($d('#scPrev'), list, () => { close(); onDone?.(); });
      return true;
    };
    startScanner($d('#scVid'), found)
      .then(s => { stop = s; if (!d.isConnected || !d.open) s(); else if ($d('#scBox').hidden === false) msg(L('把二维码放进框里，认出来会自动读取。', 'Put the QR code inside the frame. It reads automatically.')); })
      .catch(e => { $d('#scBox').hidden = true; msg(e.message); });
    $d('#scImg').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      msg(L('正在识别图片…', 'Reading the picture…'));
      try { const text = await scanImageFile(f); if (!text) { msg(L('图片里没有认出二维码。换一张清楚一点的截图试试。', 'No QR code found in this picture. Try a sharper screenshot.')); return; } await found(text); }
      catch (err) { msg(L('读不了这张图片：', "Can't read this picture: ") + (err.message || '')); }
    });
    $d('#scPaste').addEventListener('click', () => { close(); setTimeout(() => importSheet(onDone), 200); });
  });
}

export function previewInto(box, list, onDone) {
  const rows = list.map(sanitize);
  if (!rows.length) { box.innerHTML = `<p class="note">${L('没有找到可以导入的档案。', 'No charts to import.')}</p>`; return; }
  box.innerHTML = `<ul class="im-list">${rows.map((p, i) => { const ex = store.get(p.id); return `<li><label class="inline"><input type="checkbox" data-i="${i}" checked><span><b>${esc(p.name)}</b><small>${esc(p.date)} ${esc(p.time || L('时辰未知', 'hour unknown'))}　${ex ? L('会更新已有档案', 'updates an existing chart') : L('新档案', 'new')}</small></span></label></li>`; }).join('')}</ul>
    <button type="button" class="btn wide" id="imSave">${L('导入所选的档案', 'Import the selected charts')}</button>`;
  box.querySelector('#imSave').addEventListener('click', () => {
    let n = 0;
    box.querySelectorAll('input[data-i]').forEach(c => { if (c.checked) { store.upsert(rows[+c.dataset.i]); n++; } });
    box.innerHTML = `<p class="note">${L(`已导入 ${n} 份档案。`, `Imported ${n} chart${n === 1 ? '' : 's'}.`)}</p>`;
    setTimeout(onDone, 500);
  });
}

// #import=<code> page: what a scanned QR code or a shared link opens
const inInstalledApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;

export async function renderImport(root, code) {
  const inApp = inInstalledApp();
  root.innerHTML = `<section class="page"><header class="ph"><h1>${L('导入档案', 'Import charts')}</h1><p>${L('这是从另一台设备分享过来的档案。导入后只保存在这台设备上。', 'These charts were shared from another device. Once imported, they are kept on this device only.')}</p></header>
    ${inApp ? '' : `<div class="panel app-hint" id="appHint">
      <h2>${L('用的是主屏幕上的八字命盘？', 'Using 八字命盘 from your home screen?')}</h2>
      <p>${L('主屏幕上的应用和浏览器各存一份档案。在这里导入，档案只会出现在浏览器里，主屏幕应用里看不到。', "The home-screen app and the browser keep separate charts. Importing here puts them in the browser only; the home-screen app won't see them.")}</p>
      <p>${L('要导入到应用里：打开主屏幕上的八字命盘，在"命盘"页点<b>扫码导入</b>，再扫一次二维码。也可以复制这个链接，到应用的"命盘"页点"其他导入方式"粘贴。', 'To import into the app: open 八字命盘 from your home screen, tap <b>Scan to import</b> on the Charts page and scan the code again. Or copy this link and paste it under "Other ways to import" in the app.')}</p>
      <div class="actions"><button type="button" class="btn ghost" id="cpLink">${ICON.copy}${L('复制链接', 'Copy link')}</button></div>
      <p class="note" id="cpMsg" role="status"></p>
    </div>`}
    <div class="panel" id="imBox">${inApp ? '' : `<h2>${L('只导入到这个浏览器', 'Import into this browser only')}</h2>`}<div id="imIn"><p class="note">${L('正在读取…', 'Reading…')}</p></div></div></section>`;
  root.querySelector('#cpLink')?.addEventListener('click', async () => {
    root.querySelector('#cpMsg').textContent = await copyText(location.href) ? L('链接已复制。现在打开主屏幕上的八字命盘。', 'Link copied. Now open 八字命盘 from your home screen.') : L('复制失败。请从地址栏复制这个链接。', "Couldn't copy. Copy the link from the address bar instead.");
  });
  const box = root.querySelector('#imIn');
  try {
    const list = await decodeProfiles(code);
    previewInto(box, list, () => location.replace('#profiles'));
  } catch (e) {
    box.innerHTML = `<p class="warn">${esc(e.message)}</p><p><a class="btn ghost" href="#profiles">${L('回到档案', 'Back to charts')}</a></p>`;
  }
}
