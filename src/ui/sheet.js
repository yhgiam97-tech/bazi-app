// Bottom sheet (phones) / dialog (wide screens), the share sheet, and the import preview.
import qrcode from '../../vendor/qrcode.mjs';
import { encodeProfiles, decodeProfiles, shareLink } from '../core/share.js';
import { store, sanitize } from './store.js';
import { esc, copyText } from './components.js';

export function openSheet(title, bodyHtml, onMount) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.setAttribute('aria-label', title);
  d.innerHTML = `<div class="sheet-in"><div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head"><h2>${esc(title)}</h2><button type="button" class="iconbtn" data-close aria-label="关闭">${ICON.close}</button></div>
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
  chev: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>',
};

export function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="分享链接的二维码" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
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
  try { qr = qrSvg(link); } catch { qr = '<p class="note">档案太多，二维码放不下。请用下面的链接或备份文件。</p>'; }
  const canShare = !!navigator.share;
  const file = new File([backupBlob(list)], `八字档案-${today()}.json`, { type: 'application/json' });
  const canShareFile = !!navigator.canShare?.({ files: [file] });
  openSheet(`分享到其他设备`, `
    <p class="sheet-sub">${esc(label)}</p>
    <div class="share-qr">${qr}</div>
    <p class="note center">用另一台手机的相机扫码，打开后输入访问密码，再点"导入"。</p>
    <div class="share-acts">
      ${canShare ? `<button type="button" class="btn" id="shLink">${ICON.share}发送链接…</button>` : ''}
      <button type="button" class="btn ${canShare ? 'ghost' : ''}" id="shCopy">${ICON.copy}复制链接</button>
      <button type="button" class="btn ghost" id="shFile">${ICON.file}${canShareFile ? '发送备份文件…' : '下载备份文件'}</button>
    </div>
    <p class="note" id="shMsg" role="status"></p>
    <p class="note">链接里带着生日信息，只发给你信任的人。链接本身不经过任何服务器：数据在"#"后面，网站收不到。</p>`, d => {
    const msg = t => { d.querySelector('#shMsg').textContent = t; };
    d.querySelector('#shLink')?.addEventListener('click', async () => {
      try { await navigator.share({ title: '八字档案', text: `${label}（用八字命盘打开）`, url: link }); } catch { /* cancelled */ }
    });
    d.querySelector('#shCopy').addEventListener('click', async e => { msg(await copyText(link) ? '链接已复制。' : '复制失败，请长按二维码下面的链接。'); });
    d.querySelector('#shFile').addEventListener('click', async () => {
      if (canShareFile) { try { await navigator.share({ files: [file], title: '八字档案备份' }); return; } catch { /* cancelled or refused: fall back to download */ } }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      msg('备份文件已保存。在另一台设备上用"导入"打开它。');
    });
  });
}

// Import from a pasted code/link or a backup file: preview first, then merge.
export function importSheet(onDone) {
  openSheet('从其他设备导入', `
    <label class="fld">粘贴分享链接或分享码<textarea id="imCode" rows="3" placeholder="https://…#import=…"></textarea></label>
    <div class="share-acts"><button type="button" class="btn" id="imGo">读取</button><label class="btn ghost file">${ICON.file}选择备份文件<input type="file" id="imFile" accept="application/json,.json"></label></div>
    <p class="note" id="imMsg" role="status"></p><div id="imPrev"></div>`, (d, close) => {
    const msg = t => { d.querySelector('#imMsg').textContent = t; };
    const show = list => previewInto(d.querySelector('#imPrev'), list, () => { close(); onDone?.(); });
    d.querySelector('#imGo').addEventListener('click', async () => {
      try { show(await decodeProfiles(d.querySelector('#imCode').value)); msg(''); } catch (e) { msg(e.message); }
    });
    d.querySelector('#imFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const data = JSON.parse(await f.text()); const list = Array.isArray(data) ? data : data.profiles; if (!Array.isArray(list)) throw new Error('文件里没有档案列表'); show(list); msg(''); }
      catch (err) { msg('读不了这个文件：' + err.message); }
    });
  });
}

export function previewInto(box, list, onDone) {
  const rows = list.map(sanitize);
  if (!rows.length) { box.innerHTML = '<p class="note">没有找到可以导入的档案。</p>'; return; }
  box.innerHTML = `<ul class="im-list">${rows.map((p, i) => { const ex = store.get(p.id); return `<li><label class="inline"><input type="checkbox" data-i="${i}" checked><span><b>${esc(p.name)}</b><small>${esc(p.date)} ${esc(p.time || '时辰未知')}　${ex ? '会更新已有档案' : '新档案'}</small></span></label></li>`; }).join('')}</ul>
    <button type="button" class="btn wide" id="imSave">导入所选的档案</button>`;
  box.querySelector('#imSave').addEventListener('click', () => {
    let n = 0;
    box.querySelectorAll('input[data-i]').forEach(c => { if (c.checked) { store.upsert(rows[+c.dataset.i]); n++; } });
    box.innerHTML = `<p class="note">已导入 ${n} 份档案。</p>`;
    setTimeout(onDone, 500);
  });
}

// #import=<code> page: what a scanned QR code or a shared link opens
export async function renderImport(root, code) {
  root.innerHTML = `<section class="page"><header class="ph"><h1>导入档案</h1><p>这是别人从另一台设备分享给你的档案。导入后只保存在这台设备上。</p></header><div class="panel" id="imBox"><p class="note">正在读取…</p></div></section>`;
  const box = root.querySelector('#imBox');
  try {
    const list = await decodeProfiles(code);
    previewInto(box, list, () => location.replace('#profiles'));
  } catch (e) {
    box.innerHTML = `<p class="warn">${esc(e.message)}</p><p><a class="btn ghost" href="#profiles">回到档案</a></p>`;
  }
}
