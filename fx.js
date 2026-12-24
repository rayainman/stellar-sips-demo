// 特效與聲音。拿掉這個檔案的任何一項,遊戲仍然能玩。
// 液體的流動由 Rust 計算(fluid.wasm.js),這裡負責畫。
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const FX = (() => {
  // ---- 聲音:全部用程式合成,沒有音檔 ----
  let ac, out, pourBuf, pourSrc, pourGain, quiet = 0; try { quiet = +localStorage.getItem('drink-quiet') || 0; } catch {}
  function wake() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = quiet ? 0 : .5; out.connect(ac.destination); setTimeout(brew, 60); if (typeof MUSIC !== 'undefined') MUSIC.start(ac, out, () => quiet); }
  function brew() { // 倒水聲:很多小氣泡疊在一起,頭尾接得起來
    const R = 22050, n = R * 2, b = ac.createBuffer(1, n, R), s = b.getChannelData(0); let top = 0;
    for (let k = 0; k < 800; k++) { const o = Math.random() * n | 0, f = 380 + Math.random() * 1100, a = Math.random() ** 2, d = .008 + Math.random() * .027, len = d * 5 * R | 0; for (let i = 0; i < len; i++) { const t = i / R; s[(o + i) % n] += a * Math.exp(-t / d) * Math.sin(6.2832 * f * t * (1 + t * 6)); } }
    for (const x of s) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) s[i] /= top; pourBuf = b; }
  function tone(f, at, len, vol, f2, type = 'sine') { if (!ac || quiet) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
  const bell = (notes, gap, len, vol = .3) => notes.forEach((f, i) => { tone(f, i * gap, len, vol); tone(f * 2.76, i * gap, len * .4, vol * .22); });
  function grit(len, vol, k, k2 = k) { if (!ac || quiet) return; const R = ac.sampleRate, n = R * len | 0, b = ac.createBuffer(1, n, R), s = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += (Math.random() * 2 - 1 - lp) * (k + (k2 - k) * u); s[i] = lp * Math.sin(Math.PI * u ** .6) * vol; } const q = ac.createBufferSource(); q.buffer = b; q.connect(out); q.start(); }
  const SOUND = {
    swirl: p => { tone(260 + 340 * p, 0, .16, .12, 330 + 420 * p); grit(.2, .5, .06, .16); }, puff: () => { grit(.34, 1, .1, .03); tone(190, 0, .2, .2, 90); }, sand: () => grit(.16, .5, .5, .3), crack: n => { grit(.09, 1.1, .8, .3); tone(520 + n * 210, 0, .13, .26, 260 + n * 90, 'triangle'); if (n > 2) bell([1568, 2093, 2637], .05, .6, .14); },
    clink: () => bell([1900], 0, .3, .16), pop: () => tone(420 + Math.random() * 260, 0, .11, .35, 980), chirp: () => { tone(900, 0, .12, .16, 1500); tone(1200, .1, .1, .13, 1750); }, coin: () => bell([988, 1319], .08, .5, .16), drop: () => tone(300, 0, .12, .3, 150, 'triangle'),
    whoosh() { if (!ac || quiet) return; const R = ac.sampleRate, n = R * .8 | 0, b = ac.createBuffer(1, n, R), s = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { const e = Math.sin(Math.PI * i / n) ** 2; lp += (Math.random() * 2 - 1 - lp) * (.015 + .1 * e); s[i] = lp * e; } const q = ac.createBufferSource(); q.buffer = b; q.connect(out); q.start(); },
    tier: t => [() => { tone(330, 0, .45, .3, 160, 'triangle'); tone(311, .22, .7, .3, 120, 'triangle'); }, () => bell([392, 330], .16, .6), () => bell([523, 659, 784], .11, .9), () => bell([523, 659, 784, 1047], .09, 1.1), () => bell([523, 659, 784, 1047, 1319], .08, 1.5), () => bell([523, 659, 784, 1047, 1319, 1568, 2093, 2637], .1, 2.4)][t](),
  };
  function pouring(on, level) { if (!ac || !pourBuf) return; if (on && !pourSrc && !quiet) { pourSrc = ac.createBufferSource(); pourSrc.buffer = pourBuf; pourSrc.loop = true; pourGain = ac.createGain(); pourGain.gain.setValueAtTime(0, ac.currentTime); pourGain.gain.linearRampToValueAtTime(.8, ac.currentTime + .08); pourSrc.connect(pourGain).connect(out); pourSrc.start(); }
    if (pourSrc && on) pourSrc.playbackRate.value = .75 + .2 * level + .9 * level * level; // 杯子越滿,聲音越高
    if (pourSrc && !on) { pourGain.gain.linearRampToValueAtTime(0, ac.currentTime + .1); pourSrc.stop(ac.currentTime + .12); pourSrc = null; } }

  // ---- 杯子:WebGL ----
  const VERT = 'attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;uniform sampler2D dye,wave;uniform float level,glow,T;uniform float px;uniform vec4 lay[4];
const float TOP=.09,BOT=.95;
float ell(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*r.y;}
float hw(float y){return mix(.43,.32,clamp((y-TOP)/(BOT-TOP),0.,1.));}
float cov(float d){return 1.-smoothstep(-px,px,d);}
void main(){
 vec2 p=uv;float cx=p.x-.5,w=hw(p.y),nx=cx/w,bow=.028*sqrt(max(0.,1.-nx*nx)),bottom=BOT-.028;
 float body=cov(abs(cx)-w)*step(TOP,p.y)*cov(p.y-bottom-bow);
 vec4 col=vec4(.93,.96,1.,(.2+.28*pow(abs(nx),6.))*body);
 float iw=w-.022,lx=clamp(cx/iw,-1.,1.),ix=lx*.5+.5,t=TOP+.05,b=BOT-.045,h=b-t,iy=(p.y-t)/h;
 float up=(texture2D(wave,vec2(ix,.5)).r-.502)*.12,ly=b-level*h*.93-up*h,lbow=.028*sqrt(1.-lx*lx),on=smoothstep(0.,.03,level);
 float liquid=on*cov(abs(cx)-iw)*cov(ly-p.y)*cov(p.y-b-lbow+.012);
 vec2 wob=vec2(sin(p.y*31.+T*1.3),cos(p.x*27.+T))*.004;
 vec3 c=texture2D(dye,clamp(vec2(ix,iy)+wob,.01,.99)).rgb;
 float q=clamp((b-p.y)/max(b-ly,.001),0.,1.)+sin(lx*5.+T*.8)*.012;vec3 lc=lay[0].rgb;lc=mix(lc,lay[1].rgb,smoothstep(lay[0].a-.045,lay[0].a+.045,q));lc=mix(lc,lay[2].rgb,smoothstep(lay[1].a-.045,lay[1].a+.045,q));lc=mix(lc,lay[3].rgb,smoothstep(lay[2].a-.045,lay[2].a+.045,q));c=mix(c,lc,.62);
 float ca=pow(.5+.5*sin(lx*9.+sin(p.y*17.+T*.9)*1.6),6.)*.07*smoothstep(b,ly,p.y);
 c=c*(1.08-.3*pow(abs(lx),3.))*mix(1.1,.9,smoothstep(ly,b,p.y))+ca+glow*vec3(1.,.8,.45)*(.2+.07*sin(T*3.+p.y*14.));
 col=mix(col,vec4(c,.96),liquid);
 float ry=.026,iw2=hw(ly)-.022,s=on*cov(ell(p,vec2(.5,ly),vec2(iw2,ry)));
 vec3 sc=mix(texture2D(dye,clamp(vec2(ix,(ly-t)/h+.03),.01,.99)).rgb,lay[3].rgb,.62);
 col=mix(col,vec4(sc*1.1+.12+.12*smoothstep(.75,1.,length((p-vec2(.5,ly))/vec2(iw2,ry))),.97),s);
 float hi=smoothstep(.035,0.,abs(nx+.72))*smoothstep(.14,.22,p.y)*smoothstep(.84,.7,p.y)+.45*smoothstep(.022,0.,abs(nx-.78))*smoothstep(.2,.3,p.y)*smoothstep(.7,.5,p.y);
 col=mix(col,vec4(1.),clamp(hi*.6*body,0.,1.));
 vec4 ink=vec4(.29,.165,.18,1.);float k=.0105;
 float edge=cov(abs(abs(cx)-w)-k)*step(TOP,p.y)*step(p.y,bottom+.004);edge=max(edge,cov(abs(p.y-bottom-bow)-k)*cov(abs(cx)-w));
 col=mix(col,ink,edge);
 float r=ell(p,vec2(.5,TOP),vec2(.45,.038));
 col=mix(col,vec4(1.,.97,.92,.96),cov(abs(r)-.015));col=mix(col,ink,max(cov(abs(r-.017)-.0055),cov(abs(r+.017)-.0045)));
 gl_FragColor=vec4(col.rgb*col.a,col.a);}`;
  let gl, U_ = {}, wasm, cv, level = 0, glow = 0, tDye, tWave;
  try { const bin = Uint8Array.from(atob(FLUID_WASM), c => c.charCodeAt(0)); wasm = new WebAssembly.Instance(new WebAssembly.Module(bin)).exports; } catch { wasm = null; }
  function setup() { cv = document.createElement('canvas'); cv.id = 'glcup'; gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return false; const P = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return false; } gl.attachShader(P, o); }
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return false; gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['dye', 'wave', 'level', 'glow', 'T', 'px', 'lay']) U_[n] = gl.getUniformLocation(P, n);
    const tex = u => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    tDye = tex(0); tWave = tex(1); gl.uniform1i(U_.dye, 0); gl.uniform1i(U_.wave, 1);
    cv.addEventListener('webglcontextlost', () => { gl = null; document.getElementById('world') && draw(); }); return true; }
  if (wasm) try { if (!setup()) gl = null; } catch { gl = null; }
  // 材料由下往上分層(順序和湯匙一樣),交界慢慢過渡;四種都看得出來
  let share = {}, drawn = new Float32Array(16).fill(1); function layers(dt) { const n = totalOf(S.cup) + LAB.part; if (!n) { share = {}; return drawn; } /* 倒掉時還在往下流,顏色留著 */ let y = 0; const out = [], keys = BREW.filter(i => S.cup[i] || share[i] || LAB.flow === i), one = !Object.keys(share).length; for (const i of keys) { const g = ((S.cup[i] || 0) + (LAB.flow === i ? LAB.part : 0)) / n; share[i] = one ? g : (share[i] || 0) + (g - (share[i] || 0)) * (1 - Math.exp(-9 * dt)); if (share[i] < .004 && !g) delete share[i]; }
    const l = BREW.filter(i => share[i] > .004).slice(0, 4), all = l.reduce((s, i) => s + share[i], 0) || 1; for (const i of l) { y += share[i] / all; out.push(...rgb(MATS[i].color), i === l.at(-1) ? 2 : y); } while (out.length && out.length < 16) out.push(...out.slice(-4)); return drawn = new Float32Array(out.length ? out : 16); }
  function paintCup(dt, t) { const pour = LAB.flow, goal = Math.min(1, (totalOf(S.cup) + LAB.part) / PARTS); level += (goal - level) * (1 - Math.exp(-(goal < level ? 7 : 14) * dt)); if (Math.abs(goal - level) < .002) level = goal;
    const legend = S.res && !hush && S.res.s >= 95 && !S.res.made; glow += ((legend ? 1 : 0) - glow) * (1 - Math.exp(-3 * dt));
    const j = pour ? rgb(MATS[pour].color) : [0, 0, 0], m = totalOf(S.cup) ? rgb(blend(S.cup)) : pour ? j : last; last = m; if (!pour && goal - was > .12) wasm.fill(...m); was = goal; wasm.step(dt, level, pour ? .5 + .05 * Math.sin(t * 5) : -1, ...j, ...m);
    const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(w * 470 / 380); if (!w) return; if (cv.width !== w) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); const up = (u, x, W_, H_, p) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W_, H_, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(wasm.memory.buffer, p, W_ * H_ * 4)); };
    up(0, tDye, 64, 80, wasm.dye()); up(1, tWave, 64, 1, wasm.wave()); gl.uniform4fv(U_.lay, layers(dt)); gl.uniform1f(U_.level, level); gl.uniform1f(U_.glow, glow); gl.uniform1f(U_.T, t % 600); gl.uniform1f(U_.px, 1.1 / h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  let last = [1, 1, 1], was = 0;

  // ---- 粒子:2D 畫布,蓋在最上面,不擋手指 ----
  const pc = document.createElement('canvas'), g = pc.getContext('2d'); pc.id = 'fx'; document.body.append(pc); let P = [], dirty = 0; const sprites = {};
  function sprite(c, kind) { const k = c + kind; if (sprites[k]) return sprites[k]; const s = document.createElement('canvas'), x = s.getContext('2d'); s.width = s.height = 64; x.translate(32, 32);
    if (kind === 'glow') { const q = x.createRadialGradient(0, 0, 0, 0, 0, 32); q.addColorStop(0, '#fff'); q.addColorStop(.18, c); q.addColorStop(.45, c + '55'); q.addColorStop(1, c + '00'); x.fillStyle = q; x.fillRect(-32, -32, 64, 64); }
    else if (kind === 'star') { x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 10; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 24, a = i * Math.PI / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); }
    else if (kind === 'heart') { x.fillStyle = c; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-40, -8, -16, -32, 0, -10); x.bezierCurveTo(16, -32, 40, -8, 0, 22); x.fill(); }
    else if (kind === 'ring') { x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.stroke(); x.fillStyle = '#fffc'; x.beginPath(); x.arc(-8, -8, 4, 0, 7); x.fill(); }
    else { x.fillStyle = c; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill(); x.fillStyle = '#fff9'; x.beginPath(); x.arc(-8, -9, 7, 0, 7); x.fill(); }
    return sprites[k] = s; }
  const R = (a, b) => a + Math.random() * (b - a);
  function spray(n, o) { if (RM) return; for (let i = 0; i < n && P.length < 260; i++) { const a = R(o.a ?? 0, o.b ?? 6.283), v = R(o.v0 ?? 0, o.v1 ?? 100); P.push({ s: sprite(o.c, o.k), x: o.x + R(-1, 1) * (o.w || 0), y: o.y + R(-1, 1) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g || 0, d: o.d || 0, r: R(o.r0 ?? 4, o.r1 ?? 10), t: -R(0, o.late || 0), life: R(o.l0 ?? .6, o.l1 ?? 1.2), spin: R(-2, 2), q: Math.random() * 6 }); } }
  const burst = (x, y, n = 12, c = '#ffd98c') => spray(n, { x, y, c, k: 'star', v0: 60, v1: 230, d: 2.4, g: 120, r0: 4, r1: 11, l0: .4, l1: .9 });
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };

  // ---- 每一格 ----
  let then = 0, mote = 0, drip = 0;
  function frame(ms) { requestAnimationFrame(frame); const dt = Math.min(.05, (ms - then) / 1000 || .016), t = ms / 1000; then = ms; if (page) return pouring(0);
    DAY.tick(dt, t); HOME.tick(dt, t); LAB.tick(dt, t); LIFE.tick(dt, t); SPIRIT.tick(dt, t); GARDEN.tick(dt, t); PLANET.tick(dt, t); NEST.tick(dt, t); MAP.tick(dt, t); DOOR.tick(dt, t); if (hand?.g) { hand.vx = (hand.vx || 0) * Math.exp(-7 * dt); hand.av = (hand.av || 0) + ((clamp(hand.vx * .035, -.5, .5) - (hand.a || 0)) * 160 - (hand.av || 0) * 11) * dt; hand.a = (hand.a || 0) + hand.av * dt; hand.g.style.rotate = hand.a + 'rad'; } const lab = S.view === 'lab', pour = lab && LAB.flow; if (lab && gl && cv.isConnected) paintCup(dt, t); else if (!lab) level = totalOf(S.cup) / PARTS;
    pouring(pour, level); const el = lab && $('cup');
    if ((mote -= dt) < 0 && !RM) { mote = .45; spray(1, { x: R(0, W), y: R(H * .25, H * .95), c: S.view === 'home' || S.view === 'star' ? '#fff3c4' : '#ffd9a0', k: 'glow', a: 3.6, b: 5.8, v0: 5, v1: 16, r0: 2, r1: 6, l0: 4, l1: 7 }); }
    if (S.res && !hush && lab && S.res.s >= 95 && !S.res.made && Math.random() < dt * 26) { const [x, , r] = mid(el); spray(1, { x, y: r.bottom - 10, w: r.width * .9, c: '#ffcf70', k: 'glow', a: 4.4, b: 5, v0: 40, v1: 150, g: -30, r0: 3, r1: 10, l0: 1.2, l1: 2.4 }); }
    if (!P.length && !pour) { if (dirty) { g.clearRect(0, 0, pc.width, pc.height); dirty = 0; } return; }
    const D = Math.min(2, devicePixelRatio || 1); if (pc.width !== Math.round(W * D) || pc.height !== Math.round(H * D)) { pc.width = Math.round(W * D); pc.height = Math.round(H * D); } g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); dirty = 1;
    if (pour) stream(el, t, dt);
    P = P.filter(p => { p.t += dt; if (p.t < 0) return true; const k = p.t / p.life; if (k >= 1) return false; p.vy += p.g * dt; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, k * 8) * Math.min(1, (1 - k) * 2.2); const z = p.r * 2; g.drawImage(p.s, p.x - p.r, p.y - p.r, z, z); return true; }); }
  function stream(el, t, dt) { const r = mid(el)[2], [x, y0] = LAB.mouth(), c = MATS[LAB.flow].color, U = r.width / 150, y1 = gl ? r.top + r.height * (.905 - level * .711) : r.bottom - r.height * (.1 + level * .6); if (y1 < y0) return; const n = 14, L = [], Q = []; for (let i = 0; i <= n; i++) { const k = i / n, y = y0 + (y1 - y0) * k, w = (6.4 - 2.6 * Math.sqrt(k) + Math.sin(k * 16 - t * 26) * .5) * U, o = Math.sin(k * 6 - t * 15) * k * U; L.push([x + o - w, y]); Q.unshift([x + o + w, y]); }
    g.globalAlpha = .97; g.fillStyle = c; g.beginPath(); [...L, ...Q].forEach(q => g.lineTo(...q)); g.fill(); g.globalAlpha = .5; g.strokeStyle = '#fff'; g.lineWidth = 1.8 * U; g.beginPath(); L.forEach(q => g.lineTo(q[0] + 2.6 * U, q[1])); g.stroke();
    if ((drip -= dt) < 0) { drip = .03; spray(1, { x, y: y1, w: 8 * U, c, k: 'drop', a: 3.7, b: 5.7, v0: 50 * U, v1: 170 * U, g: 700 * U, r0: 1.6 * U, r1: 4.2 * U, l0: .25, l1: .5 }); if (level > .2 && Math.random() < .5) spray(1, { x, y: r.bottom - 26 * U, w: 34 * U, c: '#ffffff', k: 'ring', a: 4.6, b: 4.8, v0: 40, v1: 110, r0: 1.5 * U, r1: 4 * U, l0: .3, l1: .3 + level * .6 }); } }

  // ---- 時刻 ----
  function reveal(s) { const t = tierOf(s), c = $('cha'), el = $('cup'); SOUND.tier(t); if (el) { const [x, , r] = mid(el); burst(x, r.top + 10, [0, 0, 8, 22, 44, 90][t]); if (t > 1) spray(6, { x, y: r.top, w: 30, c: '#ffffff', k: 'glow', a: 4.5, b: 4.9, v0: 18, v1: 45, r0: 14, r1: 30, l0: 1.4, l1: 2.4, late: .8 }); if (t === 5) spray(60, { x, y: r.top + 20, c: '#fff1b8', k: 'glow', v0: 150, v1: 420, d: 2.2, r0: 4, r1: 12, l0: .8, l1: 1.8 }); }
    if (c) { S.eff = t === 5 || !t ? 'gasp' : t > 2 ? 'joy' : null; c.innerHTML = chaSvg(S.eff, LAB.L.ch); c.style.bottom = behind().slice(7); LAB.kick([0, 0, 260, 340, 400, 440][t], t > 1 ? -5 : 5); }
    if (RM) return; if (!t) $('world').animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 420); if (t === 5) $('world').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
    const n0 = performance.now(), run = n => { const k = Math.min(1, (n - n0) / 550), b = document.querySelector('#pop b'); if (!b || !S.res) return; b.textContent = Math.round(S.res.s * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
  // 跳起來時拉長,落地時壓扁
  function hop(e, h, n = 1) { const s = e?.querySelector('.spr'); if (!s || RM) return; h *= U; s.animate(h ? [{ transform: 'scale(1.1,.86)', offset: 0 }, { transform: `translateY(${-h}px) scale(.95,1.07)`, offset: .4 }, { transform: 'scale(1.12,.86)', offset: .78 }, { transform: 'scale(.98,1.03)', offset: .9 }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'scale(1.1,.88) rotate(-4deg)' }, { transform: 'none' }], { duration: 560, iterations: n, easing: 'ease-in-out' }); }
  // 推進某個發光點,在一片燈光裡換場景
  let busy = 0; const flash = document.createElement('div'); flash.id = 'flash'; document.body.append(flash);
  function enter(e, then_) { if (busy) return; if (RM) return then_(); busy = 1; SOUND.whoosh(); const [x, y] = mid(e), w = $('world'); w.style.transformOrigin = `${x}px ${y}px`; w.classList.add('zoom'); flash.style.pointerEvents = 'auto'; flash.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: 430, fill: 'forwards' });
    w.animate([{ transform: 'none' }, { transform: 'scale(4.2)' }], { duration: 430, easing: 'cubic-bezier(.6,0,.9,.6)' }).onfinish = () => { busy = 0; flash.style.pointerEvents = ''; then_(); arrive(1.16); }; }
  function arrive(z = .92) { if (RM) return; const w = $('world'); w.style.transformOrigin = '50% 45%'; flash.getAnimations().forEach(a => a.cancel()); flash.animate([{ opacity: z > 1 ? 1 : .55 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' }); w.animate([{ transform: `scale(${z > 1 ? z : 1.08})` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true); document.addEventListener('visibilitychange', () => { if (document.hidden) { pouring(0); ac?.suspend(); } else ac?.resume(); });
  addEventListener('load', () => requestAnimationFrame(frame));
  return { get cup() { return gl ? cv : null; }, play: (n, ...a) => { try { SOUND[n](...a); } catch {} }, slosh: p => wasm?.slosh(p), spray, burst, mid, reveal, hop, enter, arrive, get audio() { return ac && !quiet ? { ac, out } : null; }, get quiet() { return quiet; }, mute() { quiet = quiet ? 0 : 1; if (out) out.gain.value = quiet ? 0 : .5; try { localStorage.setItem('drink-quiet', quiet); } catch {} }, get level() { return level; } };
})();
