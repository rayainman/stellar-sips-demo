// 研發室的手感。動作參數和 spike/stellar/src/shop.rs 相同:拿起、傾斜、倒、放回、鏡頭、茶茶。
const PART_TIME = .17, SIP = 900;
const LAB = (() => {
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, follow = (a, b, v, dt) => b + (a - b) * Math.exp(-(RM ? 40 : v) * dt);
  let L = null, P = {}, lift = {}, timer = 0, flow = null, over = null, mouse = [0, 0], cam = [0, 0], push = 0, tm = 0, lean = 0, hop = 0, hv = 0, sq = 0, sv = 0;
  // 橫式沿用執行檔的構圖(1920×1080);直式把罐子移到下排,杯子盡量大
  function layout() { const n = RACK.bench().length; // 桌上的罐數由材料櫃決定(最多 5)
    if (W > H * 1.1) { const k = Math.min(H / 1080, W / 1560), X = x => W / 2 + (x - 960) * k, Y = y => H / 2 + (y - 540) * k, gap = Math.min(172 * k, (W - X(1240) - 24 * k) / Math.max(n, 2)), jw = Math.min(158 * k, gap * .94), cell = Math.max(130 * k, 62), cord = Math.max(56 * k, 40), fs = clamp(17 * k, 11, 16), rj = cell * .7, crown = Math.max(46 * k, 30), rh = rj * 1.2 + fs * 2.5 + 16 * k, drum = rh * 1.42, rw = cell * 4 + cord + 22, rx = Math.min(X(1250), W - rw - 14), ry = Math.max(64, Y(515) - crown - drum);
      return L = { k, gap, rack: { x: rx, y: ry, w: rw, h: crown + drum, cell, jw: rj, rh, drum, crown, cord, fs }, top: Y(718), face: 130 * k, cup: [X(900), Y(800)], cw: 380 * k, cha: [X(555), Y(812)], ch: 400 * k, jw, jars: Array.from({ length: n }, (_, i) => [X(1240) + gap * (i + (n < 4 ? .4 : n > 4 ? .1 : 0)), Y(812)]), sink: [X(255), Y(838)], sw: 112 * k, tray: [X(400), Y(842)], tw: 190 * k, fix: [X(110), Y(724)], fw: 150 * k, win: [X(270), Y(285), 440 * k], pop: [rx + (rw - cord) / 2, Y(440)], big: 150 * k, lamp: [X(1324), Y(100)] }; }
    const k = Math.min(W / 390, H / 740, 1.5), top = H * .59, cw = 204 * k, jw = Math.min(88 * k, W / (Math.max(n, 3) + .45)), m = W / 2, gap = Math.min(jw * 1.12, (W - 12) / Math.max(n, 1)), crown = Math.max(40 * k, 36), cord = 44, cell = (W - cord - 26) / 4, fs = clamp(13 * k, 11, 14), rj = Math.min(cell * .7, 70 * k), rh = rj * 1.2 + fs * 2.5 + 10, drum = rh * 1.22, base = H - crown - 42 * k, js = Math.min(.82, (H - crown - drum - 10 - top - 26 * k) / (jw * 1.2));
    return L = { k: k * .54, gap, tall: 1, js, rack: { x: 0, y: H - crown - drum, w: W, h: crown + drum, cell, jw: rj, rh, drum, crown, cord, fs }, rise: H - crown - drum - 10 - base, top, face: 62 * k, cup: [m + 6 * k, top + 34 * k], cw, cha: [m - 122 * k, top + 66 * k], ch: 196 * k, jw, jars: Array.from({ length: n }, (_, i) => [m + (i - (n - 1) / 2) * gap, base]), sink: [m - 150 * k, top + 74 * k], sw: 70 * k, tray: [m + 132 * k, top + 72 * k], tw: 122 * k, fix: [m + 158 * k, top + 5 * k], fw: 70 * k, win: [m - 112 * k, top - 218 * k, 132 * k], pop: [m + 138 * k, top + 34 * k - 226 * k + 26 * k], big: 58 * k, lamp: [m + 60 * k, 0] };
  }
  const cupBox = () => { const h = L.cw * 470 / 380; return { h, y: L.cup[1] - h * .95, base: L.cup[1] - h * .045, tall: h * .711 }; };
  const world = (x, y) => { const z = 1 + .09 * push; return [(x - W / 2) * z + W / 2 + cam[0], (y - H / 2) * z + H / 2 + cam[1]]; };

  function grab(i, e) { // 拿起罐子。還沒舉到杯口之前不會出水
    if (hush || RACK.away(i)) return; if (RACK.open) return S.bench.includes(i) ? RACK.pickBench(i, e) : 0; const id = e.pointerId, ids = idsOf(S.cup), at = { x: e.clientX, y: e.clientY }, no = t => { say('', '', t); words(); FX.play('clink'); hand = { t: 'pour', id, i, dry: 1, ...at }; }; // dry:倒不出來,但還是可以放回櫃子
    if (!(S.stock[i] > 0)) return no(T`${MATS[i].name}用完了，再去採一點。`); if (full()) return no(S.res ? T`杯子還是滿的。用湯匙舀掉一點，或把整杯拖到水桶。` : T`滿了。點杯子喝喝看，或用湯匙舀掉一點。`);
    if (!S.cup[i] && ids.length >= kindsMax()) return no(S.fixed ? T`一杯最多三種材料。` : T`設備故障，一杯只能放兩種材料。`);
    hand = { t: 'pour', id, i, ...at }; timer = 0; FX.play('clink'); say('', ''); words(); $('world').classList.add('busy'); }
  // 往櫃子的方向拖(橫式往上,直式往下),就不是要倒,是要放回去。已經出水就不再改
  function steer(e, h) { if (h.wet || flow) { h.wet = 1; return; } const dx = e.clientX - h.x, dy = (e.clientY - h.y) * (L.tall ? 1 : -1); if (dy > Math.max(9, h.far || 0) && dy > Math.abs(dx)) { h.far = dy; h.pause = tm + .5; } /* 看起來要往櫃子走,先等一下再出水 */ if (dy > 26 && dy > Math.abs(dx) * 1.2 && S.bench.includes(h.i)) { timer = 0; RACK.pickBench(h.i, e, h); } }
  function drop() { flow = null; timer = 0; $('world').classList.remove('busy'); cupNow(); words(); save(); }

  function tick(dt, t) { RACK.tick(dt);
    if (S.view !== 'lab' && $('cam')) { flow = null; L = S.view === 'shop' ? SHOP.L : { k: U * .54, top: H * .6, cha: [W * .3, H * .7], cup: [W * .6, H * .7] }; if (S.view === 'shop') { L.cup = L.guest; } chacha(dt, null, t); return camera(dt, t); }
    if (S.view !== 'lab' || !L || !$('cam')) { push = 0; cam = [0, 0]; return flow = null; }
    const held = hand?.t === 'pour' && !hand.dry ? hand.i : null; tm = t; flow = held && lift[held] > .93 && !(hand.pause > t) ? held : null;
    if (flow) { timer += dt; while (timer >= PART_TIME && flow) { timer -= PART_TIME; if (!pourOne(flow) || full()) { hand = null; flow = null; if (full()) say('', '', T`滿了。點杯子，喝喝看。`); drop(); break; } } }
    jars(dt, held); chacha(dt, held, t); camera(dt, t); label();
  }
  function jars(dt, held) { const own = document.querySelectorAll('.jar'), b = cupBox(), rim = [L.cup[0], b.y + b.h * .05 - L.jw * .1];
    own.forEach((el, n) => { const i = el.dataset.x, on = held === i, k = lift[i] = follow(lift[i] || 0, on ? 1 : 0, on ? 9 : 7, dt), J = el.querySelector('.jr'), Q = L.jars[n]; if (!J || !Q) return;
      const p = P[i] ||= { x: Q[0], y: 0, z: 1, s: 0, v: 0, w: W }, o = L.tall ? RACK.o : 0; if (p.w !== W) { p.x = Q[0]; p.w = W; } p.x = follow(p.x, Q[0], 13, dt); p.y = o * (L.rise || 0); p.z = 1 - o * (1 - (L.js || 1)); el.style.transform = `translate(${p.x - Q[0]}px,${p.y}px) scale(${p.z})`; el.style.transformOrigin = '50% 100%'; J.style.visibility = RACK.away(i) ? 'hidden' : '';
      if (RM) p.s = p.v = 0; else for (let r = dt; r > 0; r -= 1 / 120) { const q = Math.min(r, 1 / 120); p.v += (-p.s * 420 - p.v * 17) * q; p.s += p.v * q; } const sit = Math.abs(p.s) < .002 && Math.abs(p.v) < .02;
      const h = L.jw * 1.2, home = [L.jars[n][0], L.jars[n][1] - h / 2], a = -1.95 * smooth((k - .35) / .6), mouth = [Math.sin(a) * L.jw * .33, -Math.cos(a) * L.jw * .33], up = over === i && !hand && !el.disabled ? -8 * L.k * 1.6 : 0;
      const kx = Math.pow(k, 1.7), ky = 1 - (1 - k) ** 2.4, x = (rim[0] - mouth[0] - home[0]) * kx, y = (rim[1] - mouth[1] - home[1]) * ky + up; // 先往上,再往杯口
      if (k < .002 && !up && sit && J.dataset.still) return; J.dataset.still = k < .002 && !up && sit ? 1 : ''; J.style.transform = `translate(${x}px,${y}px) rotate(${a}rad)` + (sit ? '' : ` translateY(${p.s * h * .5}px) scale(${1 + p.s * .8},${1 - p.s})`); el.parentElement.style.zIndex = k > .02 ? 5 : '';
      J.querySelector('.lq')?.setAttribute('transform', `rotate(${-a * 57.2958} 50 74)`); const c = J.querySelector('.cork'); if (c) c.style.opacity = 1 - smooth(k * 6); }); }
  // 罐子落在桌上:自己壓扁一下,旁邊的跟著跳
  function bump(i, v) { if (P[i]) P[i].v += v / 60; }
  function thud(i) { FX.play('clink'); const n = S.bench.indexOf(i); S.bench.forEach((j, m) => bump(j, m === n ? 300 : Math.max(0, 110 - 32 * Math.abs(m - n)))); const r = document.querySelector(`#jar-${i} .jr`)?.getBoundingClientRect(); if (r) FX.spray(7, { x: r.left + r.width / 2, y: r.bottom, w: r.width * .5, c: '#f0cfa0', k: 'drop', a: 3.4, b: 6, v0: 20, v1: 90, g: 160, r0: 1.5, r1: 4, l0: .25, l1: .5 }); }
  function chacha(dt, held, t) { const e = $('cha'); if (!e) return;
    if (!RM) { const legend = S.res && !hush && !S.res.made && S.res.s >= 95; hv += 2600 * dt; hop += hv * dt; if (hop > 0) { hop = 0; if (hv > 200) sv += hv * .008; hv = legend ? -430 : 0; }
      for (let r = dt; r > 0; r -= 1 / 120) { const s = Math.min(r, 1 / 120); sv += (-sq * 260 - sv * 13) * s; sq += sv * s; } }
    lean = follow(lean, hush && S.view === 'lab' ? 1 : held && lift[held] > .5 ? .45 : 0, 6, dt); const s = clamp(sq + (RM ? 0 : .012 * Math.sin(t * 2.1)), -.25, .25);
    e.style.transformOrigin = '50% 100%'; e.style.transform = `translate(${55 * lean * L.k}px,${hop * L.k}px) rotate(${.16 * lean}rad) scale(${1 + s},${1 - s})`; }
  function camera(dt, t) { if (RM) return; push = follow(push, hush && !SHOP.rush ? (W > H ? 1 : .4) : 0, hush ? 3.2 : 4, dt); const z = 1 + .09 * push, f = [(L.cha[0] + L.cup[0]) / 2, L.top - 90 * L.k], to = [-mouse[0] * W * .012 - (f[0] - W / 2) * .35 * push, -mouse[1] * H * .012 - (f[1] - H / 2) * .35 * push];
    cam = cam.map((c, i) => follow(c, to[i], 7, dt)); $('cam').style.transform = `translate(${cam[0]}px,${cam[1]}px) scale(${z})`; for (const w of $('cam').querySelectorAll('.win,.far')) w.style.translate = `${-cam[0] * .5}px ${-cam[1] * .5}px`; }
  function label() { const e = $('pct'); if (!flow) return e.style.opacity = 0; const b = cupBox(); e.style.opacity = 1; e.textContent = pct(S.cup[flow] || 0); e.style.left = L.cup[0] + L.cw * .47 + 'px'; e.style.top = b.base - FX.level * b.tall + 'px'; }

  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mouse = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2]; over = e.target.closest?.('.jar')?.dataset.x || null; });
  return { layout, set L(v) { L = v; }, get L() { return L; }, cupBox, world, grab, steer, drop, bump, thud, tick, get flow() { return flow; }, get part() { return flow ? timer / PART_TIME : 0; }, get lift() { return lift; },
    mouth() { const b = cupBox(); return world(L.cup[0], b.y + b.h * .05 - L.jw * .1); }, kick(v, s) { hv = -v; sv += s; } };
})();
// 罐子:水面用一個可以反轉的群組,傾斜時保持水平
function labJar(id, n, small) { const tag = `<b class="nt ${n ? '' : 'no'}" ${small ? '' : `id="n-${id}"`}>${n}</b>`; const p = pic('jar-' + id), body = 'M16 34q-4 6-4 14v54q0 12 12 12h52q12 0 12-12V48q0-8-4-14z', u = 'j' + ++uid, y = n ? 88 - Math.min(1, n / 12) * 40 : 200; if (p) return `<span class="jr"><img src="${p[0]}" alt="" draggable="false">${tag}</span>`;
  return `<span class="jr"><svg viewBox="0 0 100 120" aria-hidden="true"><clipPath id="${u}"><path d="${body}"/></clipPath><path d="${body}" fill="#f4fbff" fill-opacity=".5"/><g clip-path="url(#${u})"><g class="lq"><path d="M-60 ${y}q14-5 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0V260H-60z" fill="${MATS[id].color}"/><path d="M-60 ${y}q14-5 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/></g></g><path d="${body}" fill="none" ${INK}/><path d="M22 52v38" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/><rect class="cork" x="18" y="10" width="64" height="24" rx="7" fill="#c98a55" ${INK}/><circle cx="50" cy="77" r="21" fill="#fff8ee" fill-opacity=".9"/><g transform="translate(32 59) scale(.6)">${MAT_ART[id] || ''}</g></svg>${tag}</span>`; }
