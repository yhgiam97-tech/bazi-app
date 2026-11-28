// QR scanning inside the app. On iPhone a QR code scanned with the Camera app always opens in Safari,
// and Safari keeps its own storage, separate from the home-screen app. Scanning here imports into this app.
// Uses the built-in BarcodeDetector where there is one (Chrome on Android); otherwise jsQR (vendor/jsQR.js), loaded on demand.

import { L } from '../core/i18n.js';

const JSQR_URL = new URL('../../vendor/jsQR.js', import.meta.url).href;
let jsqrLoading = null;

function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  return jsqrLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = JSQR_URL; s.async = true;
    s.onload = () => (window.jsQR ? resolve(window.jsQR) : reject(new Error(L('扫码组件没有加载成功。', "The scanner didn't load."))));
    s.onerror = () => { jsqrLoading = null; reject(new Error(L('扫码组件没有加载成功。请联网后再试一次。', "The scanner didn't load. Connect to the internet and try again."))); };
    document.head.appendChild(s);
  });
}

async function nativeDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const formats = await window.BarcodeDetector.getSupportedFormats?.();
    if (formats && !formats.includes('qr_code')) return null;
    const bd = new window.BarcodeDetector({ formats: ['qr_code'] });
    return async src => (await bd.detect(src))[0]?.rawValue || null;
  } catch { return null; }
}

// Returns detect(source) → text or null. source: a <video>, an <img> or an ImageBitmap.
async function makeDetector() {
  const native = await nativeDetector();
  if (native) return native;
  const jsQR = await loadJsQR();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (src, max = 900) => {
    const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
    if (!w || !h) return null;
    const k = Math.min(1, max / Math.max(w, h));
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data || null;
  };
}

export const cameraAvailable = () => !!navigator.mediaDevices?.getUserMedia;

function cameraError(e) {
  const n = e?.name || '';
  if (n === 'NotAllowedError' || n === 'SecurityError') return L('没有相机权限。请在系统设置里允许八字命盘使用相机，或者改用下面的图片/粘贴。', 'No camera permission. Allow 八字命盘 to use the camera in your settings, or use a picture or paste a link below.');
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return L('这台设备上没有找到相机。', 'No camera found on this device.');
  if (n === 'NotReadableError') return L('相机正被别的应用占用。关掉它再试。', 'Another app is using the camera. Close it and try again.');
  return L('相机打不开：', "Can't open the camera: ") + (e?.message || n || L('未知原因', 'unknown reason'));
}

// Start the camera into `video` and call onText(text) for each code seen. onText returns true to stop.
// Resolves to a stop() function. Rejects with a readable message.
export async function startScanner(video, onText) {
  if (!cameraAvailable()) throw new Error(L('这个浏览器不能打开相机。请改用下面的图片或粘贴链接。', "This browser can't open the camera. Use a picture or paste a link below."));
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch (e) { throw new Error(cameraError(e)); }
  video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = stream;
  let stopped = false;
  const stop = () => { if (stopped) return; stopped = true; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  try { await video.play(); } catch { /* autoplay with a muted stream is allowed; ignore */ }
  let detect;
  try { detect = await makeDetector(); } catch (e) { stop(); throw e; }
  let last = 0, busy = false;
  const tick = async t => {
    if (stopped) return;
    if (!busy && t - last > 140 && video.readyState >= 2) {
      busy = true; last = t;
      try {
        const text = await detect(video);
        if (text && !stopped && await onText(text)) { stop(); return; }
      } catch { /* a frame that fails to decode: try the next one */ }
      busy = false;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return stop;
}

// Read a QR code from a photo or screenshot.
export async function scanImageFile(file) {
  const detect = await makeDetector();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async'; img.src = url;
    await img.decode();
    return (await detect(img, 1600)) || null;
  } finally { URL.revokeObjectURL(url); }
}
