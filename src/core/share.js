// Move profiles between devices without a server: profiles → compact JSON → deflate → base64url.
// The code travels in the link's #fragment, which browsers never send to the web server.
import { L } from './i18n.js';
const FIELDS = p => [p.id, p.name, p.gender === 'F' ? 'F' : 'M', p.calendar === 'lunar' ? 'l' : 's', p.leap ? 1 : 0, p.date, p.time || '',
  p.place?.name || '', p.place?.lon === '' || p.place?.lon == null ? '' : p.place.lon, p.place?.tz ?? 8, p.place?.dst ? 1 : 0, p.note || ''];
const UNFIELDS = a => ({ id: a[0], name: a[1], gender: a[2], calendar: a[3] === 'l' ? 'lunar' : 'solar', leap: !!a[4], date: a[5], time: a[6],
  place: { name: a[7], lon: a[8], tz: a[9], dst: !!a[10] }, note: a[11] || '' });

const b64url = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64url = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

export async function encodeProfiles(list) {
  const json = new TextEncoder().encode(JSON.stringify({ v: 1, p: list.map(FIELDS) }));
  if (canZip()) { try { return 'z' + b64url(await pipe(json, new CompressionStream('deflate-raw'))); } catch { /* fall through */ } }
  return 'j' + b64url(json);
}

export async function decodeProfiles(code) {
  code = String(code || '').trim();
  const m = code.match(/[#&?]import=([A-Za-z0-9_-]+)/); // a whole link was pasted
  if (m) code = m[1];
  if (!/^[zj][A-Za-z0-9_-]+$/.test(code)) throw new Error(L('这不是档案分享码', "This isn't a profile share code"));
  let bytes = unb64url(code.slice(1));
  if (code[0] === 'z') {
    if (!canZip()) throw new Error(L('这个浏览器太旧，无法解开分享码。请改用备份文件。', 'This browser is too old to open share codes. Use a backup file instead.'));
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  }
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (data?.v !== 1 || !Array.isArray(data.p)) throw new Error(L('分享码的版本不认识', "This share code's version isn't recognised"));
  return data.p.map(UNFIELDS).filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.date));
}

export const shareLink = code => `${location.origin}${location.pathname}#import=${code}`;
