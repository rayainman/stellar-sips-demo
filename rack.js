// 材料櫃:一座會轉的櫃子,一層四格,依星球排。轉到哪一層,就從哪一層拿罐子。材料再多也只是多幾層,版面不變。
// 桌上的罐子 S.bench(最多 5 罐)。拿、放、對調都由這裡管;倒飲料在 lab.js。
const BENCH_MAX = 5, RACK = (() => {
  const COLS = 4, TINT = ['#8fae5c', '#e7a7b8', '#7fb7d8', '#e2b04a', '#a58fd6', '#6fbfae'], R3 = 62 * Math.PI / 180, mod = (a, n) => (a % n + n) % n, has = i => S.stock[i] !== undefined;
  let r = null, rt = 0, rv = 0, dragR = null, notch = 0, o = 0, ov = 0, open = 0, pull = 0, pv = 0, F = [], away = new Set(), coming = [], glow = new Set(), shown = -1, memo = null, G = null;

  // ---- 哪些罐子在桌上 ----
  function bench() {
    const own = BREW.filter(has); if (!own.length) { S.bench = []; S.racked = []; return ['tea', 'berry']; } // 還沒採過:先擺兩個空罐
    if (!Array.isArray(S.bench)) S.bench = []; if (!Array.isArray(S.racked)) { if (!S.bench.length) S.bench = own.slice(0, BENCH_MAX); S.racked = [...own]; } // 舊存檔:先擺前五罐
    S.bench = [...new Set(S.bench)].filter(i => own.includes(i)).slice(0, BENCH_MAX);
    for (const i of own) if (!S.racked.includes(i)) { S.racked.push(i); if (S.bench.includes(i)) continue; if (S.bench.length < BENCH_MAX) S.bench.push(i); else glow.add(i); } // 新材料:有空位就上桌,沒有就在櫃子裡發光
    return S.bench; }
  // 圖鑑打開舊配方時用:需要的一定上桌,其餘照舊留著,放不下的從最後面收回櫃子
  function setBench(ids) { bench(); const need = [...new Set(Array.isArray(ids) ? ids : [])].filter(i => BREW.includes(i) && has(i)).slice(0, BENCH_MAX), was = S.bench, list = [...was, ...need.filter(i => !was.includes(i))];
    for (let n = list.length - 1; n >= 0 && list.length > BENCH_MAX; n--) if (!need.includes(list[n])) list.splice(n, 1);
    const add = list.filter(i => !was.includes(i)); S.bench = list; open = 0; coming.push(...add); add.forEach(i => { away.add(i); glow.delete(i); }); if (S.view === 'lab' && $('cam')) draw(); else save(); return [...list]; }

  // ---- 櫃子的層 ----
  const homeOf = id => MATS[id].planet || Object.keys(PLANETS).find(p => PLANET.mats(p).includes(id)) || 'tea';
  function rows() { if (memo?.n === BREW.length) return memo; const out = []; Object.keys(PLANETS).forEach((p, k) => { const ids = BREW.filter(i => homeOf(i) === p); for (let n = 0; n < ids.length; n += COLS) out.push({ p, k, ids: ids.slice(n, n + COLS) }); }); out.n = BREW.length; return memo = out; }
  const front = () => mod(Math.round(rt), rows().length), rowOf = id => rows().findIndex(x => x.ids.includes(id));
  const nameOf = p => (S.planets || ['tea']).includes(p) ? PLANETS[p].name : T`還沒到過的星球`;
  function turn(d) { if (rows().length < 2) return; dragR = null; rt = Math.round(rt) + d; FX.play('whoosh'); }
  function face(id) { const R = rows(), n = R.length, k = rowOf(id); if (k < 0) return; let d = mod(k - front(), n); if (d > n / 2) d -= n; if (d) rt = Math.round(rt) + d; }

  function html(L) { G = L.rack; const R = rows(), n = R.length; if (r === null) r = rt = notch = Math.max(0, R.findIndex(x => x.p === (S.planet || 'tea'))); shown = -1; const on = bench();
    const cell = i => { if (!i) return '<span class="rk-cell"></span>'; const known = has(i), out = known && on.includes(i), q = S.stock[i] || 0;
      return `<button class="rk-cell rk-jar ${known ? out ? 'out' : '' : 'unk'} ${glow.has(i) ? 'new' : ''}" id="rk-${i}" data-m="${i}" aria-label="${known ? out ? T`把${MATS[i].name}放回材料櫃` : T`把${MATS[i].name}拿到桌上，剩 ${q} 份` : T`還沒遇過的材料`}"><span class="rk-pic">${known ? labJar(i, q, 1) : ghostJar(i)}</span><small>${known ? MATS[i].name : T`？？？`}</small></button>`; };
    return `<div id="rack" class="${L.tall ? 'low' : ''}" style="left:${G.x}px;top:${G.y}px;width:${G.w}px;height:${G.h + (L.tall ? 80 : 0)}px;--cw:${G.cell}px;--jw:${G.jw}px;--rh:${G.rh}px;--crown:${G.crown}px;--cord:${G.cord}px;--fs:${G.fs}px">
      <${L.tall ? `button id="rk-open" aria-expanded="${!!open}"` : 'div'} class="rk-crown"><i class="rk-dot"></i><span id="rk-name"></span><span class="rk-pips">${R.map(() => '<i></i>').join('')}</span>${L.tall ? '<svg class="rk-chev" viewBox="0 0 24 14" aria-hidden="true"><path d="M3 11l9-8 9 8" fill="none" stroke="#fff3d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</${L.tall ? 'button' : 'div'}>
      <div class="rk-drum" style="height:${G.drum}px">${R.map((x, k) => `<div class="rk-row" data-r="${k}" style="--tint:${TINT[x.k % TINT.length]}"><i class="rk-board"></i>${Array.from({ length: COLS }, (_, c) => cell(x.ids[c])).join('')}</div>`).join('')}<i class="rk-shade"></i></div>
      ${n > 1 ? `<button id="rk-cord" aria-label="${T`拉一下，轉到下一層`}"><i class="rk-chain"></i><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 5l7.500 16 17.500 2-13 12 3.500 17.500L30 44l-15.500 8.500L18 35 5 23l17.500-2z" fill="#ffd27a" ${INK}/></svg></button>` : ''}</div>`; }
  const ghostJar = i => `<span class="jr"><svg viewBox="0 0 100 120" aria-hidden="true"><path d="M16 34q-4 6-4 14v54q0 12 12 12h52q12 0 12-12V48q0-8-4-14z" fill="#cfe0ea" fill-opacity=".16" stroke="#e9d3bd" stroke-opacity=".55" stroke-width="4" stroke-dasharray="7 7"/><rect x="18" y="10" width="64" height="24" rx="7" fill="#6d4a3c" stroke="#3b2226" stroke-width="4"/><g class="shadow" transform="translate(20 42)">${MAT_ART[i] || ''}</g></svg></span>`;

  // ---- 空中的罐子:拿在手上有重量,放開會落下 ----
  const rectOf = (id, where) => document.querySelector(`#${where === 'rack' ? 'rk' : 'jar'}-${id} .jr`)?.getBoundingClientRect();
  function lift(id, q, hold) { const e = document.createElement('div'), w0 = LAB.L.jw; e.className = 'rk-fly'; e.style.width = w0 + 'px'; e.innerHTML = labJar(id, S.stock[id] || 0, 1); document.body.append(e); const f = { id, e, w0, x: q[0], y: q[1], w: q[2], vx: 0, vy: 0, a: 0, av: 0, hold, tx: q[0], ty: q[1] }; F.push(f); away.add(id); return f; }
  const mid = b => [b.left + b.width / 2, b.top + b.height / 2, b.width];
  function send(f, where) { f.hold = 0; f.where = where; f.t = 0; f.x0 = f.x; f.y0 = f.y; f.w1 = f.w; const b = rectOf(f.id, where), q = b ? Math.hypot(b.left - f.x, b.top - f.y) : 0; f.dur = RM ? .01 : .24 + Math.min(.3, q / 2200); f.arc = Math.min(90, 26 + q * .14); }
  function put(id, at) { S.bench = S.bench.filter(i => i !== id); S.bench.splice(at ?? S.bench.length, 0, id); glow.delete(id); }
  const busy = () => hush || edit || page;
  // 上桌。f:已經拿在手上的罐子;swap:和桌上的哪一罐對調
  function take(id, f, at, swap) { if (!has(id) || S.bench.includes(id)) return; if (S.bench.length >= BENCH_MAX && !swap) { if (f) send(f, 'rack'); FX.play('clink'); S.bench.forEach((i, n) => LAB.bump(i, 130 + n * 12)); say('', '', T`桌上放滿 ${BENCH_MAX} 罐了。先放回一罐，或把這罐疊到想換掉的那罐上。`); return words(); }
    f ||= lift(id, mid(rectOf(id, 'rack')), 0); let g; if (swap) { at = S.bench.indexOf(swap); g = lift(swap, mid(rectOf(swap, 'bench')), 0); S.bench = S.bench.filter(i => i !== swap); } put(id, at); say('', ''); draw(); send(f, 'bench'); if (g) send(g, 'rack'); FX.play('pop'); }
  function back(id, f) { if (!S.bench.includes(id)) return; f ||= lift(id, mid(rectOf(id, 'bench')), 0); S.bench = S.bench.filter(i => i !== id); face(id); say('', ''); draw(); send(f, 'rack'); FX.play('pop'); }

  // ---- 手 ----
  const inside = (x, y, m = 0) => { const b = $('rack')?.getBoundingClientRect(); return b && x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m; };
  function down(e) { const t = e.target.closest?.('#rack'); if (S.view !== 'lab' || !t) return false; if (busy()) return true; const b = e.target.closest('button'), h = { id: e.pointerId, x: e.clientX, y: e.clientY, ly: e.clientY, d: 0 };
    if (b?.id === 'rk-open') hand = { ...h, t: 'pull', o0: o }; else if (b?.id === 'rk-cord') hand = { ...h, t: 'cord' };
    else { const m = b?.dataset.m, ok = m && has(m) && !S.bench.includes(m) && !away.has(m); hand = { ...h, t: ok ? 'carry' : 'roll', i: m, from: 'rack', r0: r }; if (ok) b.classList.add('up'); } return true; }
  // 從桌上直接拿起來(直式打開櫃子時,或在桌上往櫃子的方向拖)
  function pickBench(id, e, h) { const b = rectOf(id, 'bench'); if (!b) return; const f = lift(id, mid(b), 1); hand = { id: e.pointerId, x: h?.x ?? e.clientX, y: h?.y ?? e.clientY, t: 'carry', i: id, from: 'bench', f, d: h ? 99 : 0 }; f.tx = e.clientX; f.ty = e.clientY; FX.play('clink'); $('world').classList.remove('busy'); }
  function move(e, h) { const x = e.clientX, y = e.clientY, dx = x - h.x, dy = y - h.y; h.d = Math.max(h.d, Math.hypot(dx, dy));
    if (h.t === 'cord') { pull = clamp(dy, -20, 70); return; } if (h.t === 'pull') { if (h.d > 6) o = clamp(h.o0 - dy / G.drum, 0, 1); h.v = y - h.ly; h.ly = y; return; }
    if (h.t === 'roll') { if (h.d > 6) { dragR = h.r0 - dy / G.rh; h.v = (h.v || 0) * .5 + (h.ly - y) / G.rh * .5; h.ly = y; } return; }
    if (!h.f) { if (h.d < 9) return; if (Math.abs(dy) > Math.abs(dx) && (LAB.L.tall ? dy > 0 : dy < 0)) { h.t = 'roll'; $('rk-' + h.i)?.classList.remove('up'); return; } h.f = lift(h.i, mid(rectOf(h.i, 'rack')), 1); FX.play('clink'); }
    h.f.tx = x; h.f.ty = y - (e.pointerType === 'mouse' ? 0 : 34); $('rack').classList.toggle('over', h.from === 'bench' && inside(x, y, 24)); const s = h.from === 'rack' && !inside(x, y) && S.bench.length >= BENCH_MAX ? near(x, y) : null; document.querySelectorAll('.jar').forEach(j => j.classList.toggle('over', j.dataset.x === s)); }
  const near = (x, y) => S.bench.find(i => { const b = rectOf(i, 'bench'); return b && x > b.left - 12 && x < b.right + 12 && y > b.top - 26 && y < b.bottom + 40; });
  const slotAt = (x, id) => S.bench.filter(i => i !== id && mid(rectOf(i, 'bench'))[0] < x).length;
  function up(e, h) { const x = e.clientX, y = e.clientY, tap = h.d < 9, no = e.type === 'pointercancel'; document.querySelectorAll('.jar.over').forEach(j => j.classList.remove('over')); $('rack')?.classList.remove('over'); $('rk-' + h.i)?.classList.remove('up');
    if (h.t === 'cord') { if (!no && (tap || pull > 22)) turn(1); else if (!no && pull < -14) turn(-1); if (tap) pv = 420; return; }
    if (h.t === 'pull') return setOpen(tap ? !open : (h.v || 0) < -2 || (h.v || 0) <= 2 && o > .5);
    if (h.t === 'roll') { if (dragR !== null) { rt = Math.round(dragR + clamp((h.v || 0) * 5, -.7, .7)); r = dragR; dragR = null; return; } if (tap && h.i && !no) press(h.i); return; }
    if (!h.f) return no || !tap ? 0 : press(h.i); const f = h.f;
    if (h.from === 'rack') { if (no || inside(x, y)) { face(h.i); return send(f, 'rack'); } const s = S.bench.length >= BENCH_MAX && near(x, y); return take(h.i, f, slotAt(x, h.i), s); }
    if (!no && (tap || inside(x, y, 24))) return back(h.i, f); const L = LAB.L, b = rectOf(h.i, 'bench'); if (!no && b && Math.abs(y - mid(b)[1]) < L.jw * 1.4) { const n = slotAt(x, h.i); if (n !== S.bench.indexOf(h.i)) { put(h.i, n); draw(); } } send(f, 'bench'); save(); }
  // 點一下(或鍵盤 Enter)
  function press(id) { if (busy() || !id || away.has(id)) return; if (!has(id)) { FX.play('clink'); say('', '', T`這罐是空的。還沒遇過這種材料。`); return words(); } S.bench.includes(id) ? back(id) : take(id); }
  function key(b) { if (b.id === 'rk-open') return setOpen(!open); if (b.id === 'rk-cord') { pv = 420; return turn(1); } press(b.dataset.m); }
  function setOpen(v) { v = v ? 1 : 0; if (v !== open) FX.play(v ? 'whoosh' : 'clink'); open = v; $('rk-open')?.setAttribute('aria-expanded', !!open); shown = -1; }
  addEventListener('keydown', e => { const a = document.activeElement; if (S?.view !== 'lab' || busy() || !a) return; const jar = a.classList.contains('jar'), slot = a.closest('#rack');
    if (e.key === 'Escape' && open && LAB.L.tall) { setOpen(0); return $('rk-open')?.focus(); }
    if (jar && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); const n = S.bench.indexOf(a.dataset.x); back(a.dataset.x); return $('jar-' + (S.bench[n] || S.bench[n - 1]))?.focus({ preventScroll: true }); }
    if (jar && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const n = S.bench.indexOf(a.dataset.x) + (e.key === 'ArrowRight' ? 1 : -1); return $('jar-' + S.bench[n])?.focus(); }
    if (!slot) return; const f = { ArrowUp: -1, ArrowDown: 1 }[e.key], s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (f) { e.preventDefault(); const c = Math.max(0, rows()[front()].ids.indexOf(a.dataset.m)); turn(f); state(); if (a.dataset.m) { const l = rows()[front()].ids, b = $('rk-' + l[Math.min(c, l.length - 1)]); if (b) { b.parentElement.style.visibility = ''; b.focus({ preventScroll: true }); } } }
    if (s && a.dataset.m) { e.preventDefault(); const l = rows()[front()].ids; $('rk-' + l[l.indexOf(a.dataset.m) + s])?.focus({ preventScroll: true }); } });
  let spun = 0; addEventListener('wheel', e => { if (S?.view !== 'lab' || busy() || !e.target.closest?.('#rack') || performance.now() - spun < 260 || Math.abs(e.deltaY) < 4) return; spun = performance.now(); turn(Math.sign(e.deltaY)); }, { passive: true });

  // ---- 每一格 ----
  const steps = (dt, f) => { for (let q = dt; q > 0; q -= 1 / 120) f(Math.min(q, 1 / 120)); };
  function state() { const k = front(), key = k + '|' + open + LAB.L.tall; if (shown === key) return; shown = key; const R = rows(), x = R[k], name = $('rk-name'); if (!name) return; name.textContent = LAB.L.tall && !open ? T`材料櫃` : nameOf(x.p); const el = $('rack'); el.style.setProperty('--now', TINT[x.k % TINT.length]);
    el.querySelectorAll('.rk-row').forEach((e, n) => e.inert = n !== k || !!LAB.L.tall && !open); el.querySelectorAll('.rk-pips i').forEach((e, n) => e.className = n === k ? 'on' : ''); const c = $('rk-cord'); if (c) c.inert = !!(LAB.L.tall && !open); }
  function tick(dt) { const lab = S.view === 'lab' && $('rack'); if (!lab) { if (F.length) { F.forEach(f => f.e.remove()); F = []; } away = new Set(coming); o = ov = open = 0; return; }
    const L = LAB.L, R = rows(), n = R.length; if (!L?.rack) return; G = L.rack; state();
    // 轉:彈簧帶著慣性,過一格響一下
    if (dragR !== null) r = dragR; else if (RM) { r = rt; rv = 0; } else steps(dt, s => { rv += ((rt - r) * 130 - rv * 15) * s; r += rv * s; }); if (Math.abs(rt - r) < .0008 && Math.abs(rv) < .004 && dragR === null) { r = rt; rv = 0; }
    if (Math.round(r) !== notch) { notch = Math.round(r); FX.play('clink'); if (dragR !== null) rt = notch; }
    const mark = r + '|' + G.rh; if (lab.dataset.r !== mark) { lab.dataset.r = mark; lab.querySelectorAll('.rk-row').forEach((e, k) => { let d = mod(k - r, n); if (d > n / 2) d -= n; const a = d * R3, fade = n === 2 ? 1 - clamp((Math.abs(d) - .72) / .26, 0, 1) : 1, vis = Math.abs(a) < 1.5 && fade > 0; e.style.visibility = vis ? '' : 'hidden'; if (!vis) return; e.style.transform = `translateY(${Math.sin(a) * G.rh * .86}px) scaleY(${Math.cos(a)})`; e.style.opacity = (.25 + .75 * Math.cos(a) ** 2) * fade; e.style.zIndex = Math.round(Math.cos(a) * 9); }); }
    if (hand?.t !== 'cord') { if (RM) pull = pv = 0; else steps(dt, s => { pv += (-pull * 260 - pv * 12) * s; pull += pv * s; }); } $('rk-cord')?.style.setProperty('--p', pull.toFixed(1) + 'px');
    if (L.tall) { if (hand?.t !== 'pull') { if (RM) o = open; else steps(dt, s => { ov += ((open - o) * 170 - ov * 24) * s; o += ov * s; }); } lab.style.transform = `translateY(${(1 - o) * G.drum}px)`; } else o = 0;
    $('world').classList.toggle('racked', o > .3);
    if (coming.length && !hand) { const go = coming; coming = []; go.forEach((id, k) => { if (!rectOf(id, 'bench')) return away.delete(id); const b = lab.getBoundingClientRect(), f = lift(id, [b.left + b.width / 2, L.tall ? H + 30 : b.top + b.height * .55, G.jw], 0); send(f, 'bench'); f.t = RM ? 0 : -k * .35; }); }
    lab.querySelectorAll('.rk-jar').forEach(e => e.classList.toggle('gone', away.has(e.dataset.m)));
    for (const f of [...F]) {
      if (f.hold) { if (hand?.f !== f) { send(f, S.bench.includes(f.id) ? 'bench' : 'rack'); continue; } f.w += (f.w0 - f.w) * (1 - Math.exp(-12 * dt)); if (RM) { f.x = f.tx; f.y = f.ty; } else steps(dt, s => { f.vx += ((f.tx - f.x) * 210 - f.vx * 21) * s; f.vy += ((f.ty - f.y) * 210 - f.vy * 21) * s; f.x += f.vx * s; f.y += f.vy * s; f.av += ((clamp(f.vx * .0008, -.45, .45) - f.a) * 150 - f.av * 11) * s; f.a += f.av * s; }); }
      else { f.t += dt / f.dur; const t = clamp(f.t, 0, 1), b = rectOf(f.id, f.where); if (!b || t >= 1) { f.e.remove(); F.splice(F.indexOf(f), 1); away.delete(f.id); if (b) { if (f.where === 'bench') LAB.thud(f.id); else { FX.play('clink'); if (!RM) $('rk-' + f.id)?.querySelector('.rk-pic').animate([{ transform: 'scale(1.12,.84)' }, { transform: 'scale(.96,1.05)' }, { transform: 'none' }], { duration: 260 }); } } save(); continue; } const m = mid(b), e = t * t * (3 - 2 * t); f.x = f.x0 + (m[0] - f.x0) * e; f.y = f.y0 + (m[1] - f.y0) * t - f.arc * 4 * t * (1 - t); f.w = f.w1 + (m[2] - f.w1) * e; f.a *= Math.exp(-9 * dt); }
      f.e.style.transform = `translate(${f.x}px,${f.y}px) translate(-50%,-50%) rotate(${f.a}rad) scale(${f.w / f.w0})`; f.e.querySelector('.lq')?.setAttribute('transform', `rotate(${-f.a * 57.2958} 50 74)`); } }
  return { bench, setBench, html, tick, down, move, up, key, turn, pickBench, away: id => away.has(id), get o() { return o; }, get open() { return open; }, rows };
})();
LAB.setBench = RACK.setBench;
