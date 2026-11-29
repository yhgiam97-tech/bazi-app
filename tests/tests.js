// In-browser unit tests. Run: python3 tests/run.py  (serves the repo locally and opens this page headless).
import * as T from '../src/core/tables.js';
import { buildChart, yearGanZhi, monthsOfYear, resolveTimes, lunarToSolar } from '../src/core/calendar.js';
import { chartItems, periodItems, findRelations, branchRelation } from '../src/core/relations.js';
import { chartShensha, _test as SS } from '../src/core/shensha.js';
import { analyzePerson, ratePeriod } from '../src/core/personal.js';
import { DEFAULT_SETTINGS as S } from '../src/core/config.js';
import { CAI_KU, careerProfile, wealthProfile, canCarry } from '../src/core/career.js';
import { summarize, STEM_IMAGE, WX_COLOR, WX_DIR } from '../src/core/summary.js';
import { yearTable } from '../src/core/personal.js';
import { explainRelation } from '../src/core/explain.js';
import { encodeProfiles, decodeProfiles } from '../src/core/share.js';
import { CITIES, searchCities, findCity, cityInfo } from '../src/ui/cities.js';
import { setLang } from '../src/core/i18n.js';
import { pairAnalysis } from '../src/core/match.js';
import { jointYears, jointMonths, stagePlan, yiJi } from '../src/core/timing.js';
import { personalPrompt, pairPrompt } from '../src/core/prompt.js';
import { monthTable } from '../src/core/personal.js';

const results = [];
const test = (name, fn) => {
  try { fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, err: String(e && e.message || e) }); }
};
const eq = (a, b, msg = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
const has = (rels, type, msg) => ok(rels.some(r => r.type === type), `${msg}: missing ${type} in ${rels.map(r => r.name).join(',')}`);
const P = (date, time, gender = 'M', place = { tz: 8 }) => ({ id: 't', name: 't', gender, calendar: 'solar', date, time, place });
const S0 = { ...S, trueSolarTime: false };

// ---- calendar anchors ----
test('2000-01-01 is a 戊午 day', () => eq(buildChart(P('2000-01-01', '12:00'), S0).pillars.d.gz, '戊午'));
test('1949-10-01 is a 甲子 day', () => eq(buildChart(P('1949-10-01', '12:00'), S0).pillars.d.gz, '甲子'));
test('2000-03-07 (after 惊蛰) is in 己卯 month', () => eq(buildChart(P('2000-03-07', '12:00'), S0).pillars.m.gz, '己卯'));
test('2000-03-03 (before 惊蛰) is in 戊寅 month', () => eq(buildChart(P('2000-03-03', '12:00'), S0).pillars.m.gz, '戊寅'));
test('year changes at 立春, not 1 Jan', () => { eq(buildChart(P('2026-01-20', '12:00'), S0).pillars.y.gz, '乙巳'); eq(buildChart(P('2026-02-10', '12:00'), S0).pillars.y.gz, '丙午'); });
test('流年 2026 丙午 · 2027 丁未 · 2028 戊申 · 2030 庚戌', () => eq([2026, 2027, 2028, 2030].map(yearGanZhi), ['丙午', '丁未', '戊申', '庚戌']));
test('2027 has 12 节-months starting with 壬寅', () => { const m = monthsOfYear(2027); eq(m.length, 12); eq(m[0].gz, '壬寅'); eq(m[11].gz, '癸丑'); });
test('五鼠遁: 甲 day, 子 hour is 甲子', () => eq(buildChart(P('1949-10-01', '00:30'), S0).pillars.h.gz, '甲子'));
test('子时 rule: 23:30 counts as next day by default', () => {
  const a = buildChart(P('2000-01-01', '23:30'), S0), b = buildChart(P('2000-01-01', '23:30'), { ...S0, ziHour: 2 });
  eq(a.pillars.d.gz, '己未'); eq(b.pillars.d.gz, '戊午');
});
test('农历 1990-08-15 is 公历 1990-10-03 (中秋)', () => eq(lunarToSolar(1990, 8, 15, false), { y: 1990, m: 10, d: 3 }));
test('农历 profile builds a chart', () => eq(buildChart({ ...P('1990-08-15', ''), calendar: 'lunar' }, S0).pillars.d.gz, buildChart(P('1990-10-03', ''), S0).pillars.d.gz));
test('unknown hour gives three pillars', () => { const c = buildChart(P('2000-06-15', ''), S0); eq(c.pillars.h, null); ok(c.yun.approx); });
test('真太阳时: Kuala Lumpur 101.69°E shifts clock about −73 min ± EoT', () => {
  const t = resolveTimes({ y: 2000, m: 6, d: 15, h: 12, mi: 0 }, { tz: 8, lon: 101.69 }, true);
  ok(t.shiftMin < -65 && t.shiftMin > -80, 'shift ' + t.shiftMin);
});
// ---- 合化 (R-gan-he): side by side, holds the month, not controlled, not one-to-many ----
const fakeP = (gans, zhis) => ({ pillars: Object.fromEntries(['y', 'm', 'd', 'h'].map((c, i) => [c, { gan: gans[i], zhi: zhis[i], gz: gans[i] + zhis[i] }])) });
const ganRels = (gans, zhis) => findRelations(chartItems(fakeP(gans, zhis), 'A'), 'internal', S).filter(r => r.kind === 'gan');
const nm = rs => rs.map(r => r.name);
test('合化: side by side, month holds wood, nothing controls it → 丁壬合化木', () => {
  const rs = ganRels(['丁', '壬', '甲', '丙'], ['丑', '寅', '子', '午']);
  ok(nm(rs).includes('丁壬合化木'), nm(rs).join(' '));
  eq(rs.find(r => r.type === '五合').wx, '木');
});
test('合化: month not wood → 合而不化', () => {
  const r = ganRels(['丁', '壬', '甲', '丙'], ['丑', '午', '子', '午']).find(r => r.type === '五合');
  eq([r.name, r.hua.why.map(w => w.k)], ['丁壬合（不化）', ['month']]);
});
test('合化: a 金 stem controls wood → 合而不化', () => {
  const r = ganRels(['丁', '壬', '庚', '丙'], ['丑', '寅', '子', '午']).find(r => r.type === '五合');
  eq(r.hua.why.map(w => w.k), ['ctl']);
});
test('合化: one 壬 with two 丁 (争合) never transforms; the far one is only 遥合', () => {
  const rs = ganRels(['丁', '壬', '癸', '丁'], ['丑', '寅', '未', '巳']);
  const he = rs.find(r => r.type === '五合');
  eq([he.name, he.hua.why.map(w => w.k)], ['丁壬合（不化）', ['many']]);
  ok(rs.some(r => r.type === '遥合' && r.name === '壬丁遥合'), nm(rs).join(' '));
  ok(rs.some(r => r.type === '争合'), 'still reports 争合');
});
test('合化: stems not side by side are only 遥合, never 五合', () => {
  const rs = ganRels(['丁', '甲', '壬', '丙'], ['丑', '寅', '子', '午']);
  eq(rs.filter(r => r.type === '五合').length, 0); ok(rs.some(r => r.type === '遥合'));
});
test('合化: across two charts the stems bind but no transformation is claimed', () => {
  const items = [...chartItems(fakeP(['丁', '甲', '丙', '丙'], ['丑', '寅', '子', '午']), 'A'), ...chartItems(fakeP(['戊', '壬', '戊', '戊'], ['辰', '寅', '辰', '辰']), 'B')];
  const rs = findRelations(items, 'cross', S).filter(r => r.type === '五合');
  ok(rs.length && rs.every(r => !/化/.test(r.name) && r.wx === null), nm(rs).join(' '));
});
test('summer time comes off the clock even with 真太阳时 off', () => {
  const on = { tz: 8, lon: 116.4, dst: true };
  const t = resolveTimes({ y: 1988, m: 7, d: 1, h: 11, mi: 30 }, on, false);
  eq([t.solar.h, t.solar.mi, t.applied, t.shiftMin], [10, 30, false, -60]);
  eq(buildChart(P('1988-07-01', '11:30', 'M', on), { ...S, trueSolarTime: false }).pillars.h.zhi, '巳');
});
test('hourCheck gives both methods and the distance to the 时辰 edge', () => {
  const c = buildChart(P('2000-06-15', '09:20', 'M', { tz: 8, lon: 101.69 }), { ...S, trueSolarTime: true });
  const hc = c.times.hourCheck;
  eq(hc.clock.gz[1], '巳'); eq(hc.solar.gz[1], '辰'); ok(hc.useSolar);
  ok(hc.edgeMin <= 60 && hc.edgeMin >= 0, 'edge ' + hc.edgeMin);
  const off = buildChart(P('2000-06-15', '09:20', 'M', { tz: 8, lon: 101.69 }), { ...S, trueSolarTime: false }).times.hourCheck;
  eq([off.useSolar, off.edgeMin, off.solar.gz[1]], [false, 20, '辰']);
});
test('真太阳时 can move the hour pillar', () => {
  const c = buildChart(P('2000-06-15', '11:10', 'M', { tz: 8, lon: 101.69 }), { ...S, trueSolarTime: true });
  eq(c.pillars.h.zhi, '巳'); ok(c.times.solarChanged, 'should report change');
});
test('大运 direction: 阳年男顺 / 阴年男逆', () => {
  const yangMale = buildChart(P('2000-06-15', '12:00', 'M'), S0); // 庚辰 year, 壬午 month
  eq(yangMale.dayun[0].gz, '癸未');
  const yinMale = buildChart(P('2001-06-15', '12:00', 'M'), S0); // 辛巳 year, 甲午 month
  eq(yinMale.dayun[0].gz, '癸巳');
  const yinFemale = buildChart(P('2001-06-15', '12:00', 'F'), S0);
  eq(yinFemale.dayun[0].gz, '乙未');
});

// ---- tables against lunar-javascript on many random dates ----
test('十神 / 藏干 / 纳音 / 长生 / 旬空 match lunar-javascript on 400 dates', () => {
  let seed = 7;
  const rnd = n => (seed = (seed * 16807) % 2147483647) % n;
  for (let i = 0; i < 400; i++) {
    const y = 1900 + rnd(200), m = 1 + rnd(12), d = 1 + rnd(28), h = rnd(24);
    const e = globalThis.Solar.fromYmdHms(y, m, d, h, 30, 0).getLunar().getEightChar();
    const dm = e.getDayGan();
    const cols = [['Year', e.getYear()], ['Month', e.getMonth()], ['Day', e.getDay()], ['Time', e.getTime()]];
    for (const [k, gz] of cols) {
      if (k !== 'Day') eq(T.tenGod(dm, gz[0]), e[`get${k}ShiShenGan`](), `十神 ${dm}/${gz[0]}`);
      eq(T.HIDDEN[gz[1]], e[`get${k}HideGan`](), `藏干 ${gz[1]}`);
      eq(e[`get${k}ShiShenZhi`]()[0], T.tenGodZhi(dm, gz[1]), `支十神 ${dm}/${gz[1]}`);
      eq(T.nayin(gz), e[`get${k}NaYin`](), `纳音 ${gz}`);
      eq(T.changSheng(dm, gz[1]), e[`get${k}DiShi`](), `长生 ${dm}/${gz[1]}`);
    }
    eq(T.xunKong(e.getDay()).join(''), e.getDayXunKong(), `旬空 ${e.getDay()}`);
  }
});

// ---- relation tables ----
const zr = (a, b) => branchRelation(a, b, S);
test('六合 pairs', () => [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']].forEach(([a, b]) => ok(zr(a, b).includes('六合'), a + b)));
test('六冲 pairs', () => [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']].forEach(([a, b]) => ok(zr(a, b).includes('六冲'), a + b)));
test('六害 pairs', () => [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']].forEach(([a, b]) => ok(zr(a, b).includes('六害'), a + b)));
test('六破 pairs', () => [['子', '酉'], ['丑', '辰'], ['寅', '亥'], ['卯', '午'], ['巳', '申'], ['未', '戌']].forEach(([a, b]) => ok(zr(a, b).includes('六破'), a + b)));
test('刑: 寅巳 巳申 寅申 丑戌 戌未 丑未 子卯, and 辰辰 自刑', () => { [['寅', '巳'], ['巳', '申'], ['寅', '申'], ['丑', '戌'], ['戌', '未'], ['丑', '未'], ['子', '卯'], ['辰', '辰']].forEach(([a, b]) => ok(zr(a, b).includes('相刑'), a + b)); ok(!zr('子', '子').includes('相刑'), '子子 is not 自刑'); });
test('no relation between 寅 and 子', () => eq(zr('寅', '子'), []));
const itemsOf = (...gzs) => gzs.flatMap((gz, i) => [{ key: 'g' + i, char: gz[0], part: 'gan', owner: 'A', col: 'ymdh'[i] }, { key: 'z' + i, char: gz[1], part: 'zhi', owner: 'A', col: 'ymdh'[i] }]);
test('三合 and 三会 detected inside a chart', () => { const r = findRelations(itemsOf('乙亥', '己卯', '丁未'), 'internal', S); has(r, '三合', '亥卯未'); const q = findRelations(itemsOf('乙亥', '庚子', '丁丑'), 'internal', S); has(q, '三会', '亥子丑'); });
test('三刑 寅巳申 inside a chart', () => has(findRelations(itemsOf('甲寅', '己巳', '壬申'), 'internal', S), '三刑', '寅巳申'));
test('暗合 寅丑, 天干五合 丁壬, 争合 two 丁 one 壬, 天干冲 丁癸', () => {
  const r = findRelations(itemsOf('丁丑', '壬寅', '癸未', '丁巳'), 'internal', S);
  has(r, '暗合', '寅丑'); has(r, '五合', '丁壬'); has(r, '争合', '丁丁壬'); has(r, '天干冲', '丁癸');
});
test('period mode: 伏吟 and 反吟', () => {
  const chart = itemsOf('壬寅', '丙申');
  has(findRelations([...chart, ...periodItems('壬寅', '流年')], 'period', S), '伏吟', '壬寅');
  has(findRelations([...chart, ...periodItems('壬寅', '流年')], 'period', S), '反吟', '壬寅 vs 丙申 (天克地冲)');
});

// ---- 神煞 ----
test('天乙贵人 癸→卯巳, 辛→寅午, 庚 by school', () => { eq(SS.TIANYI.common['癸'], '卯巳'); eq(SS.TIANYI.common['辛'], '寅午'); eq(SS.TIANYI.common['庚'], '丑未'); eq(SS.TIANYI.gengxin['庚'], '寅午'); });
test('红鸾 / 天喜: 子→卯/酉, 丑→寅/申, 未→申/寅', () => { eq([SS.hongluan('子'), SS.tianxi('子')], ['卯', '酉']); eq([SS.hongluan('丑'), SS.tianxi('丑')], ['寅', '申']); eq([SS.hongluan('未'), SS.tianxi('未')], ['申', '寅']); });
test('孤辰寡宿 亥子丑→寅/戌', () => eq(SS.guchen('丑'), ['寅', '戌']));
test('金舆 = 禄前二辰: 甲→辰, 癸→寅', () => { eq(SS.jinyu('甲'), '辰'); eq(SS.jinyu('癸'), '寅'); });
test('天德 by month: 寅→丁, 酉→寅; 月德 寅午戌→丙', () => { eq(SS.TIANDE['寅'], '丁'); eq(SS.TIANDE['酉'], '寅'); eq(SS.YUEDE['寅午戌'], '丙'); });
test('阴错阳差 list has 12 days', () => eq(SS.YINCUO.length, 12));

// ---- heuristics smoke ----
test('analysis runs and gives labels', () => {
  const A = analyzePerson(buildChart(P('1990-05-05', '08:00'), S0), S0);
  ok(['身强', '身弱', '中和'].includes(A.strength.label));
  ok(A.yong.yong.length >= 2);
  const r = ratePeriod(A, '丙午', S0, { kind: 'year' });
  ok(['利', '平', '忌'].includes(r.fortune.label));
});

test('classical defaults: 乙刃在辰 (禄前一辰), 午未只合不化', () => {
  const ss = chartShensha(buildChart(P('1990-05-05', '08:00'), S0), S0);
  eq(SS.YANGREN[S.yangrenSchool]['乙'], '辰'); eq(SS.YANGREN[S.yangrenSchool]['癸'], '丑');
  const it = [{ key: 'a', char: '午', part: 'zhi', owner: 'A', col: 'y' }, { key: 'b', char: '未', part: 'zhi', owner: 'A', col: 'm' }];
  eq(findRelations(it, 'internal', S).find(r => r.type === '六合').name, '午未合');
  ok(ss && typeof ss === 'object');
});

test('relation notes: type meaning + 宫位, pair and single chart', () => {
  const it = (owner, col, char) => ({ key: `${owner}-${col}-z`, char, part: 'zhi', owner, col, label: owner + col });
  const both = findRelations([it('A', 'd', '未'), it('B', 'd', '子')], 'cross', S).find(r => r.type === '六害');
  const t1 = explainRelation(both, { A: '甲', B: '乙' });
  ok(t1.includes('相害') && t1.includes('两人的夫妻宫') && t1.includes('留意'), t1);
  const one = findRelations([it('A', 'h', '辰'), it('B', 'm', '卯')], 'cross', S).find(r => r.type === '六害');
  ok(explainRelation(one, { A: '甲', B: '乙' }).includes('子女和未来规划、父母家庭和生活圈'), explainRelation(one, { A: '甲', B: '乙' }));
  const he = findRelations([it('A', 'y', '丑'), it('B', 'd', '子')], 'cross', S).find(r => r.type === '六合');
  ok(explainRelation(he, { A: '甲', B: '乙' }).includes('乙的夫妻宫'), explainRelation(he, { A: '甲', B: '乙' }));
  const self = findRelations([it('A', 'd', '寅'), it('A', 'y', '申')], 'internal', S).find(r => r.type === '六冲');
  ok(explainRelation(self).includes('落在夫妻宫：感情和婚姻容易有波动'), explainRelation(self));
  for (const r of findRelations([it('A', 'y', '寅'), it('B', 'm', '巳'), it('B', 'd', '申'), it('A', 'h', '子'), it('B', 'h', '卯')], 'cross', S))
    ok(explainRelation(r, { A: '甲', B: '乙' }).length > 6, r.type + ' has no note');
});

// ---- 财富 / 事业 / summary (H-wealth, H-career, H-summary) ----
const fake = (gender, ps) => {
  const pillars = Object.fromEntries(Object.entries(ps).map(([k, gz]) => [k, { gan: gz[0], zhi: gz[1], gz }]));
  return { dm: pillars.d.gan, gender, hourKnown: true, pillars, birthYear: 1990, dayun: [], profile: { date: '1990-01-01' } };
};
test('财库 = 墓 of 财: 木戌 火丑 土辰 金未 水戌', () => {
  const ku = dm => CAI_KU[T.groupWx(T.ganWx(dm), '财')];
  eq(['甲', '丙', '戊', '庚', '壬'].map(ku), ['戌', '丑', '辰', '未', '戌']);
});
test('伤官见官 without 印 is flagged as a career risk', () => {
  const A = analyzePerson(fake('M', { y: '丁卯', m: '辛未', d: '甲子', h: '丙寅' }), S0);
  ok(A.career.risks.some(r => r.t.includes('伤官见官')), JSON.stringify(A.career.risks));
});
test('a 财 stem year adds to 财富; sign follows 身能任财', () => {
  const A = analyzePerson(buildChart(P('1990-05-05', '08:00'), S0), S0);
  const caiStem = T.GAN.find(g => T.tenGod(A.chart.dm, g) === '正财');
  const r = ratePeriod(A, caiStem + '子', S0, { kind: 'year' });
  const w = r.reasons.filter(x => x.dim === 'w' && x.text.includes('财星'));
  ok(w.length === 1, JSON.stringify(r.reasons));
  eq(w[0].delta, canCarry(A) ? 1.2 : 0.4);
  ok(['利', '平', '忌'].includes(r.wealth.label) && ['利', '平', '忌'].includes(r.career.label));
});
test('a year branch that 冲 the month branch flags a job change', () => {
  const A = analyzePerson(buildChart(P('1990-05-05', '08:00'), S0), S0);
  const mz = A.chart.pillars.m.zhi, cz = T.ZHI[(T.zi(mz) + 6) % 12];
  const r = ratePeriod(A, '甲' + cz, S0, { kind: 'year' });
  ok(r.reasons.some(x => x.dim === 'c' && x.text.includes('冲月令')), JSON.stringify(r.reasons));
});
test('summary: 滴天髓 image, 用神 colour and direction', () => {
  const A = analyzePerson(buildChart(P('1990-05-05', '08:00'), S0), S0);
  const ys = yearTable(A, 2026, 10, S0);
  const sm = summarize(A, ys, { year: 2026 });
  eq(sm.quote, STEM_IMAGE[A.chart.dm][0]);
  eq(sm.yi[0].color, WX_COLOR[A.yong.yong[0].wx]); eq(sm.yi[0].dir, WX_DIR[A.yong.yong[0].wx]);
  eq(sm.thisYear.year, 2026); eq(sm.thisYear.dims.length, 4);
  ok(Object.values(sm.best).every(l => l.every(y => y >= 2026 && y < 2036)));
});
test('wealth profile always has a level and a note', () => {
  const A = analyzePerson(buildChart(P('1985-11-20', '16:10'), S0), S0);
  ok(['财旺能任', '财多身弱', '身强财弱', '财身平衡'].includes(A.wealth.level)); ok(A.wealth.notes.length >= 1);
});

// sharing between devices: encode → decode keeps every field; pasted links work too
{
  const list = [{ id: 'x1', name: '甲·测试', gender: 'F', calendar: 'lunar', leap: true, date: '1990-08-15', time: '', place: { name: '吉隆坡', lon: 101.69, tz: 8, dst: false }, note: 'n' },
    { id: 'x2', name: 'B', gender: 'M', calendar: 'solar', leap: false, date: '2000-01-01', time: '23:30', place: { name: '', lon: '', tz: -5, dst: true }, note: '' }];
  try {
    const code = await encodeProfiles(list);
    const back = await decodeProfiles(code);
    test('share code round-trips every field', () => eq(back, list));
    const viaLink = await decodeProfiles(`https://example.test/bazi-app/#import=${code}`);
    test('a pasted share link decodes', () => eq(viaLink.length, 2));
    test('share code stays short enough for a QR code', () => ok(code.length < 400, `length ${code.length}`));
  } catch (e) { results.push({ name: 'share round trip', ok: false, err: String(e) }); }
  let bad = '';
  try { await decodeProfiles('hello'); } catch (e) { bad = e.message; }
  test('garbage is rejected with a message', () => ok(bad.includes('分享码'), bad));
}

// birthplace search: 中文, English, 拼音 (full or initials), traditional characters
const first = q => searchCities(q, 3)[0]?.[0];
test('香港 is found by 香港 / hong / HK / xianggang / xg', () => eq(['香港', 'hong', 'HK', 'xianggang', "xiang'gang", 'xg'].map(first), Array(6).fill('香港')));
test('traditional 澳門 and 臺北 match', () => eq([first('澳門'), first('臺北')], ['澳门', '台北']));
test('English and nicknames: kuala, penang, saigon, nyc', () => eq(['kuala', 'penang', 'saigon', 'nyc'].map(first), ['吉隆坡', '槟城', '胡志明市', '纽约']));
test('a typed English name resolves to the city', () => eq(findCity('Hong Kong')?.[0], '香港'));
test('香港 has longitude 114.17 and UTC+8', () => { const x = cityInfo(findCity('香港')); eq([x.lon, x.tz], [114.17, 8]); });
test('every city row has a valid longitude, offset and a unique name', () => {
  ok(CITIES.length >= 200, 'only ' + CITIES.length);
  for (const c of CITIES) ok(typeof c[3] === 'number' && Math.abs(c[3]) <= 180 && typeof c[4] === 'number' && c[4] >= -12 && c[4] <= 14, c[0]);
  eq(new Set(CITIES.map(c => c[0])).size, CITIES.length);
});
test('East Malaysia has no UTC+7.5 note; KL does', () => { ok(!cityInfo(findCity('古晋')).note); ok(cityInfo(findCity('吉隆坡')).note.includes('7.5')); });
test('an unknown place gives no match', () => eq(findCity('元朗'), null));

// English mode: every text the engine builds is English (Chinese appears only as terms next to their English).
// Full-width punctuation only occurs in Chinese sentences, so finding any means an untranslated line.
{
  const ZH_PUNCT = /[，。；：、（）！？]/;
  const leaks = [];
  let seen = 0;
  const look = (where, v) => {
    if (typeof v === 'string') { seen++; if (ZH_PUNCT.test(v)) leaks.push(`${where}: ${v}`); return; }
    if (Array.isArray(v)) v.forEach((x, i) => look(`${where}[${i}]`, x));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['quote', 'chart', 'profile', 'items', 'group', 'keys', 'level', 'basisZh'].includes(k)) look(`${where}.${k}`, x);
  };
  setLang('en');
  try {
    const dates = ['1958-02-03', '1966-07-21', '1971-12-25', '1979-05-05', '1983-09-30', '1988-01-15', '1990-08-15', '1993-03-08', '1996-11-11', '1999-06-21', '2001-04-30', '2004-10-02'];
    const people = dates.map((d, i) => { const A = analyzePerson(buildChart(P(d, ['01:10', '07:45', '12:30', '18:05', '23:20', ''][i % 6], i % 2 ? 'F' : 'M'), S), S); A.label = 'P' + i; return A; });
    for (const A of people) {
      const yrs = yearTable(A, 2026, 10, S);
      look(A.label + '.strength', A.strength.flags); look(A.label + '.yong', A.yong); look(A.label + '.spouse', A.spouse);
      look(A.label + '.wealth', A.wealth); look(A.label + '.career', A.career); look(A.label + '.shensha', A.shensha);
      look(A.label + '.internal', A.internal.map(r => [r.name, explainRelation(r)]));
      look(A.label + '.years', yrs.map(y => y.reasons.map(r => r.text)));
      look(A.label + '.months', monthTable(A, 2026, S).map(m => m.reasons.map(r => r.text)));
      const sm = summarize(A, yrs, { year: 2026 });
      look(A.label + '.summary', sm);
      look(A.label + '.prompt', personalPrompt(A, yrs, sm).replace(/^## .*$/gm, ''));
    }
    for (let i = 0; i + 1 < people.length; i += 2) {
      const A = people[i], B = people[i + 1];
      const yrs = jointYears(A, B, 2026, 8, S), pr = pairAnalysis(A, B, S, 6);
      look('pair.parts', pr.parts); look('pair.exchange', pr.exchange); look('pair.notes', pr.notes); look('pair.nayin', pr.nayin.rel);
      look('pair.cross', pr.cross.map(r => [r.name, r.items.map(x => x.label), explainRelation(r, { A: A.label, B: B.label })]));
      const ms = jointMonths(A, B, new Date(Date.UTC(2026, 0, 1)), 24, S), plan = stagePlan(ms, 'warm', null);
      look('pair.plan', plan.map(x => x.stage.name)); look('pair.yiji', ms.map(m => yiJi(m, plan.find(p => p.month === m))));
      look('pair.prompt', pairPrompt(A, B, pr, yrs));
    }
    look('cities', CITIES.map(c => cityInfo(c).note));
  } finally { setLang('zh'); }
  test('English mode: no untranslated engine text', () => { ok(seen > 2000, `only ${seen} texts checked`); ok(!leaks.length, leaks.slice(0, 6).join(' | ')); });
  test('switching back to Chinese restores Chinese text', () => ok(/[\u4e00-\u9fff]/.test(summarize(analyzePerson(buildChart(P('1990-08-15', '12:30'), S), S), [], {}).self)));
}

// optional private checks (git-ignored): tests/local/private.js
let extra = [];
try { const m = await import('./local/private.js'); extra = await m.run({ test, eq, ok, has, P, S, S0 }); } catch (e) { if (!String(e).includes('Failed to fetch') && !String(e).includes('Importing a module script failed')) results.push({ name: 'private tests', ok: false, err: String(e) }); }

window.__results = results;
document.getElementById('out').textContent = results.map(r => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.ok ? '' : ' — ' + r.err}`).join('\n');
