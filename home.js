// 首頁。整張船圖在 WebGL 裡做柔邊位移:船身起伏,天空不動,所以換上任何一張圖都能浮起來。
// 不支援 WebGL 時,畫面退回靜態的圖,開場的線仍然可以玩。
const HOME = (() => {
  // 會隨風動的地方(帆、樹)、接口、垂線的起點。沒列到的風格用預設值
  const SPOT = {
    a: { sway: [[.56, .25, .1], [.2, .46, .05], [.64, .52, .04]], socket: [.375, .5], from: [.665, .75] },
    b: { sway: [[.065, .32, .06], [.48, .37, .045], [.375, .08, .035]], socket: [.265, .46], from: [.525, .61] },
    c: { sway: [[.385, .28, .09], [.48, .56, .04], [.19, .22, .045]], socket: [.262, .49], from: [.5, .72] },
  }, PLAIN = { sway: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], socket: [.36, .5], from: [.55, .8] };
  const spot = () => MINE[S.look + '/ship'] ? PLAIN : SPOT[S.look] || PLAIN;
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D ship,grad,warm,noi;uniform vec2 res,C,rad,par,src;uniform vec4 box;uniform vec3 shp,met;uniform float t,on,near,pad,dpr;uniform vec3 sw[3];
float N(vec2 p){return texture2D(noi,p).r;}
void main(){
 vec2 P=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr,p=(P-box.xy)/box.zw;float asp=box.z/box.w;
 float m=1.-smoothstep(1.,1.7,length((p-C)/rad));
 vec2 Cp=box.xy+C*box.zw,q=P-Cp-shp.xy;float c=cos(shp.z),s=sin(shp.z);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);
 vec2 u=mix(p+par/box.zw,(q+Cp-box.xy)/box.zw,m);
 for(int i=0;i<3;i++){vec2 d=(u-sw[i].xy)*vec2(1.,1./asp);float w=sw[i].z>0.?exp(-dot(d,d)/(sw[i].z*sw[i].z*.6)):0.;u+=w*vec2(sin(t*1.35+u.y*13.+float(i)*2.)*.0042,sin(t*1.9+u.x*17.+float(i))*.003);}
 vec3 im=texture2D(ship,1.-abs(1.-abs(u))).rgb;
 // 圖以外的天空:用圖自己的顏色往外延伸
 float y=p.y;vec3 g0=texture2D(grad,vec2(.5,clamp(y,.03,.97))).rgb;
 vec3 ext=mix(g0,g0*vec3(.42,.42,.66),smoothstep(0.,-1.1,y));ext=mix(ext,ext*vec3(.5,.45,.72),smoothstep(1.05,2.1,y));
 float pw=pad*smoothstep(.8,.95,p.x);
 float tall=step(box.w,res.y-2.),a=mix(1.,smoothstep(0.,.17,y)*smoothstep(1.,.86,y),tall);
 vec3 col=mix(ext,im,a);
 // 遠雲、星星、流星:都在船後面
 vec2 k=vec2(p.x*asp,p.y)+par/box.w*.6;
 float n1=N(k*vec2(.23,.4)+vec2(t*.0042,0.))*.62+N(k*vec2(.61,.9)+vec2(t*.009,.3))*.38;
 float back=smoothstep(.5,.76,n1+(y-.55)*.22+pw*.12)*(1.-m)*smoothstep(-.35,.35,y);
 vec3 cc=mix(texture2D(grad,vec2(.5,.9)).rgb,vec3(1.,.95,.96),.45);
 col=mix(col,cc,back*mix(.62,.34,a));
 float lum=dot(col,vec3(.3,.59,.11)),dark=smoothstep(.62,.3,lum)*(1.-m)*(1.-back);
 vec2 sg=P/26.;vec2 id=floor(sg),f=fract(sg)-.5;float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),h2=fract(h*91.7);
 vec2 o=vec2(h-.5,h2-.5)*.7;float d0=length(f-o),tw=.5+.5*sin(t*(1.+h2*2.6)+h*40.);
 float st=step(.74,h)*(smoothstep(.09,.0,d0)+.35*smoothstep(.3,0.,d0)*step(.95,h))*(.25+.75*tw);
 col+=st*dark*vec3(1.,.95,.82);
 if(met.z>0.){vec2 v=P-met.xy;vec2 dir=normalize(vec2(-1.,.42));float al=dot(v,-dir),pr=length(v+dir*al);col+=smoothstep(1.7,.2,pr)*step(0.,al)*smoothstep(130.,0.,al)*met.z*(1.-m)*vec3(1.,.96,.85);}
 // 窗燈:慢慢呼吸,周圍有光暈
 vec3 wm=texture2D(warm,u).rgb;float br=.5+.5*sin(t*1.15+N(u*2.3)*10.);
 float wp=smoothstep(.72,.95,im.r)*smoothstep(.2,.42,im.r-im.b)*m;
 vec3 lit=col+m*(wm*vec3(1.,.72,.36)*(.1+.24*br)+wp*vec3(.08,.06,.02)*br);
 // 還沒接上線:整艘船是暗的。光從接口往外一盞盞亮起來
 if(on<1.6||near>0.){
  vec2 us=(u-src)*vec2(asp,1.);float R=length(us)+N(u*vec2(2.6,1.4))*.5-.2;
  float L=smoothstep(R,R+.05,on*1.15)*smoothstep(0.,.06,on),edge=smoothstep(.12,0.,abs(R-on*1.15+.03))*step(.01,on)*step(on,1.5);
  float gl=dot(col,vec3(.3,.59,.11));vec3 nt=mix(col,vec3(gl),.45)*vec3(.3,.33,.56);nt-=wp*nt*.55;
  vec3 sky=col*vec3(.5,.5,.72);nt=mix(sky,nt,m*smoothstep(-.16,.02,im.r-im.b)*a);
  nt+=near*exp(-dot(us,us)*26.)*m*im*vec3(1.2,.85,.42);
  float Ls=smoothstep(.1,1.1,on);
  col=mix(mix(sky,lit,Ls),mix(nt,lit,L)+edge*m*im*vec3(.75,.5,.18),m);
 } else col=lit;
 // 前景的雲:蓋過船底下方,走得比較快
 float tb=mix(1.02,.985,tall),n2=N(k*vec2(.34,.3)-vec2(t*.013,.1))*.6+N(k*vec2(.9,.7)-vec2(t*.021,.4))*.4;
 float line=tb-(n2-.5)*.62,fr=smoothstep(line-.06,line+.13,y);
 float n3=N(k*vec2(.55,.6)-vec2(t*.017,.2));vec3 fc=mix(cc*vec3(.74,.7,.9),cc*1.04,smoothstep(.3,.7,n3+(line+.2-y)*.5));
 fc=mix(fc,fc*vec3(.42,.38,.62),smoothstep(1.12,1.75,y));fc*=mix(vec3(.5,.5,.72),vec3(1.),smoothstep(.1,1.1,on));
 col=mix(col,fc,fr*mix(.8,.96,tall));
 gl_FragColor=vec4(col,1.);}`;
  let cv, gl, un = {}, url = '', ok = false, tex = {}, B = null, pt = [0, 0], par = [0, 0], now_ = 0;
  let sink = 1, sinkV = 0, on = 2, near = 0, wake = -1, meteor = null, nextM = 6, pos = { x: 0, y: 0, a: 0 };
  const RATE = matchMedia('(pointer:coarse)').matches ? 1.25 : 1.5;
  function setup() { cv = document.createElement('canvas'); cv.id = 'sky'; gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return; const P = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return gl = null; } gl.attachShader(P, o); }
    gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return gl = null; gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['ship', 'grad', 'warm', 'noi', 'res', 'C', 'rad', 'par', 'src', 'box', 'shp', 'met', 't', 'on', 'near', 'pad', 'dpr', 'sw']) un[n] = gl.getUniformLocation(P, n);
    ['ship', 'grad', 'warm', 'noi'].forEach((n, i) => { tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); const w = n === 'noi' ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(un[n], i); });
    up('noi', noise()); cv.addEventListener('webglcontextlost', () => { gl = null; ok = false; document.body.classList.remove('homeGl'); }); }
  const up = (n, img) => { gl.activeTexture(gl.TEXTURE0 + ['ship', 'grad', 'warm', 'noi'].indexOf(n)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); };
  function noise() { // 接得起來的雲霧雜訊
    const n = 256, d = new ImageData(n, n), v = new Float32Array(n * n); let sum = 0;
    for (const [f, w] of [[4, 1], [8, .55], [16, .3], [32, .16], [64, .07]]) { const g = Float32Array.from({ length: f * f }, Math.random); sum += w; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * f / n, Y = y * f / n, i = X | 0, j = Y | 0; let a = X - i, b = Y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (p, q) => g[(q % f) * f + p % f]; v[y * n + x] += w * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b); } }
    for (let i = 0; i < v.length; i++) { const z = Math.min(1, Math.max(0, (v[i] / sum - .5) * 1.7 + .5)) * 255; d.data.set([z, z, z, 255], i * 4); } return d; }
  function load(u) { url = u; ok = false; const i = new Image(); i.onload = () => { if (u !== url || !gl) return; up('ship', i); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), w = 128, h = 64; c.width = w; c.height = h; x.drawImage(i, 0, 0, w, h); let px = null; try { px = x.getImageData(0, 0, w, h).data; } catch {}
      const g = new ImageData(1, h), G = new ImageData(w, h); if (px) { // 每一列的天空色,以及窗燈的光暈
        const row = []; for (let y = 0; y < h; y++) { const s = [0, 0, 0]; let n = 0; for (let k = 0; k < w; k++) if (k < 4 || k > 82 && k < 100 || y < 4 && k < 82) { n++; for (let q = 0; q < 3; q++) s[q] += px[(y * w + k) * 4 + q]; } row.push(s.map(v => v / n)); }
        for (let y = 0; y < h; y++) { const s = [0, 0, 0]; let n = 0; for (let j = -7; j <= 7; j++) { const r = row[Math.min(h - 1, Math.max(0, y + j))]; n++; for (let q = 0; q < 3; q++) s[q] += r[q]; } g.data.set([...s.map(v => v / n), 255], y * 4); }
        let a = new Float32Array(w * h); for (let k = 0; k < a.length; k++) { const r = px[k * 4] / 255, b = px[k * 4 + 2] / 255; a[k] = Math.max(0, Math.min(1, (r - .72) * 4)) * Math.max(0, Math.min(1, (r - b - .2) * 5)); }
        for (let pass = 0; pass < 2; pass++) for (const step of [1, w]) { const b = new Float32Array(a.length); for (let k = 0; k < a.length; k++) { let s = 0; for (let j = -2; j <= 2; j++) s += a[k + j * step] || 0; b[k] = s / 5; } a = b; } for (let k = 0; k < a.length; k++) { const z = Math.min(255, a[k] * 330); G.data.set([z, z, z, 255], k * 4); } }
      up('grad', g); up('warm', G); ok = true; document.body.classList.add('homeGl'); paint(0); }; i.src = u; }

  // ---- 船的姿勢 ----
  const center = () => { const v = view, c = styleOfLook().shipCenter; return [v.L + c * v.iw, v.T + .52 * v.ih]; };
  const onShip = ([fx, fy]) => { const v = view, [cx, cy] = center(), x = v.L + fx * v.iw - cx, y = v.T + fy * v.ih - cy, c = Math.cos(pos.a), s = Math.sin(pos.a); return [cx + pos.x + c * x - s * y, cy + pos.y + s * x + c * y]; };
  function float_(dt, t) { const k = B[3], still = RM || edit, off = !S.nav;
    sinkV += ((off ? 1 : 0) - sink) * 15 * dt; sinkV *= Math.exp(-2.6 * dt); sink += sinkV * dt; if (still) { sink = off ? 1 : 0; sinkV = 0; }
    const live = still ? 0 : 1 - .55 * Math.max(0, Math.min(1, sink)), drift = matchMedia('(pointer:coarse)').matches || !pt[2] ? [Math.sin(t * .17) * .6, Math.cos(t * .13) * .4] : pt; for (const i of [0, 1]) par[i] += ((still ? 0 : -drift[i]) * [16, 9][i] - par[i]) * (1 - Math.exp(-2.5 * dt));
    pos.y = live * k * (.0135 * Math.sin(t * .85) + .0045 * Math.sin(t * 1.93 + 1)) + sink * k * .03 - par[1] * .35; pos.x = live * k * .006 * Math.sin(t * .52 + .6) - par[0] * .35; pos.a = live * (.0125 * Math.sin(t * .63 + .8) + .004 * Math.sin(t * 1.4)) + sink * .042;
    const [cx, cy] = center(), r = $('ride'); if (r) { r.style.transformOrigin = `${cx}px ${cy}px`; r.style.transform = `translate(${pos.x}px,${pos.y}px) rotate(${pos.a}rad)`; } const star = $('go-star'); if (star && !still) star.style.transform = `translate(${par[0] * .5}px,${Math.sin(t * .7 + 2) * 5 + par[1] * .5}px)`; }
  function paint(dt) { if (!gl || !ok || !cv.isConnected || !W) return; const D = Math.min(RATE, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    const v = view, sp = spot(), sock = sp.socket; if ((nextM -= dt) < 0 && !RM) { nextM = 7 + Math.random() * 9; meteor = { x: W * (.45 + Math.random() * .6), y: Math.random() * Math.max(60, v.T + v.ih * .2), k: 0 }; } let m = [0, 0, 0]; if (meteor) { meteor.k += dt / .9; if (meteor.k > 1) meteor = null; else m = [meteor.x - meteor.k * 330, meteor.y + meteor.k * 139, Math.sin(Math.PI * meteor.k)]; }
    gl.uniform2f(un.res, W, h / D); gl.uniform1f(un.dpr, D); gl.uniform4f(un.box, v.L, v.T, v.iw, v.ih); gl.uniform2f(un.C, styleOfLook().shipCenter, .52); gl.uniform2f(un.rad, .335, .56); gl.uniform2f(un.par, par[0], par[1]); gl.uniform3f(un.shp, pos.x, pos.y, pos.a); gl.uniform2f(un.src, ...sock); gl.uniform3f(un.met, ...m); gl.uniform1f(un.t, RM ? 3 : now_ % 3600); gl.uniform1f(un.on, on); gl.uniform1f(un.near, near); gl.uniform1f(un.pad, sp === PLAIN ? 0 : 1); gl.uniform3fv(un.sw, (RM ? PLAIN : sp).sway.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // ---- 斷掉的線 ----
  const N = 18, cord = document.createElement('canvas'), g = cord.getContext('2d'); cord.id = 'cord'; let R = null, held = null, len = 0, spark = 0, shown = 0, creak = 0;
  const unit = () => Math.min(1.35, Math.max(.85, Math.min(W / 390, H / 720)));
  const anchor = () => { const p = onShip(spot().from); p[0] = Math.min(p[0], W - 62 * unit()); return p; };
  const rest = () => Math.min(Math.max(24, H - 34 * unit() - anchor()[1]), Math.max(70, Math.min(150 * unit(), H - ($('say')?.offsetHeight || 90) - 80 - anchor()[1])));
  function rope(dt, t) { const u = unit(), A = anchor(), Z = onShip(spot().socket), L0 = rest(); if (!R) { len = L0; R = Array.from({ length: N }, (_, i) => ({ x: A[0] + (RM ? 0 : i * 3), y: A[1] + i * L0 / (N - 1), a: A[0] + (RM ? 0 : i * 1.5), b: A[1] + i * L0 / (N - 1) })); }
    const joined = S.nav, E = R[N - 1], d = Math.hypot(E.x - Z[0], E.y - Z[1]); let to = null;
    if (joined) to = Z; else if (held) { const pull = Math.max(0, 1 - d / (120 * u)), m = pull * pull * .8; to = [held[0] + (Z[0] - held[0]) * m, held[1] + (Z[1] - held[1]) * m]; }
    // 往外拉,線會從船上放出來;鬆手就收回去,所以會甩
    const need = to ? Math.hypot(to[0] - A[0], to[1] - A[1]) * 1.05 : 0, goal = to ? Math.max(L0, need) : L0; len += (goal - len) * (1 - Math.exp(-(goal > len ? 9 : 7) * dt));
    const steps = 3, damp = RM && !held ? .5 : .991, h = Math.min(dt, .034) / steps, seg = len / (N - 1);
    for (let s = 0; s < steps; s++) { R.forEach((p, i) => { const vx = (p.x - p.a) * damp, vy = (p.y - p.b) * damp; p.a = p.x; p.b = p.y; const wind = RM ? 0 : (Math.sin(t * 1.3 + i * .22) * 90 + Math.sin(t * 2.7) * 40) * (i / N); p.x += vx + wind * h * h * (i === N - 1 ? 2.2 : 1); p.y += vy + 1500 * h * h; });
      if (to) { const f = 1 - Math.exp(-(joined ? 40 : 15) * h); E.x += (to[0] - E.x) * f; E.y += (to[1] - E.y) * f; E.a = E.x - (E.x - E.a) * .6; E.b = E.y - (E.y - E.b) * .6; }
      for (let k = 0; k < 14; k++) { R[0].x = A[0]; R[0].y = A[1]; for (let i = 1; i < N; i++) { const p = R[i - 1], q = R[i], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, e = (l - seg) / l, wq = i === N - 1 ? (to ? 0 : .22) : .5, wp = i === 1 ? 0 : 1 - wq; p.x += dx * e * wp; p.y += dy * e * wp; q.x -= dx * e * (i === 1 ? 1 : wq); q.y -= dy * e * (i === 1 ? 1 : wq); } } }
    E.x = Math.max(26, Math.min(W - 26, E.x));
    const want = joined ? 0 : Math.max(0, 1 - Math.max(0, d - 12) / (230 * u)); near += ((held ? .12 + want : want * .25) - near) * Math.min(1, dt * 10); if (joined) near = Math.max(0, near - dt);
    if (!joined && held && d < 24 * u) join(); const P = $('plug'), Q = $('socket'); for (const [b, x, y] of [[P, E.x, E.y], [Q, ...Z]]) if (b) { b.parentElement.style.left = x + 'px'; b.parentElement.style.top = y + 'px'; }
    if (!joined && (spark -= dt) < 0) { spark = held ? .05 + .1 * (1 - want) : Math.random() < .3 ? .06 : .5 + Math.random() * .5; const q = R[N - 2], a = Math.atan2(E.y - q.y, E.x - q.x); FX.spray(held ? 2 : 3, { x: E.x + Math.cos(a) * 24 * u, y: E.y + Math.sin(a) * 24 * u, c: Math.random() < .5 ? '#ffe9a0' : '#9fe8ff', k: 'glow', a: a - .9, b: a + .9, v0: 60, v1: 230, g: 420, r0: 2, r1: 6, l0: .2, l1: .55 }); if (held && (creak -= 1) < 0 && want > .35) { creak = 3; FX.play('pop'); } }
    drawCord(u, t, Z, joined); }
  function drawCord(u, t, Z, joined) { const D = Math.min(2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D); if (cord.width !== w || cord.height !== h) { cord.width = w; cord.height = h; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); shown = joined ? Math.max(0, shown - .012) : 1; if (!shown) return; g.globalAlpha = Math.min(1, shown * 1.6); g.lineCap = g.lineJoin = 'round';
    // 接口:黃銅圓座。線頭越近,光圈越亮
    const [zx, zy] = Z, pulse = RM ? .5 : .5 + .5 * Math.sin(t * 4), q = Math.min(1, near); const halo = g.createRadialGradient(zx, zy, 4, zx, zy, (34 + 40 * q) * u); halo.addColorStop(0, `rgba(255,226,150,${.35 + .6 * q})`); halo.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = halo; g.fillRect(zx - 90 * u, zy - 90 * u, 180 * u, 180 * u);
    const disc = (r, c, lw) => { g.beginPath(); g.arc(zx, zy, r * u, 0, 7); g.fillStyle = c; g.fill(); if (lw) { g.strokeStyle = '#4a2a2e'; g.lineWidth = lw * u; g.stroke(); } }; disc(17, '#d9a05e', 3.2); disc(11.5, '#8a5a3a'); disc(9.5, '#3a2030'); g.fillStyle = q > .3 || joined ? '#fff0b8' : '#e6b27a'; for (const x of [-3.6, 3.6]) { g.beginPath(); g.arc(zx + x * u, zy, 2 * u, 0, 7); g.fill(); }
    if (!joined) { g.strokeStyle = `rgba(255,240,190,${(.25 + .6 * q) * (1 - pulse * .6)})`; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(zx, zy, (21 + 12 * pulse) * u, 0, 7); g.stroke(); }
    const line = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw * u; g.beginPath(); g.moveTo(R[0].x, R[0].y); for (let i = 1; i < N - 1; i++) g.quadraticCurveTo(R[i].x, R[i].y, (R[i].x + R[i + 1].x) / 2, (R[i].y + R[i + 1].y) / 2); g.lineTo(R[N - 1].x, R[N - 1].y); g.stroke(); }; line('#3a2030', 9); line(joined ? '#ffe08a' : '#e8697a', 4.8); g.setLineDash([5 * u, 9 * u]); g.lineDashOffset = joined ? t * 160 : 0; line('#fff3cc' + (joined ? '' : '88'), 2); g.setLineDash([]);
    g.fillStyle = '#d9a05e'; g.strokeStyle = '#3a2030'; g.lineWidth = 3 * u; g.beginPath(); g.arc(R[0].x, R[0].y, 6.5 * u, 0, 7); g.fill(); g.stroke();
    const E = R[N - 1], p = R[N - 3]; if (joined) return; const a = held && near > .75 ? Math.atan2(zy - E.y, zx - E.x) : Math.atan2(E.y - p.y, E.x - p.x), gl_ = g.createRadialGradient(E.x, E.y, 6, E.x, E.y, 58 * u); gl_.addColorStop(0, `rgba(255,220,130,${.62 + .25 * pulse})`); gl_.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gl_; g.fillRect(E.x - 60 * u, E.y - 60 * u, 120 * u, 120 * u);
    g.save(); g.translate(E.x, E.y); g.rotate(a); g.scale(u * 1.12, u * 1.12); g.lineWidth = 3.4; g.strokeStyle = '#3a2030'; g.fillStyle = '#ffe6a6'; for (const y of [-6, 6]) { g.beginPath(); g.roundRect(13, y - 2.6, 13, 5.2, 2); g.fill(); g.stroke(); } g.fillStyle = '#e8697a'; g.beginPath(); g.roundRect(-14, -13, 28, 26, 8); g.fill(); g.stroke(); g.fillStyle = '#fff5'; g.beginPath(); g.roundRect(-9, -8.5, 17, 5, 2.5); g.fill(); g.fillStyle = '#a92f4b'; g.beginPath(); g.roundRect(-20, -6.5, 8, 13, 3); g.fill(); g.stroke(); g.restore(); g.globalAlpha = 1; }
  function join() { if (S.nav) return; held = null; hand = null; const [x, y] = onShip(spot().socket); on = RM ? 2 : 0; near = RM ? 0 : 1; wake = 0; shown = 2.4; sinkV = -3.4; FX.play('clink'); FX.burst(x, y, 34); setTimeout(() => FX.play('tier', 4), RM ? 0 : 260); act('nav'); }
  // 燈亮到哪裡,那裡的發光點才出現;最後投出星球
  function appear() { if (RM || wake < 0) return; const Z = onShip(spot().socket); $('world').querySelectorAll('#ride .spot,#ride .doorspot,#ride #cha').forEach((e, i) => e.animate([{ opacity: 0, scale: .2 }, { opacity: 1, scale: 1.25, offset: .7 }, { opacity: 1, scale: 1 }], { delay: 900 + i * 260, duration: 480, fill: 'backwards', easing: 'ease-out' })); const s = $('go-star'); if (!s) return; const [x, y] = FX.mid(s); s.animate([{ opacity: 0, translate: `calc(-50% + ${Z[0] - x}px) ${Z[1] - y}px`, scale: .05 }, { opacity: 1, translate: `calc(-50% + ${(Z[0] - x) * .35}px) ${(Z[1] - y) * .5 - 40}px`, scale: .6, offset: .55 }, { opacity: 1, translate: '-50% 0', scale: 1.15, offset: .85 }, { opacity: 1, translate: '-50% 0', scale: 1 }], { delay: 1750, duration: 900, fill: 'backwards', easing: 'ease-out' }); setTimeout(() => { if (S.view === 'home') { FX.play('coin'); FX.burst(x, y, 24, '#bfe89a'); } }, 2500); }

  // 線會甩,所以按在線頭附近就算抓到
  addEventListener('pointerdown', e => { if (S.view !== 'home' || S.nav || edit || page || held || !R || e.button || e.target.closest?.('header,dialog,#page')) return; const E = R[N - 1]; if (Math.hypot(e.clientX - E.x, e.clientY - E.y) > 78) return; e.preventDefault(); e.stopPropagation(); HOME.grab(e); }, true);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pt = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2, 1]; if (held && e.pointerId === held.id) { held[0] = e.clientX; held[1] = e.clientY; } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!held || e.pointerId !== held.id) return; const far = R && Math.hypot(R[N - 1].x - held.x0, R[N - 1].y - held.y0) > 30; held = null; if (!S.nav) { FX.play('whoosh'); say('', '', far ? T`再近一點。把線頭拉到船上發光的圓座。` : T`按住線頭，拉到船上發光的圓座。`); words(); } });
  addEventListener('click', e => { if (e.detail === 0 && e.target.closest?.('#plug,#socket')) join(); });
  return {
    ride: () => S.nav || edit ? '' : 'asleep',
    grab(e) { held = [e.clientX, e.clientY]; held.id = e.pointerId; held.x0 = e.clientX; held.y0 = e.clientY; hand = { t: 'cord', id: e.pointerId }; FX.play('clink'); },
    mount() { if (gl === undefined) { try { setup(); } catch { gl = null; } gl ??= null; } B = [view.L, view.T, view.iw, view.ih]; if (gl) { $('skybox')?.append(cv); const u = pic('ship')[0]; if (u !== url) load(u); } $('cordbox')?.append(cord); if (!S.nav) { on = 0; wake = -1; if (!held) sink = Math.max(sink, .98); } else if (wake < 0) { on = 2; R = null; g.clearRect(0, 0, W, H); if (sink > .5) { sink = 0; sinkV = 0; } } float_(0, now_); if (!S.nav && !edit) rope(.001, now_); else if (wake === 0) { wake = .001; appear(); } paint(0); },
    tick(dt, t) { if (S.view !== 'home' || !B || !$('ride')) return; if (!RM) now_ = t; float_(dt, now_); if (wake >= 0) { wake += dt; on = RM ? 2 : Math.min(2, wake / 1.35); if (wake > 4) { wake = -1; on = 2; near = 0; R = null; g.clearRect(0, 0, W, H); } } if (!edit && (!S.nav || wake >= 0) && (R || !S.nav)) rope(dt, now_); paint(dt); },
    get gl() { return !!gl && ok; }, get plug() { return R && [R[N - 1].x, R[N - 1].y]; }, get power() { return on; },
  };
})();
