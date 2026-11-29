// Turns a profile into pillars, 大运, 流年 and 流月, using lunar-javascript (loaded as a classic script → globals).
import { GAN, ZHI, jiaziIndex } from './tables.js';

const L = () => {
  if (!globalThis.Solar) throw new Error('lunar.js not loaded');
  return globalThis;
};

// ---- 真太阳时 (R-base-solartime) ----
// Equation of time (minutes), standard approximation (accuracy about ±1 min).
export function equationOfTime(dayOfYear) {
  const B = 2 * Math.PI * (dayOfYear - 81) / 364;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}
const doy = d => Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
const fields = ms => { const d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() }; };

// clock = {y,m,d,h,mi} at the birthplace; place = {tz (hours), lon (degrees east, optional), dst (bool)}
export function resolveTimes(clock, place, useSolar) {
  const clockMs = Date.UTC(clock.y, clock.m - 1, clock.d, clock.h, clock.mi);
  const tz = Number(place?.tz ?? 8), dst = place?.dst ? 1 : 0;
  const utcMs = clockMs - (tz + dst) * 3600e3;
  const beijing = fields(utcMs + 8 * 3600e3); // solar terms are computed in UTC+8
  // without 真太阳时 the hour still comes from standard time: summer time is taken back off the clock
  const stdMs = clockMs - dst * 3600e3;
  let solar = fields(stdMs), shiftMin = -60 * dst, eot = 0, applied = false;
  const lon = place?.lon;
  if (useSolar && lon !== '' && lon != null && !Number.isNaN(Number(lon))) {
    const lmt = utcMs + Number(lon) * 4 * 60e3;
    eot = equationOfTime(doy(new Date(lmt)));
    const tst = lmt + eot * 60e3;
    shiftMin = Math.round((tst - clockMs) / 60e3);
    solar = fields(tst); applied = true;
  }
  return { beijing, std: fields(stdMs), solar, shiftMin, applied, eot: Math.round(eot * 10) / 10, utcMs };
}

// lunar-date input → solar clock fields
export function lunarToSolar(y, m, d, leap) {
  const lu = L().Lunar.fromYmd(y, leap ? -m : m, d);
  const s = lu.getSolar();
  return { y: s.getYear(), m: s.getMonth(), d: s.getDay() };
}

const ec = (f, sect) => {
  const e = L().Solar.fromYmdHms(f.y, f.m, f.d, f.h, f.mi, 0).getLunar().getEightChar();
  e.setSect(sect);
  return e;
};
const pill = gz => ({ gan: gz[0], zhi: gz[1], gz });

// profile: {gender:'M'|'F', calendar:'solar'|'lunar', date:'YYYY-MM-DD', time:'HH:MM'|'', leap, place:{tz,lon,dst}}
export function buildChart(profile, settings) {
  const [Y, M, D] = profile.date.split('-').map(Number);
  let date = { y: Y, m: M, d: D };
  if (profile.calendar === 'lunar') date = lunarToSolar(Y, M, D, profile.leap);
  const hourKnown = !!profile.time;
  const [hh, mm] = hourKnown ? profile.time.split(':').map(Number) : [12, 0];
  const clock = { ...date, h: hh, mi: mm };
  const t = resolveTimes(clock, profile.place, settings.trueSolarTime);
  const sect = settings.ziHour === 2 ? 2 : 1;
  const ecBj = ec(t.beijing, sect);
  const ecSolar = ec(hourKnown ? t.solar : { ...t.solar, h: 12, mi: 0 }, sect);
  const pillars = {
    y: pill(ecBj.getYear()),
    m: pill(ecBj.getMonth()),
    d: pill(ecSolar.getDay()),
    h: hourKnown ? pill(ecSolar.getTime()) : null,
  };
  // did 真太阳时 change the hour or day pillar compared with clock time?
  let solarChanged = null;
  if (hourKnown && t.applied) {
    const ecClock = ec(t.std, sect);
    if (ecClock.getTime() !== pillars.h.gz || ecClock.getDay() !== pillars.d.gz) solarChanged = { from: ecClock.getDay() + ' ' + ecClock.getTime(), to: pillars.d.gz + ' ' + pillars.h.gz };
  }
  // the hour pillar under both methods, so the chart can say when the choice in 设置 decides it,
  // and how close the time used sits to a 时辰 boundary (odd hours)
  let hourCheck = null;
  if (hourKnown) {
    // true solar time whether or not it is switched on (null when no longitude was given)
    const ts = settings.trueSolarTime ? t : resolveTimes(clock, profile.place, true);
    const clockEc = ec(t.std, sect), solarEc = ts.applied ? ec(ts.solar, sect) : null;
    const useSolar = t.applied, used = t.solar;
    const m = used.h * 60 + used.mi, r = ((m - 60) % 120 + 120) % 120; // 时辰 change at odd hours
    hourCheck = {
      clock: { hm: t.std, gz: clockEc.getTime(), day: clockEc.getDay() },
      solar: solarEc ? { hm: ts.solar, gz: solarEc.getTime(), day: solarEc.getDay() } : null,
      useSolar, edgeMin: Math.min(r, 120 - r), dst: !!profile.place?.dst,
    };
  }
  const gender = profile.gender === 'F' ? 0 : 1;
  const yun = ecBj.getYun(gender, settings.yunSect === 2 ? 2 : 1);
  const dayun = yun.getDaYun(12).slice(1).map(dy => ({
    gz: dy.getGanZhi(), startYear: dy.getStartYear(), endYear: dy.getEndYear(),
    startAge: dy.getStartAge(), endAge: dy.getEndAge(),
  }));
  return {
    profile, pillars, hourKnown, gender: profile.gender, dm: pillars.d.gan,
    birthYear: date.y,
    times: { clock, ...t, solarChanged, hourCheck },
    yun: { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay(), start: yun.getStartSolar().toYmd(), approx: !hourKnown },
    dayun,
    extra: { taiYuan: ecBj.getTaiYuan(), mingGong: hourKnown ? ecSolar.getMingGong() : '' },
  };
}

// 流年 干支 (year boundary at 立春)
export function yearGanZhi(year) {
  return L().Solar.fromYmd(year, 6, 1).getLunar().getYearInGanZhiExact();
}

// 大运 active in a given year
export function dayunAt(chart, year) {
  return chart.dayun.find(d => year >= d.startYear && year <= d.endYear) || null;
}

// 12 节-based months starting at the 立春 of `year` (流月), each with its start date
export function monthsOfYear(year) {
  return monthsBetween(new Date(Date.UTC(year, 1, 1)), new Date(Date.UTC(year + 1, 1, 10)))
    .filter(m => (m.startYear === year && m.startMonth >= 2) || (m.startYear === year + 1 && m.startMonth === 1));
}

// all 节-months whose start falls between two dates (inclusive scan by day)
export function monthsBetween(from, to) {
  const out = [];
  let prev = null;
  for (let ms = from.getTime() - 40 * 864e5; ms <= to.getTime(); ms += 864e5) {
    const f = fields(ms);
    const lu = L().Solar.fromYmdHms(f.y, f.m, f.d, 23, 59, 0).getLunar();
    const gz = lu.getMonthInGanZhiExact();
    if (gz !== prev) {
      if (prev !== null) out.push({ gz, startYear: f.y, startMonth: f.m, startDay: f.d, yearGz: lu.getYearInGanZhiExact(), lunarMonth: lu.getMonth() });
      prev = gz;
    }
  }
  // attach end dates
  for (let i = 0; i < out.length; i++) {
    const n = out[i + 1];
    out[i].end = n ? { y: n.startYear, m: n.startMonth, d: n.startDay } : null;
  }
  return out.filter(m => Date.UTC(m.startYear, m.startMonth - 1, m.startDay) >= from.getTime() - 32 * 864e5);
}

// is any day of [start, end) inside 农历七月?
export function touchesGhostMonth(m) {
  if (!m.end) return false;
  const a = Date.UTC(m.startYear, m.startMonth - 1, m.startDay), b = Date.UTC(m.end.y, m.end.m - 1, m.end.d);
  for (let ms = a; ms < b; ms += 3 * 864e5) {
    const f = fields(ms);
    const lu = L().Solar.fromYmd(f.y, f.m, f.d).getLunar();
    if (Math.abs(lu.getMonth()) === 7) return true;
  }
  return false;
}

export const ganzhiValid = gz => jiaziIndex(gz) >= 0 && GAN.includes(gz[0]) && ZHI.includes(gz[1]);
