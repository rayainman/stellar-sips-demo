// 星球的場景:每顆星球的全景、地點的活動物件、精靈出現的位置,以及滾球相遇。
// 加一顆星球:在 PLANET_ART 加一筆,圖放 art/,圖位代號帶星球名。
const PLANET_ART = {
  tea: { world: 'world', pins: {} },
  milk: { world: 'milk-world', pins: { canyon: [.13, .5], inn: [.42, .24], mill: [.605, .5], ranch: [.86, .52], beach: [.5, .84] } },
};
// 精靈在每個地點站的位置:[寬的幾成, 高的幾成, 身高]。避開植物、旁白與籃子
const STAND = { forest: [.62, .66, 118], meadow: [.64, .72, 150], hill: [.62, .66, 122], lake: [.66, .66, 122], old: [.8, .78, 150], cave: [.7, .76, 150], ranch: [.6, .66, 128], beach: [.62, .66, 122], canyon: [.62, .66, 122], mill: [.74, .84, 150], inn: [.66, .82, 150] };
const NESTS = [['chacha', .1, .66], ['elder', .4, .64], ['star', .83, .65], ['roast', .46, .84], ['bloom', .92, .79], ['sprout', .1, .93]];
const PLANET = (() => {
  const of = id => PLACES.find(p => p.id === id)?.planet || 'tea', now = () => S.planet || 'tea', open = () => S.planets?.length ? S.planets : ['tea'];
  const worldPic = id => pic(PLANET_ART[id || now()].world), pin = (planet, id) => PLANET_ART[planet]?.pins[id], mats = pl => PLACES.filter(p => p.planet === pl && p.mat).map(p => p.mat).concat(pl === 'milk' ? 'fizz' : 'dew');
  const spot = id => { const [x, y, h] = STAND[id] || [.62, .7, 140]; return { x: x * 100 + '%', y: y * H + 'px', h: h * U, fx: x, fy: y }; };
  const cloudImg = (st, c = '') => { const p = pic('milk-cloud'); return p ? `<img class="puff ${c}" src="${p[0]}" alt="" draggable="false" style="${st}">` : ''; };
  // 圖裡的一點 → 畫面上的一點(背景是 cover,四周多 40px)
  const onArt = (p, u, v) => { const s = Math.max((W + 80) / p[1], (H + 80) / p[2]); return [W / 2 + (u - .5) * p[1] * s, H / 2 + (v - .5) * p[2] * s, s]; };
  const drawnBy = id => !MINE[S.look + '/place-' + id];

  // ---- 地點 ----
  const bladeSvg = () => `<svg viewBox="-200 -200 400 400" aria-hidden="true">${[0, 1, 2, 3].map(i => `<g transform="rotate(${i * 90 + 20})"><path d="M0-8L0-186" stroke="#4a2a2e" stroke-width="13" stroke-linecap="round"/><path d="M0-8L0-186" stroke="#c98a55" stroke-width="6" stroke-linecap="round"/><path d="M4-44Q34-58 46-48L40-180Q22-190 4-182z" fill="#fbeed8" stroke="#4a2a2e" stroke-width="5" stroke-linejoin="round"/><path d="M8-70h34M8-98h33M8-126h32M8-154h31M25-54v128" transform="translate(0 0)" stroke="#d9a878" stroke-width="3" fill="none" stroke-dasharray="0"/><path d="M8-60Q30-70 42-62l-2 26" stroke="#fff" stroke-width="0" fill="none"/></g>`).join('')}<circle r="17" fill="#d98a3a" stroke="#4a2a2e" stroke-width="6"/><circle cx="-5" cy="-5" r="5" fill="#ffe0a0"/></svg>`.replaceAll('M25-54v128', 'M25-54v-122');
  let spin = 0, spinV = .35, lastA = null, fizz;
  function back(id) { // 背景與草地之間的東西
    if (of(id) !== 'milk') return groundSvg(id); const p = pic('place-' + id), n = id === 'beach' ? [[.12, .2, .5, 90], [.7, .13, .36, 130]] : id === 'canyon' ? [[.55, .3, .4, 110]] : [[.02, .24, .5, 100], [.62, .2, .42, 140], [.3, .44, .6, 80]];
    let h = '<div class="drift">' + n.map(([x, y, w, t], i) => cloudImg(`left:${x * 100}%;top:${y * 100}%;width:${Math.max(220, w * W)}px;opacity:${id === 'inn' ? .5 : .72};--t:${t}s;animation-delay:-${i * 31}s`)).join('') + '</div>';
    if (id === 'mill' && p && drawnBy(id)) { const [x, y, s] = onArt(p, .5, .325), r = 400 * s * 1.12; h += `<button id="mill" aria-label="${T`老風車：撥一下讓它轉`}" style="width:${r}px;height:${r}px;left:${x - r / 2}px;top:${y - r / 2}px">${bladeSvg()}</button>`; }
    if (id === 'canyon' || id === 'beach') h += `<div class="glint ${id}"></div>`; if (!drawnBy(id)) h += groundSvg(id); return h; }
  const nestSvg = on => `<svg viewBox="0 0 120 70" aria-hidden="true">${on ? '<ellipse cx="60" cy="40" rx="58" ry="30" fill="#ffe28a" opacity=".45"/>' : ''}<path d="M8 38q4 28 52 28t52-28q-10 8-52 8T8 38z" fill="${on ? '#d3a65c' : '#8b7a5c'}" ${INK}/><ellipse cx="60" cy="37" rx="52" ry="13" fill="${on ? '#f6d98c' : '#5a5148'}" ${INK}/><path d="M14 52l-12 6M26 60l-8 10M104 52l13 5M92 60l9 9M44 63l-4 6M74 64l5 6M20 44q40 14 80 0M24 53q36 12 72 0" stroke="${on ? '#8a5f2c' : '#5e5140'}" stroke-width="3.5" stroke-linecap="round" fill="none"/>${on ? '<path d="M60 34c-8-14 0-24 10-26 4 12 0 22-10 26z" fill="#b8d977" stroke="#4a2a2e" stroke-width="3"/>' : ''}</svg>`;
  const known = k => k === 'chacha' ? S.cha : S.pals?.[k]?.joined;
  // 已經認識、回到自己星球生活的精靈。點一下說說話,再點一下邀牠來住
  const folks = id => homesAt(id); let asked = '';
  // 有精靈站著(在等飲料,或回家住的)時,讓出牠身邊與前面的位置
  const busy = (id, [x, y]) => { const who = id === 'ranch' && S.pals?.bobo?.met === 2 && !S.pals.bobo.joined || homesAt(id).length; if (!who) return false; const s = spot(id), r = (s.h * .45 + 34 * U) / Math.min(W, 1060); return Math.abs(x - s.fx) < r && y > s.fy - .05 && y < s.fy + .19; };
  const rolling = id => id === 'ranch' && S.pals?.bobo && S.pals.bobo.met === 1 && !S.pals.bobo.joined;
  function things(id) { let h = ''; const s = spot(id), b = S.pals?.bobo;
    if (id === 'meadow' && S.idx.meadow > 1) h += NESTS.map(([k, x, y]) => `<div class="it nest ${known(k) ? 'warm' : ''}" style="left:${x * 100}%;top:${y * H}px;z-index:${Math.round(y * 10)}" title=""><span style="display:block;width:${(58 + (y - .6) * 130) * U}px">${nestSvg(known(k))}</span></div>`).join('');
    if (id === 'ranch' && !b?.joined) { const peek = !b?.met || b.met === 1; h += `<div class="it hide" style="left:${s.x};top:${s.y};z-index:${peek ? 7 : 12}"><div class="den" style="width:${s.h * 1.5}px;height:${s.h * (peek ? .78 : 1.1)}px"><button id="${b?.met === 2 ? 'pal-bobo' : 'den'}" ${b?.met === 2 ? 'data-a="befriend" data-x="bobo" data-drop="treat"' : ''} ${!b?.met && nextEv(place(id))?.meet && S.seenEv !== id ? 'data-a="look"' : ''} aria-label="${b?.met === 2 ? SPIRITS_INFO.bobo.name : T`雲裡露出一撮奶泡`}" class="${peek ? 'peek' : ''}" style="width:${s.h}px"><span id="${b?.met === 2 ? '' : 'pal-bobo'}">${SPIRIT.html('', s.h, 'bobo')}</span></button>${peek ? cloudImg('', 'front') : ''}</div></div>`; }
    if (rolling(id)) h += `<button id="roll" aria-label="${T`玩具球：滾向那朵雲`}" style="width:${62 * U}px;height:${62 * U}px">${ballSvg}</button>`;
    for (const [i, k] of folks(id).entries()) h += it(`${s.fx * 100 + (i ? (i % 2 ? 16 : -16) : 0)}%`, s.y, hot('pal-' + k, SPIRITS_INFO[k].name, SPIRIT.html('', s.h, k), { a: 'visit', x: k, quiet: 1 }), '', 'z-index:7');
    if (id === 'mill' && S.stock.fizz !== undefined) h += it('60%', H * .67 + 'px', hot('root', T`風車底下`, '', { c: 'spot', drop: 'pour', aria: T`老風車底下的石槽` }));
    return h; }
  const bagOf = id => id === 'mill' && S.stock.fizz !== undefined ? 'pour' : id === 'ranch' && S.pals?.bobo?.met === 2 && !S.pals.bobo.joined ? 'treat' : '';

  // ---- 滾球:你滾過去,牠滾回來,三次 ----
  let ball = null, grab = null; const home = () => [W * .5 - Math.min(W, 1060) * .3, H * .86], goal = () => { const s = spot('ranch'), w = Math.min(W, 1060); return [W / 2 + (s.fx - .5) * w, s.fy * H - s.h * .08]; }, size = y => .55 + .45 * clamp((y / H - .6) / .28, 0, 1.2);
  function put() { const e = $('roll'); if (e && ball) e.style.transform = `translate(${ball.x - 31 * U}px,${ball.y - 58 * U - ball.z}px) rotate(${ball.a}rad) scale(${size(ball.y)})`; }
  function toss(vx, vy) { ball.v = [vx, vy]; ball.st = 'go'; ball.t = 0; FX.play('drop'); if (RM) { ball.st = 'in'; ball.t = 1; } }
  function caught() { ball.st = 'in'; ball.t = 0; const s = goal(); FX.play('puff'); FX.spray(12, { x: s[0], y: s[1] - 30 * U, w: 40, c: '#fff6e2', k: 'glow', a: 3.6, b: 5.8, v0: 40, v1: 150, r0: 8, r1: 20, l0: .4, l1: .9 }); SPIRIT.mood('bobo', 'joy', 1.4); $('den')?.animate([{ transform: 'none' }, { transform: 'translateY(-26%)' }, { transform: 'scale(1.1,.86)' }, { transform: 'none' }], { duration: RM ? 1 : 520, easing: 'ease-out' }); }
  function done() { ball = null; act('befriend', 'bobo'); if (S.pals.bobo.met === 2) { FX.play('tier', 3); const e = $('pal-bobo'); if (e) FX.burst(...FX.mid(e), 30); } else FX.play('chirp'); }
  function rollTick(dt) { const e = $('roll'); if (!e) { ball = null; grab = null; return; } const [hx, hy] = home(), [gx, gy] = goal(); ball ||= { x: hx, y: hy, z: 0, a: 0, v: [0, 0], st: 'rest', t: 0 }; const b = ball; b.t += dt;
    if (b.st === 'rest') { b.x += (hx - b.x) * Math.min(1, dt * 9); b.y += (hy - b.y) * Math.min(1, dt * 9); b.z = RM ? 0 : Math.max(0, Math.sin(b.t * 3) * 7); }
    else if (b.st === 'go') for (let n = 6, dt6 = dt / 6; n-- && b.st === 'go';) { const d = [gx - b.x, gy - b.y], l = Math.hypot(...d) || 1, sp = Math.hypot(...b.v); b.v = b.v.map((v, i) => v + (d[i] / l * sp - v) * Math.min(1, dt6 * 5)); b.v = b.v.map(v => v * Math.exp(-.75 * dt6)); b.x += b.v[0] * dt6; b.y += b.v[1] * dt6; b.a += b.v[0] * dt6 / (31 * U); b.z = Math.abs(Math.sin(b.t * 7)) * 26 * U * Math.exp(-b.t * 2.4); if (l < 46 * U) { b.z = 0; caught(); } else if (sp < 60 || b.x < -60 || b.x > W + 60 || b.y < H * .4) { b.st = 'back'; b.t = 0; b.from = [b.x, b.y]; b.miss = 1; } }
    else if (b.st === 'in') { b.x = gx; b.y = gy + 6; if (b.t > .85) { b.st = 'back'; b.t = 0; b.from = [gx, gy]; b.miss = 0; FX.play('drop'); } }
    else if (b.st === 'back') { const k = Math.min(1, b.t / (RM ? .01 : .95)), q = 1 - (1 - k) ** 2.2, x = b.from[0] + (hx - b.from[0]) * q; b.a += (x - b.x) / (31 * U); b.x = x; b.y = b.from[1] + (hy - b.from[1]) * q; b.z = Math.abs(Math.sin(k * 9)) * 30 * U * (1 - k); if (k === 1) { if (b.miss) { b.st = 'rest'; b.t = 0; } else return done(); } }
    e.style.zIndex = b.st === 'in' ? 6 : 8; e.style.opacity = b.st === 'in' ? 0 : 1; put(); }
  addEventListener('pointerdown', e => { const b = e.target.closest?.('#roll,#mill'); if (!b || grab || e.button) return; e.preventDefault(); if (b.id === 'roll') { if (ball && ball.st !== 'rest') return; grab = { t: 'roll', id: e.pointerId, p: [[e.clientX, e.clientY, performance.now()]] }; if (ball) ball.st = 'hold'; } else { grab = { t: 'mill', id: e.pointerId }; lastA = null; } });
  addEventListener('pointermove', e => { if (grab?.id !== e.pointerId) return; const x = e.clientX, y = e.clientY; if (grab.t === 'roll') { grab.p.push([x, y, performance.now()]); if (grab.p.length > 6) grab.p.shift(); if (ball) { ball.a += (x - ball.x) / (31 * U); ball.x = x; ball.y = clamp(y + 28 * U, H * .6, H * .96); ball.z = 0; } }
    else { const r = $('mill')?.getBoundingClientRect(); if (!r) return; const a = Math.atan2(y - r.top - r.height / 2, x - r.left - r.width / 2); if (lastA !== null) { const d = Math.atan2(Math.sin(a - lastA), Math.cos(a - lastA)); spin += d; spinV = spinV * .7 + clamp(d * 60, -14, 14) * .3; } lastA = a; } });
  const let_ = e => { if (grab?.id !== e.pointerId) return; const g = grab; grab = null; if (g.t === 'mill') { if (lastA === null) spinV += 4; FX.play('whoosh'); return; } if (!ball) return; const n = g.p.at(-1), a = g.p[0], ms = Math.max(16, performance.now() - a[2]), v = [(n[0] - a[0]) / ms * 1000, (n[1] - a[1]) / ms * 1000], sp = Math.hypot(...v), [gx, gy] = goal(), to = [gx - ball.x, gy - ball.y];
    if (e.type === 'pointercancel' || sp < 130 || v[0] * to[0] + v[1] * to[1] < 0) { ball.st = 'rest'; ball.t = 0; if (sp < 130) { say('', '', T`把球往那朵雲滾過去。`); words(); } return; } const k = clamp(sp, 520, 1500) / sp; toss(v[0] * k, v[1] * k); };
  addEventListener('pointerup', let_); addEventListener('pointercancel', let_);
  addEventListener('click', e => { if (e.detail) return; const b = e.target.closest?.('#roll,#mill'); if (b?.id === 'mill') spinV += 4; else if (b && ball?.st === 'rest') { const [gx, gy] = goal(), d = Math.hypot(gx - ball.x, gy - ball.y) || 1; toss((gx - ball.x) / d * 900, (gy - ball.y) / d * 900); } });

  // ---- 首頁:每顆去得了的星球 ----
  function skyballs(x, y) { const L = open(), all = L.map((id, i) => { const p = worldPic(id), first = id === 'tea'; return it(`${x - i * (W < H ? 116 : 10)}px`, `${y + i * (W < H ? -14 : 150)}px`, hot(first ? 'go-star' : 'go-' + id, PLANETS[id].name, '', { a: L.length > 1 ? 'planet' : 'go', x: L.length > 1 ? id : 'star', c: `planet ${id}${S.beenTo?.includes(id) || first ? '' : ' fresh'}`, st: `background-image:url(${p[0]})` })); }); return all.join(''); }
  addEventListener('load', () => { ACT.planet ||= id => { S.planet = id; if (!(S.beenTo ||= ['tea']).includes(id)) { S.beenTo.push(id); log('第一次抵達', id); } ACT.go('star'); };
    ACT.visit ||= i => { const I = SPIRITS_INFO[i]; if (asked === i) { asked = ''; return ACT.invite(i); } asked = i; SPIRIT.mood(i, 'happy', 1.6); say(I.name, pick(I.life), T`再點一下，邀${I.name}來店裡住。`); }; });

  function tick(dt, t) { if (S.view === 'home') { if (!RM) for (const id of open().slice(1)) { const e = $('go-' + id); if (e) e.style.transform = `translate(${Math.cos(t * .5) * 4}px,${Math.sin(t * .8) * 6}px)`; } return; } if (!S.at) { asked = ''; return; } rollTick(dt); if (fizz !== undefined && S.stock.fizz > fizz && S.at === 'mill') { spinV += 16; FX.play('whoosh'); } fizz = S.stock.fizz || 0;
    const m = $('mill'); if (m) { if (grab?.t !== 'mill') { spinV += ((S.stock.fizz !== undefined ? .5 : .12) - spinV) * Math.min(1, dt * .5); if (!RM || Math.abs(spinV) > 1) spin += spinV * dt; } m.firstElementChild.style.transform = `rotate(${spin}rad)`; if (Math.abs(spinV) > 3 && Math.random() < dt * 24) { const r = m.getBoundingClientRect(), a = Math.random() * 6.28; FX.spray(1, { x: r.left + r.width / 2 + Math.cos(a) * r.width * .42, y: r.top + r.height / 2 + Math.sin(a) * r.width * .42, c: '#d9efff', k: 'glow', v0: 10, v1: 60, r0: 3, r1: 9, l0: .5, l1: 1.2 }); } } }
  const evAt = id => id === 'ranch' && nextEv(place(id))?.meet ? [spot(id).x, H * .6] : [id === 'ranch' ? '26%' : '50%', H * .47];
  return { evAt, busy, of, bg: worldPic, planetBg: worldPic, pin, spot, mats, back, things, bagOf, rolling, skyballs, tick, onArt, whirl: v => { spinV += v || 9; }, get spin() { return spinV; } };
})();
const planetBg = id => PLANET.bg(id);
