// 白天、傍晚、夜晚的光,以及你不在時店裡發生的事。
// 光色是一組會慢慢過渡的 CSS 變數,場景只要放 DAY.veil(),不用自己判斷時間。
const DAY = (() => {
  // m:牆面與景物乘上的顏色(上、下);s:天光疊上去的顏色;w:窗外;b:吧台;lamp 燈暈、beam 窗光、star 星星
  const P = [
    { m1: [255, 252, 244], m2: [255, 246, 232], s: [255, 238, 196, .2], w: [255, 255, 255], ws: [168, 214, 255, .38], b: [255, 252, 246], lamp: .22, beam: .62, bc: [255, 240, 190], star: 0, sun: 1 },
    { m1: [255, 226, 214], m2: [255, 214, 188], s: [255, 170, 120, .1], w: [255, 224, 206], ws: [255, 150, 100, .16], b: [255, 236, 220], lamp: .85, beam: .4, bc: [255, 184, 120], star: .2, sun: .35 },
    { m1: [120, 122, 196], m2: [172, 150, 196], s: [84, 90, 190, .1], w: [96, 106, 186], ws: [60, 70, 170, .16], b: [214, 194, 214], lamp: 1.15, beam: .3, bc: [170, 196, 255], star: 1, sun: 0 }];
  const clone = o => JSON.parse(JSON.stringify(o)); let now = null, was = '';
  const near = (a, b, k) => Array.isArray(a) ? a.map((x, i) => near(x, b[i], k)) : Math.abs(b - a) < .004 ? b : a + (b - a) * k, rgb = c => c.length > 3 ? `rgba(${c.map((x, i) => i < 3 ? Math.round(x) : x.toFixed(3))})` : `rgb(${c.map(Math.round)})`;
  function put() { const st = document.documentElement.style, o = { m1: rgb(now.m1), m2: rgb(now.m2), s: rgb(now.s), w: rgb(now.w), ws: rgb(now.ws), b: rgb(now.b), bc: `${now.bc.map(Math.round)}`, lamp: now.lamp.toFixed(3), beam: now.beam.toFixed(3), star: now.star.toFixed(3), sun: now.sun.toFixed(3) }; for (const k in o) st.setProperty('--d-' + k, o[k]); }
  function tick(dt) { const to = P[S.time] || P[1]; if (now && was === 'still' + S.time) return; if (!now || RM) { now = clone(to); put(); was = 'still' + S.time; return; }
    was = ''; const k = 1 - Math.exp(-dt * 1.7); let same = 1; for (const q in to) { now[q] = near(now[q], to[q], k); if (JSON.stringify(now[q]) !== JSON.stringify(to[q])) same = 0; } const far = Object.keys(to).some(q => [].concat(to[q]).some((x, i) => Math.abs(x - [].concat(now[q])[i]) > (x > 2 ? .6 : .006))); if (!far || same) { now = clone(to); was = 'still' + S.time; } put(); }
  // 每晚都一樣的星星
  const dots = (n, seed) => { let x = seed; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;--z:${(1.5 + r() * 2.4).toFixed(1)}px;animation-delay:${(-r() * 4).toFixed(1)}s"></i>`).join(''); };
  // where:room 室內、out 戶外。取代原本夜裡蓋的那層黑
  const veil = where => where === 'room' ? '<div class="veil"></div><div class="veil sky"></div><div class="beam"></div><div class="lamplit"></div>' : `<div class="veil out"></div><div class="veil sky"></div><div class="nightstars">${dots(34, 77)}</div>`;
  function mount() { if (!now) tick(0); const w = document.querySelector('#cam>.win,#ncam>.win,#world>.win'); if (w && !w.querySelector('.pane')) w.insertAdjacentHTML('beforeend', `<div class="pane"><i class="tint"></i><i class="sunny"></i><b></b><div class="nightstars">${dots(16, 31)}</div></div>`);
    const b = document.querySelector('.beam'); if (b && w) { b.style.left = w.offsetLeft + w.offsetWidth * .5 + 'px'; b.style.top = w.offsetTop + w.offsetHeight * .5 + 'px'; b.style.width = w.offsetWidth * 2.6 + 'px'; b.style.height = w.offsetWidth * 2 + 'px'; } else if (b) b.remove(); board(); }

  // ---- 你不在的時候 ----
  // 存檔裡只記代號與數字,顯示時才寫成句子
  const LINE = {
    sold: (n, c) => T`賣出 ${n} 杯，${c} 星幣放在罐子裡。`, full: m => T`${MATS[m]?.name}長滿了。`, grew: (m, k) => T`${MATS[m]?.name}多長了 ${k} 份。`,
    // 誰顧了店、誰偷喝了一杯:名字從 CREW 來,不預設是哪一隻
    duo1: (a, b) => T`${CREW.name(a)}和${CREW.name(b)}輪流顧店，後來一起睡著了。`, duo2: (a, b) => T`${CREW.name(a)}滾到吧台底下，${CREW.name(b)}找了很久。`,
    keep1: a => T`${CREW.name(a)}顧了店，把吧台擦了三遍，只有邊邊是乾淨的。`, keep2: a => T`${CREW.name(a)}顧了店，等到打瞌睡。`, keep3: a => T`${CREW.name(a)}顧了店，還教一位客人怎麼用吸管。`,
    self: () => T`沒有人顧店。客人自己拿了飲料，零錢也自己放好了。`, sip: (a, d) => T`${CREW.name(a)}偷喝了一杯${esc(d)}，杯子洗得很乾淨。`, idle: a => T`${CREW.name(a)}在窗邊看了一會兒雲。`,
    reg: (g, d) => T`${GUESTS.find(x => x.id === g)?.name}留言：「路過，喝了${esc(d)}。下次換你在。」`, tasty: d => T`客人留言：「${esc(d)}很好喝，謝謝。」`, warm: () => T`客人留言：「窗戶的光很暖，坐了一下就走。」` };
  const line = l => Array.isArray(l) ? LINE[l[0]]?.(...l.slice(1)) ?? '' : esc(l);
  const CAP = 60, CUPS = 20; // 再久也只會賣這麼多,陪店裡過日子才是主要收入
  function away(min) { const lines = []; let n = 0, sum = 0;
    if (min > 5 && S.menu.length && !S.q) { const had = S.away || { n: 0, sum: 0 }, max = Math.min(CUPS - had.n, Math.ceil(min / 5)); for (let i = 0; i < max && had.sum + sum < CAP; i++) { const b = entry(pick(S.menu)); if (!b) continue; b.sold++; n++; sum += PRICE[tierOf(MENU.of(b).s)]; } sum = Math.min(sum, CAP - had.sum); n += had.n; sum += had.sum; if (n) lines.push(['sold', n, sum]); }
    if (min <= 5) return; const grew = PLACES.filter(p => p.mat && S.open.includes(p.id) && S.cut[p.id] && S.stock[p.mat] !== undefined).map(p => { const m = MATS[p.mat], a = Math.min(m.cap, Math.max(0, Math.floor((S.seen - S.cut[p.id]) / 1000 / m.rate))); return [p.mat, grown(p) - a, grown(p) >= m.cap]; }).filter(g => g[1] > 0);
    if (grew.length) grew.forEach(([a, k, full_]) => lines.push(full_ ? ['full', a] : ['grew', a, k]));
    const ids = CREW.live(); if (ids.length) CREW.sync(); const [a, b] = ids.filter(CREW.on).sort(() => Math.random() - .5), full_ = S.menu.map(entry).filter(x => x?.cups > 0);
    if (n) lines.push(b ? [pick(['duo1', 'duo2']), a, b] : a ? [pick(['keep1', 'keep2', 'keep3']), a] : ['self']); // 沒賣東西就不寫顧店
    if (ids.length && full_.length && Math.random() < .35) { const x = pick(full_); x.cups--; lines.push(['sip', pick(ids), x.name]); } else if (ids.length && !n) lines.push(['idle', pick(ids)]);
    const g = pick(GUESTS.filter(x => S.visits[x.id])), d = S.menu.length && entry(pick(S.menu)); if (n && d) lines.push(g && Math.random() < .6 ? ['reg', g.id, d.name] : pick([['tasty', d.name], ['warm']])); if (!lines.length) return;
    S.away = { n, sum, lines, read: 0 }; log('回到店裡', `${n} / ${sum}`); if (!S.nav) return; S.view = 'shop'; S.at = null; say('', T`你回來了。`, T`吧台上有一張紙條。`); S.card.away = 1; }
  const jarOf = n => `<svg viewBox="0 0 100 116" aria-hidden="true"><defs><linearGradient id="cj" x2="1"><stop stop-color="#fff" stop-opacity=".75"/><stop offset=".4" stop-color="#dff2ff" stop-opacity=".28"/><stop offset="1" stop-color="#a9c9e6" stop-opacity=".5"/></linearGradient></defs><path d="M18 34q-6 6-6 16v46q0 14 14 14h48q14 0 14-14V50q0-10-6-16z" fill="url(#cj)"/>${Array.from({ length: Math.min(15, Math.ceil(n / 3)) }, (_, i) => `<g transform="translate(${27 + i % 4 * 15 + (i >> 2) % 2 * 5} ${100 - (i >> 2) * 11}) rotate(${i * 47 % 40 - 20})"><ellipse rx="10" ry="7" fill="#f7c85a" stroke="#4b342b" stroke-width="3"/><path d="M-5-2q5-3 9 0" stroke="#fff3b8" stroke-width="2.4" fill="none"/></g>`).join('')}<path d="M18 34q-6 6-6 16v46q0 14 14 14h48q14 0 14-14V50q0-10-6-16z" fill="none" stroke="#4b342b" stroke-width="4.5" stroke-linejoin="round"/><path d="M22 52v36" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><rect x="14" y="22" width="72" height="14" rx="7" fill="#fdeedb" stroke="#4b342b" stroke-width="4.5"/></svg>`;
  const noteSvg = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M12 20l66-12 12 62-66 12z" fill="#fff3da" stroke="#4b342b" stroke-width="4.5" stroke-linejoin="round"/><path d="M24 34l46-8M27 47l46-8M30 60l28-5" stroke="#b98a68" stroke-width="4" stroke-linecap="round"/><path d="M78 8l12 62-10 2" fill="none" stroke="#d9b98f" stroke-width="4"/><circle cx="44" cy="15" r="6.5" fill="#e8697a" stroke="#4b342b" stroke-width="3.5"/></svg>';
  function board() { if (S.view !== 'shop' || !S.away || !$('cam')) return; const A = S.away, L = SHOP.L, wide = W > H * 1.1, X = x => wide ? W / 2 + (x - 960) * L.k : W / 2 + x * L.k / .54, y = L.top + (wide ? 50 : 26) * L.k / (wide ? 1 : .54), jw = Math.max(48, 104 * L.k); const e = document.createElement('div'); e.id = 'away'; e.innerHTML = (A.sum ? it((wide ? X(1530) : X(112)) + 'px', y + 'px', hot('tips', '', jarOf(A.sum), { w: jw, aria: T`零錢罐：收下 ${A.sum} 星幣` })) : '') + (A.read ? '' : it((wide ? X(1670) : X(162)) + 'px', y + 4 + 'px', hot('memo', '', noteSvg, { w: jw * 1.06, c: 'want', aria: T`看紙條` }))); $('cam').append(e); }
  function read() { const A = S.away; if (!A || $('letter')) return; const e = document.createElement('div'); e.id = 'letter'; e.innerHTML = `<button aria-label="${T`把紙條放回去`}"><span>${T`你不在的時候`}</span>${A.lines.map(line).filter(Boolean).map(l => `<p>${l}</p>`).join('')}</button>`; document.body.append(e); FX.play('clink'); const m = $('memo') && FX.mid($('memo')), b = e.firstChild; if (m && !RM) b.animate([{ transform: `translate(${m[0] - W / 2}px,${m[1] - H / 2}px) scale(.16) rotate(-14deg)` }, { transform: 'scale(1.03) rotate(1deg)', offset: .75 }, { transform: 'rotate(-1.2deg)' }], { duration: 420, easing: 'ease-out' }); b.focus({ preventScroll: true }); }
  function shutNote() { $('letter')?.remove(); if (S.away) { S.away.read = 1; if (!S.away.sum) S.away = null; } if (S.card.away) { say('', '', S.away ? T`零錢罐滿滿的。` : ''); S.card.away = S.away ? 1 : 0; } draw(); ($('tips') || $('sign'))?.focus?.({ preventScroll: true }); }
  function collect() { const A = S.away; if (!A?.sum) return; const [x, y, r] = FX.mid($('tips')), n = A.sum; S.coins += n; A.sum = 0; if (A.read) S.away = null; FX.play('coin'); FX.burst(x, r.top, 26); rise(T`+${n} 星幣`, x, r.top); log('收零錢罐', n); if (S.card.away && !S.away) say('', ''); draw(); }
  addEventListener('click', e => { if (e.target.closest?.('#letter')) { e.stopImmediatePropagation(); return shutNote(); } const b = e.target.closest?.('#tips,#memo'); if (!b || muted) return; e.stopImmediatePropagation(); b.id === 'tips' ? collect() : read(); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('letter')) shutNote(); });
  return { tick, mount, veil, away, get now() { return now; } };
})();
