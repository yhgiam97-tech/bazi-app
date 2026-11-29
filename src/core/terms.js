// English names for Bazi terms. In English mode a term is shown as "English 中文" (tn) or English alone where
// space is tight (te). Stems and branches keep their characters; their English names are for captions.
import { L, isEn } from './i18n.js';

export const WX_EN = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
const WX_ZH = ['木', '火', '土', '金', '水'];

export const STEM_EN = { 甲: 'Yang Wood', 乙: 'Yin Wood', 丙: 'Yang Fire', 丁: 'Yin Fire', 戊: 'Yang Earth', 己: 'Yin Earth', 庚: 'Yang Metal', 辛: 'Yin Metal', 壬: 'Yang Water', 癸: 'Yin Water' };
export const STEM_PY = { 甲: 'Jia', 乙: 'Yi', 丙: 'Bing', 丁: 'Ding', 戊: 'Wu', 己: 'Ji', 庚: 'Geng', 辛: 'Xin', 壬: 'Ren', 癸: 'Gui' };
export const BRANCH_EN = { 子: 'Rat', 丑: 'Ox', 寅: 'Tiger', 卯: 'Rabbit', 辰: 'Dragon', 巳: 'Snake', 午: 'Horse', 未: 'Goat', 申: 'Monkey', 酉: 'Rooster', 戌: 'Dog', 亥: 'Pig' };
export const BRANCH_PY = { 子: 'Zi', 丑: 'Chou', 寅: 'Yin', 卯: 'Mao', 辰: 'Chen', 巳: 'Si', 午: 'Wu', 未: 'Wei', 申: 'Shen', 酉: 'You', 戌: 'Xu', 亥: 'Hai' };
const ZODIAC = { 鼠: 'Rat', 牛: 'Ox', 虎: 'Tiger', 兔: 'Rabbit', 龙: 'Dragon', 蛇: 'Snake', 马: 'Horse', 羊: 'Goat', 猴: 'Monkey', 鸡: 'Rooster', 狗: 'Dog', 猪: 'Pig' };

const EN = {
  // elements
  木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water', 五行: 'Five elements',
  // ten gods and their groups
  比肩: 'Friend', 劫财: 'Rob Wealth', 食神: 'Eating God', 伤官: 'Hurting Officer', 偏财: 'Indirect Wealth', 正财: 'Direct Wealth',
  七杀: 'Seven Killings', 正官: 'Direct Officer', 偏印: 'Indirect Resource', 正印: 'Direct Resource', 日主: 'Day Master', 日元: 'Day Master',
  比劫: 'Companions', 食伤: 'Output', 财: 'Wealth', 官杀: 'Power', 印: 'Resource', 十神: 'Ten gods',
  // twelve life stages
  长生: 'Birth', 沐浴: 'Bath', 冠带: 'Youth', 临官: 'Coming of age', 帝旺: 'Peak', 衰: 'Decline', 病: 'Sickness', 死: 'Death', 墓: 'Tomb', 绝: 'Severance', 胎: 'Conception', 养: 'Nurture',
  // relations
  六合: 'Six Harmony', 六冲: 'Clash', 六害: 'Harm', 六破: 'Destruction', 相刑: 'Punishment', 三刑: 'Three Punishment', 自刑: 'Self-punishment',
  三合: 'Three Harmony', 半合: 'Half Harmony', 拱合: 'Arched Harmony', 三会: 'Directional Combo', 半会: 'Half Directional', 暗合: 'Hidden Harmony',
  伏吟: 'Fu Yin (repeat)', 反吟: 'Fan Yin (reversal)', 五合: 'Stem Combination', 遥合: 'Distant Combination', 天干冲: 'Stem Clash', 争合: 'Contested Combination', 克: 'Control', 生: 'Support',
  合: 'Harmony', 冲: 'Clash', 刑: 'Punishment', 害: 'Harm', 破: 'Destruction',
  // 神煞
  天乙贵人: 'Nobleman', 天德贵人: 'Heavenly Virtue', 天德合: 'Heavenly Virtue Combo', 月德贵人: 'Monthly Virtue', 月德合: 'Monthly Virtue Combo',
  驿马: 'Travelling Horse', 桃花: 'Peach Blossom', 红鸾: 'Red Phoenix', 天喜: 'Heavenly Joy', 孤辰: 'Lonely Star', 寡宿: 'Widow Star',
  羊刃: 'Goat Blade', 飞刃: 'Flying Blade', 金舆: 'Golden Carriage', 亡神: 'Lost Spirit', 劫煞: 'Robbery Star', 阴错阳差: 'Yin-Yang Mismatch',
  空亡: 'Void', 十灵: 'Ten Spirits', 天医: 'Heavenly Doctor', 神煞: 'Symbolic stars',
  // strength and ratings
  身强: 'Strong', 身弱: 'Weak', 中和: 'Balanced', 利: 'Good', 平: 'Fair', 忌: 'Poor', 旺: 'Active', 扰: 'Unsettled',
  用神: 'Useful element', 忌神: 'Unfavourable element', 喜神: 'Helpful element', 第一用神: 'Main useful', 最忌: 'Most unfavourable', 偏忌: 'Somewhat unfavourable',
  // pillars and palaces
  年柱: 'Year', 月柱: 'Month', 日柱: 'Day', 时柱: 'Hour', 年: 'Year', 月: 'Month', 日: 'Day', 时: 'Hour',
  天干: 'Stem', 地支: 'Branch', 藏干: 'Hidden stems', 纳音: 'Nayin', 夫妻宫: 'Spouse palace', 配偶星: 'Spouse star',
  大运: 'Luck pillar', 流年: 'Year', 流月: 'Month', 太岁: 'Tai Sui', 真太阳时: 'True solar time', 八字: 'Bazi', 四柱: 'Four pillars', 命盘: 'Chart',
  财库: 'Wealth vault', 调候: 'Climate balance', 节气: 'Solar term',
  // seasons, directions
  春: 'Spring', 夏: 'Summer', 秋: 'Autumn', 冬: 'Winter', 东方: 'East', 南方: 'South', 西方: 'West', 北方: 'North', 中央: 'Centre',
  // stages of a relationship (timing.js)
  升温: 'Getting closer', 挑明心意: 'Saying how you feel', 确定关系: 'Making it official', '见家长、订婚': 'Meeting family, engagement', 结婚: 'Wedding',
};
// 纳音: the 30 sound-element names
const NAYIN_EN = {
  海中金: 'Gold in the Sea', 炉中火: 'Furnace Fire', 大林木: 'Great Forest Wood', 路旁土: 'Roadside Earth', 剑锋金: 'Sword-edge Metal', 山头火: 'Mountain-top Fire',
  涧下水: 'Stream Water', 城头土: 'City-wall Earth', 白蜡金: 'White Wax Metal', 杨柳木: 'Willow Wood', 泉中水: 'Spring Water', 屋上土: 'Rooftop Earth',
  霹雳火: 'Thunder Fire', 松柏木: 'Pine and Cypress Wood', 长流水: 'Long-flowing Water', 沙中金: 'Gold in the Sand', 山下火: 'Fire at the Foot of the Mountain', 平地木: 'Flatland Wood',
  壁上土: 'Earth on the Wall', 金箔金: 'Gold Leaf', 覆灯火: 'Lamp Fire', 天河水: 'Heavenly River Water', 大驿土: 'Highway Earth', 钗钏金: 'Hairpin Metal',
  桑柘木: 'Mulberry Wood', 大溪水: 'Great Stream Water', 沙中土: 'Earth in the Sand', 天上火: 'Fire in the Sky', 石榴木: 'Pomegranate Wood', 大海水: 'Ocean Water',
};
Object.assign(EN, NAYIN_EN);

// English word for a term, or the term itself when there is none (and always in Chinese mode)
export const te = zh => (isEn() ? (EN[zh] ?? zh) : zh);
// "English 中文" in English mode; plain Chinese otherwise
export const tn = zh => (isEn() && EN[zh] && EN[zh] !== zh ? `${EN[zh]} ${zh}` : zh);
export const enOf = zh => EN[zh];
export const wxEn = x => WX_EN[typeof x === 'number' ? x : WX_ZH.indexOf(x)];
// an element by index, for sentences: 木 / Wood
export const wxName = i => L(WX_ZH[i], WX_EN[i]);
export const zodiacName = z => L(z, ZODIAC[z] || z);
// a stem or branch with its English name: 甲 Yang Wood / 子 Rat
export const charEn = c => STEM_EN[c] || BRANCH_EN[c] || '';
export const charName = c => (isEn() && charEn(c) ? `${c} ${charEn(c)}` : c);
