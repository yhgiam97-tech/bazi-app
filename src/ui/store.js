// Profiles and settings live only in this browser (localStorage). Export/import as JSON.
import { DEFAULT_SETTINGS } from '../core/config.js';

const KEY_P = 'bazi.profiles.v1', KEY_S = 'bazi.settings.v1', KEY_UI = 'bazi.ui.v1';
const read = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const store = {
  profiles: read(KEY_P, []),
  settings: { ...DEFAULT_SETTINGS, ...read(KEY_S, {}) },
  ui: read(KEY_UI, {}),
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

// Cities: longitude (°E) and standard UTC offset today. Historical offsets differ (e.g. Peninsular Malaysia was UTC+7:30 before 1982).
export const CITIES = [
  ['吉隆坡', 101.69, 8], ['槟城', 100.33, 8], ['怡保', 101.08, 8], ['新山', 103.76, 8], ['马六甲', 102.25, 8], ['古晋', 110.35, 8], ['亚庇', 116.07, 8],
  ['新加坡', 103.82, 8], ['北京', 116.41, 8], ['上海', 121.47, 8], ['杭州', 120.15, 8], ['南京', 118.8, 8], ['广州', 113.26, 8], ['深圳', 114.06, 8],
  ['香港', 114.17, 8], ['澳门', 113.54, 8], ['台北', 121.56, 8], ['成都', 104.07, 8], ['重庆', 106.55, 8], ['武汉', 114.3, 8], ['西安', 108.94, 8],
  ['厦门', 118.09, 8], ['福州', 119.3, 8], ['长沙', 112.94, 8], ['昆明', 102.83, 8], ['乌鲁木齐', 87.62, 8], ['曼谷', 100.5, 7], ['雅加达', 106.85, 7],
  ['胡志明市', 106.63, 7], ['马尼拉', 120.98, 8], ['东京', 139.69, 9], ['首尔', 126.98, 9], ['科威特城', 47.98, 3], ['多哈', 51.53, 3], ['迪拜', 55.27, 4],
  ['利雅得', 46.68, 3], ['伦敦', -0.13, 0], ['巴黎', 2.35, 1], ['纽约', -74.01, -5], ['洛杉矶', -118.24, -8], ['温哥华', -123.12, -8], ['悉尼', 151.21, 10], ['墨尔本', 144.96, 10],
];

// Two clearly fictional sample profiles for a first look.
export const SAMPLES = [
  { id: 'sample-a', name: '示例·阿明', gender: 'M', calendar: 'solar', date: '1992-08-18', time: '07:20', place: { name: '吉隆坡', lon: 101.69, tz: 8, dst: false }, note: '示例数据' },
  { id: 'sample-b', name: '示例·小雨', gender: 'F', calendar: 'solar', date: '1994-12-03', time: '21:45', place: { name: '上海', lon: 121.47, tz: 8, dst: false }, note: '示例数据' },
];
