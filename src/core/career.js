// 财富 and 事业 readings — HEURISTIC (RULES.md "H-wealth", "H-career").
// Classical ideas: 财多身弱 / 身强能任财 / 食伤生财 / 比劫夺财 / 官印相生 / 食神制杀 / 伤官见官.
import { ganWx, tenGod, tenGodZhi, GOD_GROUP, groupWx, isChong } from './tables.js';
import { L } from './i18n.js';
import { tn } from './terms.js';

// 财库 = 墓 of the 财 element: 木未 火戌 金丑 水辰; 土随火，库在戌 (RULES.md H-wealth).
const MU = { 0: '未', 1: '戌', 2: '戌', 3: '丑', 4: '辰' };

function godWeights(A) {
  // weight per individual 十神 (not group), same weighting as strength rows
  const w = {};
  for (const r of A.strength.rows) w[r.god] = (w[r.god] || 0) + r.w;
  return w;
}
const visibleGods = A => ['y', 'm', 'h'].map(c => A.chart.pillars[c]).filter(Boolean).map(p => tenGod(A.chart.dm, p.gan));
export const canCarry = A => A.strength.share >= 0.45; // 身能任财 / 任官

export function wealthProfile(A) {
  const g = A.strength.groups, T = A.strength.total, w = godWeights(A), vis = visibleGods(A);
  const cai = g.财 / T, shi = g.食伤 / T, bi = g.比劫 / T, sha = g.官杀 / T;
  const able = canCarry(A);
  const notes = [];
  let level;
  if (able && cai >= 0.18) { level = '财旺能任'; notes.push({ t: L('身强财旺，身能任财：有机会也接得住', 'Strong Day Master and strong Wealth: you can take the chances that come and keep them'), rule: 'H-wealth' }); }
  else if (!able && cai >= 0.25) { level = '财多身弱'; notes.push({ t: L('财多身弱：赚钱机会不少，但守财辛苦；走帮身（比劫、印）的运时最聚得住财', 'Much Wealth on a weak Day Master: plenty of chances to earn, but money is hard to keep. It stays best in luck periods that support you (Companions 比劫, Resource 印).'), rule: 'H-wealth' }); }
  else if (able && cai < 0.12) { level = '身强财弱'; notes.push({ t: shi >= 0.1 ? L('身强财弱：财源要靠食伤（技能、产出、表达）去生', 'Strong self, light Wealth: income has to come through Output 食伤 (skills, things you make, expression)') : L('身强财弱，又缺食伤：生财门道少，宜靠稳定收入和专业', 'Strong self, light Wealth and little Output: few routes to money, so rely on steady income and expertise'), rule: 'H-wealth' }); }
  else { level = '财身平衡'; notes.push({ t: L('财与身的力量大致平衡：收入随运起伏，不走极端', 'Wealth and self are roughly balanced: income rises and falls with the luck periods, without extremes'), rule: 'H-wealth' }); }
  if (shi >= 0.1 && cai >= 0.1) notes.push({ t: L('食伤生财：靠技能、创意或口才赚钱', 'Output feeds Wealth (食伤生财): you earn through skills, ideas or talking'), rule: 'H-wealth' });
  if (bi >= 0.3 && vis.some(x => GOD_GROUP[x] === '财') && sha < 0.1) notes.push({ t: L('比劫旺又见财、少官杀约束：合伙、借贷、担保要谨慎（比劫夺财）', 'Strong Companions with visible Wealth and little Power to restrain them: be careful with partnerships, loans and guarantees (比劫夺财)'), rule: 'H-wealth' });
  const zheng = w['正财'] || 0, pian = w['偏财'] || 0;
  const style = zheng + pian < 0.3 ? L('财星不显', 'Wealth stars barely show') : zheng >= pian * 1.3 ? L('正财为主：稳定收入、按部就班', 'Mostly Direct Wealth 正财: steady income, step by step') : pian >= zheng * 1.3 ? L('偏财为主：机会、投资、副业型收入', 'Mostly Indirect Wealth 偏财: opportunities, investments, side income') : L('正偏财都有：稳定收入加机会收入', 'Both kinds of Wealth: steady income plus opportunities');
  const caiWx = groupWx(ganWx(A.chart.dm), '财');
  const ku = MU[caiWx] || null;
  const hasKu = ku && ['y', 'm', 'd', 'h'].some(c => A.chart.pillars[c]?.zhi === ku);
  const caiIsYong = A.yong.yong.some(y => y.grp === '财');
  if (hasKu) notes.push(caiIsYong
    ? { t: L(`原局有财库${ku}，财又是用神：有积蓄的底子`, `Your chart has a wealth vault 财库 ${ku}, and Wealth is a useful element: a good base for savings`), rule: 'H-wealth' }
    : { t: L(`原局有${ku}（财星的墓库），但财不是用神：库更像"墓"，钱容易压住或被占用，宜稳健理财`, `Your chart has ${ku} (the Wealth star's tomb vault), but Wealth isn't a useful element: the vault acts more like a tomb, so money gets tied up. Manage it conservatively.`), rule: 'H-wealth' });
  return { level, levelText: L(level, LEVEL_EN[level]), style, share: round(cai), notes, ku, hasKu, caiWx, visible: vis.filter(x => GOD_GROUP[x] === '财') };
}

const LEVEL_EN = { 财旺能任: 'Strong Wealth you can hold', 财多身弱: 'Much Wealth, weak self', 身强财弱: 'Strong self, light Wealth', 财身平衡: 'Wealth and self in balance' };
const MONTH_THEME = {
  正官: '月令正官：适合体制、管理、守规则的平台', 七杀: '月令七杀：适合有挑战、要拍板、竞争激烈的位置',
  正印: '月令正印：适合专业、文教、需要资质和口碑的工作', 偏印: '月令偏印：适合技术、研究、冷门专长',
  食神: '月令食神：适合技艺、服务、内容输出', 伤官: '月令伤官：适合创意、表达、打破常规的工作',
  正财: '月令正财：适合务实经营、管钱管账、稳定行业', 偏财: '月令偏财：适合商业、销售、投资、人脉型工作',
  比肩: '月令比肩：适合独立做事、专业个人品牌', 劫财: '月令劫财：适合团队竞争、合伙，但要防利益纠纷',
};
const MONTH_THEME_EN = {
  正官: 'institutions, management and organisations that run on rules', 七杀: 'challenging roles where you make the call and competition is fierce',
  正印: 'professional, teaching or cultural work that needs qualifications and a good name', 偏印: 'technical work, research, niche expertise',
  食神: 'craft, service and making content', 伤官: 'creative, expressive work that breaks the mould',
  正财: 'practical business, handling money and accounts, stable industries', 偏财: 'business, sales, investing and work built on contacts',
  比肩: 'working independently, a personal professional brand', 劫财: 'team competition and partnerships, but watch for money disputes',
};
const monthTheme = god => L(MONTH_THEME[god], `Month branch is ${tn(god)}: suits ${MONTH_THEME_EN[god]}`);
const GROUP_ACTION_ZH = { 印: '学习进修、考证、找贵人和靠谱的平台', 比劫: '和同伴合作、组队、借力朋友圈', 食伤: '把技能和想法做成产出、多表达', 财: '务实经营、理财、把机会落到收入', 官杀: '承担职责、争取职位、建立规矩' };
const GROUP_ACTION_EN = { 印: 'study, get certified, find mentors and a reliable platform', 比劫: 'work with peers, build a team, draw on your circle', 食伤: 'turn skills and ideas into output; speak up', 财: 'run things practically, manage money, turn chances into income', 官杀: 'take on responsibility, go for positions, set up rules' };
export const groupAction = grp => L(GROUP_ACTION_ZH[grp], GROUP_ACTION_EN[grp]);

export function careerProfile(A) {
  const g = A.strength.groups, T = A.strength.total, w = godWeights(A), vis = visibleGods(A), dm = A.chart.dm;
  const themes = [], risks = [];
  const mGod = tenGodZhi(dm, A.chart.pillars.m.zhi);
  themes.push({ t: monthTheme(mGod), rule: 'H-career' });
  const guan = g.官杀 / T, yin = g.印 / T;
  if (guan >= 0.1 && yin >= 0.1) themes.push({ t: L('官印相生：官杀有印化，容易得到上司赏识和提拔', 'Power and Resource support each other (官印相生): bosses tend to notice and promote you'), rule: 'H-career' });
  else if (guan >= 0.18 && yin < 0.06) risks.push({ t: L('官杀重而缺印：压力和责任大，需要贵人或学历资质来托底', 'Heavy Power 官杀 without Resource 印: a lot of pressure and responsibility; mentors or qualifications are your safety net'), rule: 'H-career' });
  if ((w['七杀'] || 0) >= 0.6 && (w['食神'] || 0) >= 0.4) themes.push({ t: L('食神制杀：有魄力，能把压力变成表现的舞台', 'Eating God tames Seven Killings (食神制杀): bold, and able to turn pressure into a stage'), rule: 'H-career' });
  if (vis.includes('伤官') && vis.includes('正官') && !vis.some(x => GOD_GROUP[x] === '印')) risks.push({ t: L('伤官见官：容易和上司、规则起冲突，说话要留余地', 'Hurting Officer meets Direct Officer (伤官见官): prone to clashes with bosses and rules, so leave room when you speak'), rule: 'H-career' });
  if (g.比劫 / T >= 0.3) themes.push({ t: L('比劫旺：独立性强，适合自己主导或做专业个人品牌', 'Strong Companions 比劫: very independent; suits leading your own work or a personal brand'), rule: 'H-career' });
  if (A.shensha && Object.values(A.shensha).some(l => l.some(x => x.name === '驿马'))) themes.push({ t: L('命带驿马：适合需要走动、出差、外派的工作', 'Travelling Horse 驿马 in the chart: suits work with travel, trips or postings abroad'), rule: 'R-ss-yima' });
  const actions = A.yong.yong.map(y => groupAction(y.grp)).filter(Boolean);
  return { monthGod: mGod, themes, risks, actions };
}

// period contribution to 财富 (w) and 事业 (c). add(dim, delta, text, rule)
export function rateWealthCareer(A, gz, add, s, extra = {}) {
  const dm = A.chart.dm, [g, z] = [gz[0], gz[1]];
  const gg = GOD_GROUP[tenGod(dm, g)], zg = GOD_GROUP[tenGodZhi(dm, z)];
  const able = canCarry(A), G = A.strength.groups, T = A.strength.total;
  const has = (grp, min = 0.08) => G[grp] / T >= min;
  const visGods = visibleGods(A);
  // ---- wealth ----
  if (gg === '财') add('w', able ? 1.2 : 0.4, able ? L(`天干${g}是财星，身能任财`, `Stem ${g} is a Wealth star and you can carry it`) : L(`天干${g}是财星，但身弱，求财辛苦`, `Stem ${g} is a Wealth star, but you are weak: earning takes effort`), 'H-wealth');
  if (zg === '财') add('w', able ? 0.6 : 0.2, L(`地支${z}本气是财`, `Branch ${z}'s main qi is Wealth`), 'H-wealth');
  if ((gg === '食伤' || zg === '食伤') && has('财')) add('w', 0.6, L(`${gg === '食伤' ? g : z}是食伤，生原局的财（食伤生财）`, `${gg === '食伤' ? g : z} is Output and feeds your chart's Wealth (食伤生财)`), 'H-wealth');
  if (gg === '比劫' || zg === '比劫') {
    if (able) add('w', -1, L(`${gg === '比劫' ? g : z}是比劫：身已不弱，防破财、合伙纠纷（比劫夺财）`, `${gg === '比劫' ? g : z} is Companions: you are already strong, so watch for losses and partnership disputes (比劫夺财)`), 'H-wealth');
    else add('w', 0.5, L(`${gg === '比劫' ? g : z}是比劫：帮身，身弱时反而更接得住财`, `${gg === '比劫' ? g : z} is Companions: it supports a weak self, so money is easier to hold`), 'H-wealth');
  }
  if ((gg === '官杀') && G.比劫 >= Math.max(G.财, G.食伤, G.官杀, G.印)) add('w', 0.5, L(`${g}是官杀，制住旺的比劫，护财`, `${g} is Power: it restrains strong Companions and protects Wealth`), 'H-wealth');
  const ku = MU[groupWx(ganWx(dm), '财')];
  if (ku && ['y', 'm', 'd', 'h'].some(c => A.chart.pillars[c]?.zhi === ku) && isChong(z, ku)) {
    if (able) add('w', 0.6, L(`${z}冲开原局财库${ku}，身能任财：易进财`, `${z} clashes open your wealth vault ${ku} and you can carry it: money comes in`), 'H-wealth');
    else add('w', -0.4, L(`${z}冲开原局财库${ku}，但身弱：进财也伴随破耗`, `${z} clashes open your wealth vault ${ku}, but you are weak: money comes in and goes out`), 'H-wealth');
  }
  // ---- career ----
  const guanTxt = gg === '官杀' ? g : zg === '官杀' ? z : null;
  if (guanTxt) {
    const k = gg === '官杀' ? 1 : 0.5;
    if (able || has('印', 0.1)) add('c', 1 * k, L(`${guanTxt}是官杀：职位、责任、机会${has('印', 0.1) ? '，有印相化（官印相生）' : ''}`, `${guanTxt} is Power: position, responsibility, opportunity${has('印', 0.1) ? ', eased by Resource (官印相生)' : ''}`), 'H-career');
    else add('c', 0.3 * k, L(`${guanTxt}是官杀，但身弱缺印：机会伴随压力`, `${guanTxt} is Power, but you are weak and lack Resource: chances come with pressure`), 'H-career');
  }
  if (gg === '印' || zg === '印') {
    const t = gg === '印' ? g : z;
    if (has('官杀', 0.1)) add('c', 0.8, L(`${t}是印，化原局官杀：贵人、提拔、资质`, `${t} is Resource and eases your chart's Power: mentors, promotion, qualifications`), 'H-career');
    else if (!able) add('c', 0.6, L(`${t}是印，生扶身弱的日主：学习进修、得人相助`, `${t} is Resource and supports a weak Day Master: study, help from others`), 'H-career');
    else add('c', 0.2, L(`${t}是印：适合学习、考证`, `${t} is Resource: good for study and certificates`), 'H-career');
  }
  const pg = tenGod(dm, g);
  if (pg === '伤官' && visGods.includes('正官') && !visGods.some(x => GOD_GROUP[x] === '印')) add('c', -1, L(`${g}伤官见原局正官，又无印：防与上司、规则冲突（伤官见官）`, `${g} Hurting Officer meets your Direct Officer with no Resource: watch for clashes with bosses and rules (伤官见官)`), 'H-career');
  if (pg === '正官' && visGods.includes('伤官') && !visGods.some(x => GOD_GROUP[x] === '印')) add('c', -1, L(`${g}正官遇原局伤官，又无印：防口舌是非（伤官见官）`, `${g} Direct Officer meets your Hurting Officer with no Resource: watch for arguments and gossip (伤官见官)`), 'H-career');
  if ((pg === '食神' || tenGodZhi(dm, z) === '食神') && (visGods.includes('七杀') || G.官杀 / T >= 0.15)) add('c', 0.7, L(`食神制原局七杀：有魄力、能扛事（食神制杀）`, `Eating God tames your Seven Killings: bold and able to carry weight (食神制杀)`), 'H-career');
  if (isChong(z, A.chart.pillars.m.zhi)) add('c', -0.4, L(`${z}冲月令${A.chart.pillars.m.zhi}：工作环境、岗位易变动`, `${z} clashes the month branch ${A.chart.pillars.m.zhi}: your job or workplace may change`), 'H-career');
  if (extra.tianyi) add('c', 0.4, L(`${z}是天乙贵人`, `${z} is your Nobleman 天乙贵人`), 'R-ss-tianyi');
  if (extra.yima) add('c', 0, L(`${z}是驿马：走动、出差、外派的机会`, `${z} is Travelling Horse 驿马: chances to travel or work away`), 'R-ss-yima');
}
const round = v => Math.round(v * 100) / 100;
export { MU as CAI_KU };
