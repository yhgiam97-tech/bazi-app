// Settings (school variants) and heuristic weights. Everything here is a choice, not a classical rule:
// RULES.md "Heuristics" explains each number. Change them in the app's 设置 page or here.

export const DEFAULT_SETTINGS = {
  // --- school variants (RULES.md lists the sources for each) ---
  ziHour: 1,               // 1 = 23:00 换日 (晚子时算次日); 2 = 晚子时日柱仍按当天
  changShengSchool: 'yangshun', // 'yangshun' 阳顺阴逆 | 'tongsheng' 阴阳同生
  wuweiHe: 'none',         // 午未合: 'none' 只合不化（日月合，《渊海子平》）| 'huo' 化火 | 'tu' 化土
  anheList: 'common',      // 'common' 寅丑 午亥 卯申 | 'extended'
  tianyiSchool: 'common',  // 'common' 甲戊庚牛羊 六辛逢马虎 | 'gengxin' 甲戊兼牛羊 庚辛逢马虎
  yangrenSchool: 'luqian', // 'luqian' 禄前一辰 (乙辰 丁己未 辛戌 癸丑；《渊海子平》《三命通会》) | 'diwang' 帝旺位 (乙寅 丁己巳 辛申 癸亥) | 'yangonly'
  branchShenshaFrom: ['year', 'day'], // 驿马 桃花 亡神 劫煞 counted from 年支 and/or 日支
  yincuoAllPillars: false, // 阴错阳差: day pillar only (classical) or every pillar
  showUnverified: false,   // show 神煞 that have fewer than 2 sources
  trueSolarTime: true,     // apply 真太阳时 when a longitude is given
  yunSect: 1,              // 起运: 1 = 3 days = 1 year (按天) | 2 = minute-precise
  yearsAhead: 10,          // 流年 table length
  monthsAhead: 36,         // joint month scan length
  avoidGhostMonth: true,   // flag 农历七月 for weddings
};

export const WEIGHTS = {
  // hidden-stem share of a branch: 本气 / 中气 / 余气
  hidden: { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] },
  // position weight of each character when measuring strength
  pos: { yGan: 1, mGan: 1.2, dGan: 0, hGan: 1, yZhi: 1, mZhi: 2.5, dZhi: 1.3, hZhi: 1 },
  // 身强弱 thresholds on support share (印 + 比劫) / total
  strong: 0.55, weak: 0.42, extremeStrong: 0.8, extremeWeak: 0.12,
  // period ratings (流年 / 流月)
  rate: {
    yong1: 1.5, yong2: 1, ji1: -1.5, ji2: -0.75,
    palaceHe: 1.2, palaceSanhe: 0.8, palaceChong: -1.2, palaceHai: -1, palaceXing: -0.6, palacePo: -0.3, palaceFuyin: 0.4,
    spouseStarGan: 1.2, spouseStarZhi: 0.6, spouseStarHe: 0.5,
    taisuiChong: -1, taisuiXing: -0.5, taisuiHai: -0.5, taisuiFuyin: -0.3,
    love: 0.5, rivalHe: -0.6,
  },
  bands: { good: 1, bad: -1 },
  // pair score
  pair: { yong: 0.35, spouse: 0.2, palace: 0.25, timing: 0.2 },
};
