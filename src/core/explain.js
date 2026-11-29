// Plain-language meaning of a relation: what the relation type means, and which 宫位 it lands on.
// HEURISTIC wording (RULES.md "H-explain"); the type meanings and 宫位 follow the sources there.
import { L } from './i18n.js';
import { wxName } from './terms.js';

const WXS = '木火土金水';
const miss = r => r.miss || (r.name.match(/缺(.)/) || [])[1] || '';
const wxW = r => (r.wx ? L(r.wx, wxName(WXS.indexOf(r.wx))) : '');
// which kind of 刑: 寅巳申 无恩, 丑戌未 恃势, 子卯 无礼
const xingKind = r => { const cs = (r.items || []).map(i => i.char).join(''); return /[寅巳申]/.test(cs) ? 'wuen' : /[丑戌未]/.test(cs) ? 'shishi' : /[子卯]/.test(cs) ? 'wuli' : ''; };
const XING_TEXT = {
  wuen: ['无恩之刑：付出了却不被领情，容易互相埋怨', 'ungrateful punishment: giving without being appreciated, so blame builds up'],
  shishi: ['恃势之刑：互相逞强、争主导', 'power-based punishment: both show strength and fight to lead'],
  wuli: ['无礼之刑：相处过于随便，说话容易失分寸', 'uncivil punishment: too casual with each other, words easily go too far'],
  '': ['相刑，代表摩擦和较劲', 'punishment: friction and contests of will'],
};
const TYPE = {
  三会: r => L(`三字凑成一方${r.wx || ''}气，是力量最强的合，代表同心、抱团`, `three branches form one direction of ${wxW(r)} qi: the strongest harmony, standing for unity and closing ranks`),
  三合: r => L(`三字结成${r.wx || ''}局，像三方结盟，代表合力`, `three branches form a ${wxW(r)} frame, like a three-way alliance: combined strength`),
  六合: () => L('一对一相合，代表吸引和默契', 'a one-to-one harmony: attraction and understanding'),
  五合: r => L('天干相合，代表互相欣赏、谈得来', 'the stems combine: mutual admiration, easy to talk to')
    + (r.hua ? (r.hua.ok ? L(`。相邻、化神得月令、不被克，所以合而化${r.wx}`, `. Side by side, the new element holds the month and nothing controls it, so they transform to ${wxW(r)}`)
      : L(`。合而不化：${r.hua.why.map(w => w.zh).join('；')}`, `. They combine without transforming: ${r.hua.why.map(w => w.en).join('; ')}`)) : ''),
  遥合: () => L('两个天干不相邻，隔着别的字遥相呼应：只算弱合，不化', 'the two stems are not side by side and call to each other across another stem: only a weak combination, and no transformation'),
  半合: r => L(`三合${r.wx}局还差一个${miss(r)}，有吸引但不完整；遇到${miss(r)}的流年或大运时才补齐`, `a ${wxW(r)} three-harmony that is missing ${miss(r)}: attraction, but incomplete. It completes in a year or luck pillar with ${miss(r)}`),
  暗合: () => L('藏干相合，代表不显于外的默契', 'the hidden stems combine: an unspoken understanding'),
  拱合: r => L(`隔着${miss(r)}遥相呼应，有相合的意思，但力量弱`, `calling to each other across ${miss(r)}: a hint of harmony, but weak`),
  半会: () => L('方局只差一字，有同气相投的倾向，力量弱', 'one branch short of a directional combo: a leaning toward the same qi, but weak'),
  生: () => L('一方的五行生扶另一方，是单向的支持', "one side's element supports the other: one-way support"),
  克: () => L('一方的五行克制另一方，是单向的约束，力量弱', "one side's element controls the other: a one-way restraint, and weak"),
  伏吟: () => L('干支完全相同：想法相近，也容易一起重复同样的问题', 'stem and branch exactly the same: similar thinking, and easy to repeat the same problems together'),
  六冲: () => L('正面相冲，代表对立和冲突，也代表变动', 'a head-on clash: opposition and conflict, and also change'),
  反吟: () => L('天克地冲，是最激烈的一种对立', 'the stems control and the branches clash: the sharpest kind of opposition'),
  六害: () => L('相害（相穿），代表暗中的妨碍：表面没事，私下容易有心结、误会，或被第三方挑拨', 'harm (相穿): hidden obstruction. Things look fine, but grudges, misunderstandings or a third party stirring things up are likely in private'),
  相刑: r => L(...XING_TEXT[xingKind(r)]),
  三刑: r => TYPE.相刑(r) + L('；三字齐全，力量更重', '; all three are present, so it weighs more'),
  自刑: () => L('同样的字相刑，代表各自较劲、钻牛角尖', 'the same branch punishes itself: each digs in and overthinks'),
  天干冲: () => L('天干相冲，代表想法、态度相反', 'the stems clash: opposite ideas and attitudes'),
  争合: () => L('两个相同的字争合一个字，代表有竞争者、三角关系', 'two identical stems compete to combine one: a rival, or a love triangle'),
  六破: () => L('相破，代表小摩擦、小损耗，影响轻', 'destruction: small friction and small losses, a light effect'),
};

// 宫位: 年柱 祖上长辈，月柱 父母兄弟与成长环境，日支 夫妻宫，时柱 子女与晚年
const AREA = { y: ['家族长辈', 'family elders'], m: ['父母家庭和生活圈', 'parents, family and social circle'], h: ['子女和未来规划', 'children and future plans'] };
const tone3 = (r, good, bad, mid) => (r.tone === 'good' ? good : r.tone === 'bad' ? bad : mid);

// returns [rank, text]; lower rank = more important 宫位
function where(r, names) {
  const its = r.items || [];
  const owners = [...new Set(its.map(i => i.owner))];
  const pair = names && owners.includes('A') && owners.includes('B');
  const has = (o, col, part) => its.some(i => (!o || i.owner === o) && i.col === col && (!part || i.part === part));
  const nm = o => (names ? names[o] : '');
  if (pair) {
    const pa = has('A', 'd', 'zhi'), pb = has('B', 'd', 'zhi');
    if (pa && pb) return [0, tone3(r, L('落在两人的夫妻宫：对婚姻的期待一致，是合婚里最看重的位置', 'on both spouse palaces: the same hopes for marriage. This is the position that matters most in a match'),
      L('落在两人的夫妻宫：婚姻里的日常相处最容易受影响，最值得留意', 'on both spouse palaces: everyday married life is affected most, so it deserves the most attention'), L('落在两人的夫妻宫，彼此牵动最直接', 'on both spouse palaces: you affect each other most directly'))];
    if (pa || pb) { const w = nm(pa ? 'A' : 'B'); return [1, tone3(r, L(`落在${w}的夫妻宫：${w}对这段关系的期待容易被满足`, `on ${w}'s spouse palace: ${w}'s hopes for this relationship are easily met`),
      L(`落在${w}的夫妻宫：${w}在婚姻里容易感到被打扰`, `on ${w}'s spouse palace: ${w} may feel disturbed in the marriage`), L(`落在${w}的夫妻宫`, `on ${w}'s spouse palace`))]; }
    const ga = has('A', 'd', 'gan'), gb = has('B', 'd', 'gan');
    if (ga && gb) return [2, tone3(r, L('是两人的日主本身：彼此最直接的吸引', 'between the two Day Masters themselves: the most direct attraction'), L('是两人的日主本身：性格上最直接的碰撞', 'between the two Day Masters themselves: the most direct clash of personalities'), L('是两人的日主本身', 'between the two Day Masters themselves'))];
    if (ga || gb) { const w = nm(ga ? 'A' : 'B'); return [3, tone3(r, L(`牵动${w}的日主本人：${w}会直接感受到这份好感`, `touches ${w}'s Day Master: ${w} feels this warmth directly`),
      L(`牵动${w}的日主本人：${w}会直接感受到这份压力`, `touches ${w}'s Day Master: ${w} feels this pressure directly`), L(`牵动${w}的日主本人`, `touches ${w}'s Day Master`))]; }
  } else if (has(null, 'd', 'zhi') && !owners.includes('P')) {
    return [1, tone3(r, L('落在夫妻宫：感情容易被引动、有缘分', 'on the spouse palace: love is easily stirred; there is affinity'), L('落在夫妻宫：感情和婚姻容易有波动', 'on the spouse palace: love and marriage may have ups and downs'), L('落在夫妻宫', 'on the spouse palace'))];
  }
  const areas = [...new Set(its.filter(i => AREA[i.col]).map(i => L(...AREA[i.col])))];
  if (!areas.length) return [9, ''];
  const a = areas.join(L('、', ', '));
  if (pair) return [4, tone3(r, L(`落在${a}：这些方面双方容易合得来`, `on ${a}: you two tend to get along in these areas`), L(`落在${a}：这些方面双方容易有分歧`, `on ${a}: you tend to disagree in these areas`), L(`落在${a}：这些方面会互相牵动`, `on ${a}: you affect each other in these areas`))];
  return [4, tone3(r, L(`落在${a}：这些方面比较顺`, `on ${a}: these areas go fairly smoothly`), L(`落在${a}：这些方面容易有摩擦`, `on ${a}: friction is likely in these areas`), L(`落在${a}`, `on ${a}`))];
}

// r: a relation (or a grouped relation); names: { A: '名', B: '名' } for a pair, omit for one chart
export function explainRelation(r, names) {
  const t = TYPE[r.type] ? TYPE[r.type](r) : '';
  let w;
  if (r.group && r.group.length > 1) {
    // a grouped relation: report its most important instance, and say when only some instances are there
    const all = r.group.map(g => where(g, names)), best = Math.min(...all.map(x => x[0]));
    w = all.find(x => x[0] === best)[1];
    if (w && all.some(x => x[0] !== best)) w = L('其中一处', 'in one of them, ') + w;
  } else w = where(r, names)[1];
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  return L([t, w].filter(Boolean).join('。') + (t || w ? '。' : ''), [t, w].filter(Boolean).map(cap).join('. ') + (t || w ? '.' : ''));
}
