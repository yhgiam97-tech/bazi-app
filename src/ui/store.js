// Profiles and settings live only in this browser (localStorage). Export/import as JSON.
import { DEFAULT_SETTINGS } from '../core/config.js';

const KEY_P = 'bazi.profiles.v1', KEY_S = 'bazi.settings.v1', KEY_UI = 'bazi.ui.v1', KEY_L = 'bazi.lang.v1', KEY_T = 'bazi.theme.v1';
const read = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const store = {
  profiles: read(KEY_P, []),
  settings: { ...DEFAULT_SETTINGS, ...read(KEY_S, {}) },
  ui: read(KEY_UI, {}),
  // language is kept apart from the settings, so "恢复默认" doesn't switch it back
  lang: (() => { try { return localStorage.getItem(KEY_L) === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })(),
  // 外观: 'system' | 'light' | 'dark', also kept apart from the settings
  theme: (() => { try { const t = localStorage.getItem(KEY_T); return t === 'light' || t === 'dark' ? t : 'system'; } catch { return 'system'; } })(),
  saveTheme(t) { this.theme = t === 'light' || t === 'dark' ? t : 'system'; try { localStorage.setItem(KEY_T, this.theme); } catch { /* private mode */ } },
  saveLang(l) { this.lang = l === 'en' ? 'en' : 'zh'; try { localStorage.setItem(KEY_L, this.lang); } catch { /* private mode */ } },
  saveProfiles() { return write(KEY_P, this.profiles); },
  saveSettings() { return write(KEY_S, this.settings); },
  saveUi() { return write(KEY_UI, this.ui); },
  get(id) { return this.profiles.find(p => p.id === id); },
  upsert(p) {
    const i = this.profiles.findIndex(x => x.id === p.id);
    if (i >= 0) this.profiles[i] = p; else this.profiles.push(p);
    return this.saveProfiles();
  },
  remove(id) { this.profiles = this.profiles.filter(p => p.id !== id); return this.saveProfiles(); },
  resetSettings() { this.settings = { ...DEFAULT_SETTINGS }; this.saveSettings(); },
  exportJson() { return JSON.stringify({ app: 'bazi-app', version: 1, profiles: this.profiles, settings: this.settings }, null, 2); },
  importJson(text) {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data.profiles;
    if (!Array.isArray(list)) throw new Error('文件里没有档案列表');
    let added = 0, updated = 0;
    for (const p of list) {
      if (!p || !p.date || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) continue;
      const clean = sanitize(p);
      if (this.get(clean.id)) updated++; else added++;
      this.upsert(clean);
    }
    if (data.settings && typeof data.settings === 'object') { this.settings = { ...DEFAULT_SETTINGS, ...data.settings }; this.saveSettings(); }
    return { added, updated };
  },
};

export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function sanitize(p) {
  return {
    id: String(p.id || newId()).slice(0, 40),
    name: String(p.name || '未命名').slice(0, 40),
    gender: p.gender === 'F' ? 'F' : 'M',
    calendar: p.calendar === 'lunar' ? 'lunar' : 'solar',
    leap: !!p.leap,
    date: String(p.date),
    time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : '',
    place: {
      name: String(p.place?.name || '').slice(0, 40),
      lon: p.place?.lon === '' || p.place?.lon == null || Number.isNaN(Number(p.place?.lon)) ? '' : Number(p.place.lon),
      tz: Number.isFinite(Number(p.place?.tz)) ? Number(p.place.tz) : 8,
      dst: !!p.place?.dst,
    },
    note: String(p.note || '').slice(0, 300),
  };
}

// Two clearly fictional sample profiles for a first look.
export const SAMPLES = [
  { id: 'sample-a', name: '示例·阿明', nameEn: 'Example Ming', gender: 'M', calendar: 'solar', date: '1992-08-18', time: '07:20', place: { name: '吉隆坡', lon: 101.69, tz: 8, dst: false }, note: '示例数据' },
  { id: 'sample-b', name: '示例·小雨', nameEn: 'Example Yu', gender: 'F', calendar: 'solar', date: '1994-12-03', time: '21:45', place: { name: '上海', lon: 121.47, tz: 8, dst: false }, note: '示例数据' },
];
