// Language for every text the app shows: 'zh' (default) or 'en'.
// L(zh, en) picks one at the moment the text is built, so screens are rebuilt after a switch.
// Identifiers such as relation types (六合), ten-god names (正财) and ratings (利) stay Chinese inside the
// engine; terms.js turns them into display words.

let lang = 'zh';
export const setLang = l => { lang = l === 'en' ? 'en' : 'zh'; };
export const getLang = () => lang;
export const isEn = () => lang === 'en';
export const L = (zh, en) => (lang === 'en' ? en : zh);
// list joiners and punctuation that differ between the two languages
export const SEP = () => L('、', ', ');
export const SEMI = () => L('；', '; ');
export const COLON = () => L('：', ': ');
export const paren = s => L(`（${s}）`, ` (${s})`);
