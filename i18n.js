// 多語系。原文(正體中文)就是查表的鑰匙,翻譯在最外層的 locales/,由 locales/build.mjs 產生 lang/<語言>.js。
//   T`茶茶${x}了`  → 查「茶茶{0}了」,再把值填回去;譯文可以調換 {0} {1} 的順序
//   資料檔(game.js 等)照寫中文,啟動時由 localize() 整份換掉
//   拿來比較或存檔的中文(例如 S.log 的類別)不要包 T,只在顯示時包:T(變數)
const LANGS = { 'zh-Hant': '中文', en: 'English' }, WORDS = {}; // WORDS[語言] = { 原文: 譯文 }
const LANG = (() => { const ok = l => LANGS[l] && l; let s = null; try { s = localStorage.getItem('drink-lang'); } catch {} return ok(new URLSearchParams(location.search).get('lang')) || ok(s) || (/^zh/i.test(navigator.language) ? 'zh-Hant' : 'en'); })();
document.documentElement.lang = LANG; document.write(`<script src="lang/${LANG}.js"><\/script>`); // 只載入目前的語言
const MISSING = new Set(); // 還沒翻的句子,測試時檢查
const word = k => { const v = WORDS[LANG]?.[k]; if (LANG === 'zh-Hant' || !/[\u3400-\u9fff]/.test(k)) return v ?? k; if (v === undefined) MISSING.add(k); return v ?? k; };
function T(s, ...v) { if (!s?.raw) return typeof s === 'string' ? word(s) : s; return word(s.reduce((a, x, i) => a + `{${i - 1}}` + x)).replace(/\{(\d+)\}/g, (m, i) => i < v.length ? v[i] : m); }
// 把整份資料裡的文字換成目前的語言;值相同但拿來當代號的欄位列在 skip
function localize(o, skip = []) { for (const k in o) if (!skip.includes(k)) { if (typeof o[k] === 'string') o[k] = word(o[k]); else if (o[k] && typeof o[k] === 'object') localize(o[k], skip); } return o; }
// 換語言:先存檔再重新載入,進度不會變。畫面上那句話是舊語言的,先清掉
function setLang(l) { if (!LANGS[l] || l === LANG) return; try { localStorage.setItem('drink-lang', l); } catch {} if (typeof S === 'object' && S) { S.card = { t: '', m: '', h: '' }; S.res = null; save(); } const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u); }
