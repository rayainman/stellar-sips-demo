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
// 第一次來、網址也沒指定語言時,先問要用哪一種
const langKnown = () => { try { return !!localStorage.getItem('drink-lang') || !!LANGS[new URLSearchParams(location.search).get('lang')]; } catch { return true; } };
const globe = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 6-6 12 0 18M12 3c6 6 6 12 0 18"/></g></svg>', otherLang = () => Object.keys(LANGS).find(l => l !== LANG);
function askLang() { if (langKnown() || S.nav || document.getElementById('tongue')) return; const e = document.createElement('dialog'), rest = ['world', 'hud', 'say'].map(i => document.getElementById(i)); e.id = 'tongue'; e.setAttribute('open', ''); e.setAttribute('aria-label', '選擇語言 Choose your language');
  e.innerHTML = `<p>選擇語言<br><span lang="en">Choose your language</span></p><div>${Object.entries(LANGS).map(([k, n]) => `<button lang="${k}" data-l="${k}"><i></i><b>${n}</b></button>`).join('')}</div>`; rest.forEach(x => x.inert = true); document.body.append(e); document.body.classList.add('asking');
  e.addEventListener('click', q => { const l = q.target.closest('button')?.dataset.l; if (!l || e.dataset.done) return; e.dataset.done = 1; FX.play('clink'); if (l !== LANG) return setTimeout(setLang, 160, l); try { localStorage.setItem('drink-lang', l); } catch {} rest.forEach(x => x.inert = false); document.body.classList.remove('asking'); e.classList.add('bye'); setTimeout(() => e.remove(), RM ? 0 : 420); });
  e.tabIndex = -1; e.focus({ preventScroll: true }); }
function setLang(l) { if (!LANGS[l] || l === LANG) return; try { localStorage.setItem('drink-lang', l); } catch {} if (typeof S === 'object' && S) { S.card = { t: '', m: '', h: '' }; S.res = null; save(); } const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u); }
