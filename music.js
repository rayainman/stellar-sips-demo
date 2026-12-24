// 背景音樂。旋律與和聲寫在這個檔案裡,聲音全部即時合成,沒有使用任何音檔。
// F 大調、3/4 拍、每分鐘 72 拍。樂段固定,伴奏型、裝飾音、主奏樂器每次循環都不同。
const MUSIC = (() => {
  const BEAT = 60 / 72, BAR = BEAT * 3, MAXV = 26;
  // 和弦配置(MIDI):第一個是低音,其餘是上方音
  const CH = { F: [41, 53, 57, 60, 65], CE: [40, 55, 60, 64, 67], Dm: [38, 53, 57, 62, 65], Dm7: [38, 53, 57, 60, 65], Bb: [46, 53, 58, 62, 65], BbM: [46, 53, 57, 62, 65], FA: [45, 53, 60, 65, 69], Gm7: [43, 53, 58, 62, 65], Cs: [48, 53, 55, 60, 65], C: [48, 55, 60, 64, 67], C7: [48, 52, 58, 60, 67], Am: [45, 52, 57, 60, 64], Am7: [45, 55, 57, 60, 64] };
  // 每小節:和弦,接著是旋律 [第幾拍, 幾拍長, 音]
  const PART = {
    A: [['F', [0, 2, 69], [2, 1, 72]], ['CE', [0, 2, 67], [2, 1, 64]], ['Dm7', [0, 1, 65], [1, 1, 69], [2, 1, 74]], ['BbM', [0, 2, 74], [2, 1, 72]], ['FA', [0, 1, 72], [1, 1, 69], [2, 1, 65]], ['Bb', [0, 2, 70], [2, 1, 74]], ['Gm7', [0, 1, 70], [1, 1, 69], [2, 1, 67]], ['Cs', [0, 3, 67]]],
    A2: [['F', [0, 2, 69], [2, 1, 72]], ['CE', [0, 1, 67], [1, 1, 72], [2, 1, 76]], ['Dm7', [0, 1, 77], [1, 1, 74], [2, 1, 69]], ['BbM', [0, 3, 74]], ['Dm', [0, 1, 69], [1, 1, 74], [2, 1, 77]], ['Gm7', [0, 2, 74], [2, 1, 70]], ['C7', [0, 1, 67], [1, 1, 70], [2, 1, 76]], ['F', [0, 3, 77]]],
    B: [['Dm', [0, 1.5, 77], [1.5, .5, 76], [2, 1, 74]], ['Am', [0, 2, 72], [2, 1, 76]], ['Bb', [0, 1, 74], [1, 1, 72], [2, 1, 70]], ['F', [0, 2, 69], [2, 1, 72]], ['Gm7', [0, 1, 70], [1, 1, 74], [2, 1, 79]], ['FA', [0, 2, 77], [2, 1, 72]], ['Bb', [0, 1.5, 74], [1.5, .5, 77], [2, 1, 74]], ['C', [0, 2, 76], [2, 1, 72]]],
    C: [['BbM', [0, 3, 74]], ['Am7', [0, 2, 72], [2, 1, 79]], ['Gm7', [0, 2, 77], [2, 1, 74]], ['F', [0, 3, 72]], ['Bb', [0, 1, 70], [1, 1, 74], [2, 1, 77]], ['C', [0, 2, 76], [2, 1, 79]], ['Dm', [0, 2, 81], [2, 1, 77]], ['C', [0, 3, 79]]],
  };
  const FORM = ['A', 'A2', 'B', 'A2', 'C', 'B', 'A', 'A2'], PICK = [[0, 2, 3, 4, 3, 2], [0, 3, 2, 4, -1, 3], [0, -1, 2, 3, 4, -1], [0, 2, 4, 3, -1, 2]], SCALE = [0, 2, 4, 5, 7, 9, 11];
  // 每個地方的配器:音樂盒、吉他、電鋼琴、長音
  const MIX = { home: [.85, .6, .25, .5], star: [.45, .95, .2, .6], room: [.3, .6, .85, .25], nest: [.8, .3, .55, .35] }, NAME = ['box', 'pluck', 'ep', 'pad'];
  const sceneOf = v => v === 'home' || v === 'star' || v === 'nest' ? v : 'room', hz = m => 440 * 2 ** ((m - 69) / 12), rnd = seed => { let s = seed * 7919 + 13; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; };

  // 第 n 小節要彈的音:[拍, 長度, 音高, 力度, 樂器]
  function score(n, night) { const lap = Math.floor(n / 64), sec = FORM[Math.floor(n / 8) % 8], i = n % 8, [ch, ...tune] = PART[sec][i], c = CH[ch], r = rnd(n + 1), q = rnd(Math.floor(n / 8) + 101), out = [], pat = PICK[Math.floor(q() * PICK.length)], lead = q() < .5 ? 0 : 1, rest = lap > 0 && sec !== 'C' && q() < .22, swell = [.8, .85, .92, 1, 1, .95, .88, .78][i] * (sec === 'B' ? 1.08 : sec === 'C' ? .82 : 1);
    pat.forEach((k, e) => { if (k < 0 || (e && r() < (night ? .4 : sec === 'C' ? .3 : .08))) return; out.push([e / 2 + r() * .015, k ? 1.6 : 3, c[k], (k ? .5 : .72) * swell * (.9 + r() * .2), 1]); });
    if (!night || i % 2 === 0) c.slice(1, 4).forEach((m, k) => out.push([k * .035, 2.7, m, .4 * swell, 2]));
    if (i % 2 === 0 || ch !== PART[sec][i - 1]?.[0]) c.slice(2, 4).forEach(m => out.push([0, 3.1, m, .5 * swell, 3]));
    if (!rest && !(n < 2)) tune.forEach(([b, d, m], k) => { const v = (.8 + r() * .15) * swell, up = sec === 'C' ? 0 : 12; out.push([b + r() * .02, d + 1, m + up, v, 0]); if (lead) out.push([b, d + .6, m, v * .75, 2]);
      const next = tune[k + 1]; if (!night && lap % 2 === 1 && next && d >= 1 && Math.abs(next[2] - m) > 2 && r() < .35) { const mid = Math.round((m + next[2]) / 2), p = [0, 1, -1].map(o => mid + o).find(x => Math.abs(x - m) > 1 && SCALE.includes((x - 5 + 120) % 12)); if (p) out.push([b + d - .5, .7, p + up, v * .5, 0]); } });
    if (sec === 'C' && i % 2 && !night) out.push([1.5, 1.6, c[3] + 24, .28, 0]);
    return out; }

  // ---- 樂器:先各算幾個音高的短取樣,彈的時候只用一個音源加一個音量 ----
  const ROOT = { box: [72, 84, 96], pluck: [41, 53, 65], ep: [55, 67, 79], pad: [57] };
  function bake(ac, kind, m) { const R = 22050, f = hz(m), len = { box: 2.6, pluck: 2.8, ep: 3, pad: 4 }[kind], n = R * len | 0, b = ac.createBuffer(1, n, R), s = b.getChannelData(0);
    if (kind === 'pluck') { const P = R / f, N = Math.floor(P - .5), a = P - .5 - N, z = new Float32Array(N + 1), r = rnd(m); let lp = 0; for (let i = 0; i <= N; i++) { lp += ((r() * 2 - 1) - lp) * .38; z[i] = lp; } let dc = 0; for (const x of z) dc += x / z.length; for (let i = 0; i < z.length; i++) z[i] -= dc; const k = .001 ** (1 / (f * (m < 50 ? 3.4 : 2.6))), d = new Float32Array(n); for (let i = 0; i < n; i++) { if (i < N) d[i] = z[i]; else { const at = i - N, y0 = d[at], y1 = at ? d[at - 1] : 0, y2 = at > 1 ? d[at - 2] : 0; d[i] = k * .5 * ((1 - a) * y0 + a * y1 + (1 - a) * y1 + a * y2); } s[i] = d[i]; } }
    else { const T = { box: [[1, 1, 2.2], [2.0, .16, 4], [2.76, .2, 7], [5.4, .07, 16]], ep: [[1, 1, 1.5], [2, .22, 2.6], [3, .07, 4.5], [7, .035, 13]], pad: [[.9985, .6, 0], [1.0015, .6, 0], [2, .16, 0], [3, .05, 0]] }[kind]; for (const [h, v, d] of T) { const w = 6.28318 * f * h / R; if (f * h > 9000) continue; for (let i = 0; i < n; i++) s[i] += v * Math.sin(w * i) * (d ? Math.exp(-d * i / R) : 1); } }
    let top = 0; const at = { box: .004, pluck: .002, ep: .008, pad: .7 }[kind] * R, off = (kind === 'pad' ? 1.4 : .25) * R; for (let i = 0; i < n; i++) { s[i] *= Math.min(1, i / at) * Math.min(1, (n - 1 - i) / off); top = Math.max(top, Math.abs(s[i])); } for (let i = 0; i < n; i++) s[i] /= top; return b; }

  // ---- 接線 ----
  function rig(ac, dest) { const G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, tone = ac.createBiquadFilter(), low = ac.createBiquadFilter(), duck = G(1), vol = G(0), send = G(.22), echo = ac.createDelay(1), back = G(.34), damp = ac.createBiquadFilter(); tone.type = damp.type = 'lowpass'; tone.frequency.value = 5200; damp.frequency.value = 1900; low.type = 'highpass'; low.frequency.value = 55; echo.delayTime.value = BEAT * .75;
    const bus = NAME.map(() => G(0)); bus.forEach(b => b.connect(tone)); tone.connect(low); low.connect(duck); low.connect(send); send.connect(echo); echo.connect(damp); damp.connect(back); back.connect(echo); damp.connect(duck); duck.connect(vol); vol.connect(dest);
    return { ac, bus, tone, duck, vol, smp: {}, live: 0, peak: 0 }; }
  const bakeAll = K => { for (const k in ROOT) K.smp[k] = ROOT[k].map(m => [m, bake(K.ac, k, m)]); };
  function dress(K, scene, night, at, tc) { MIX[scene].forEach((v, i) => K.bus[i].gain.setTargetAtTime(v * [.34, .42, .26, .1][i] * (night && !i ? .6 : 1), at, tc)); K.tone.frequency.setTargetAtTime(night ? 2600 : scene === 'room' ? 3800 : 5200, at, tc); K.vol.gain.setTargetAtTime(night ? .3 : .44, at, tc); }
  function bar(K, n, at, scene, night) { for (const [b, d, m, v, i] of score(n, night)) { if (MIX[scene][i] < .05 || K.live >= MAXV) continue; const S_ = K.smp[NAME[i]], [root, buf] = S_.reduce((a, c) => Math.abs(c[0] - m) < Math.abs(a[0] - m) ? c : a), t = at + b * BEAT, len = Math.min(d * BEAT, 3.8), o = K.ac.createBufferSource(), g = K.ac.createGain(); o.buffer = buf; o.playbackRate.value = hz(m) / hz(root); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len * .75); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g); g.connect(K.bus[i]); o.start(t); o.stop(t + len + .02); K.live++; K.peak = Math.max(K.peak, K.live); o.onended = () => { K.live--; o.disconnect(); g.disconnect(); }; } }

  // ---- 播放 ----
  let K, next = 0, n = 0, was = '', low = 1, held = 0, fxQuiet = () => 0, quiet = 0; try { quiet = +localStorage.getItem('drink-music-quiet') || 0; } catch {}
  function start(ac, dest, isQuiet) { if (K) return; fxQuiet = isQuiet || fxQuiet; K = rig(ac, dest); const steps = Object.entries(ROOT).flatMap(([k, a]) => a.map(m => [k, m])); // 分次計算,不卡住第一次點擊
    const go = () => { const s = steps.shift(); if (!s) return setInterval(tick, 150); (K.smp[s[0]] ||= []).push([s[1], bake(ac, ...s)]); setTimeout(go, 20); }; setTimeout(go, 500); }
  function tick() { const ac = K.ac, now = ac.currentTime; if (document.hidden || ac.state !== 'running' || typeof S === 'undefined' || !S) return;
    if (quiet || fxQuiet()) { if (was) { was = ''; next = 0; K.vol.gain.cancelScheduledValues(now); K.vol.gain.setTargetAtTime(0, now, .12); } return; }
    const scene = sceneOf(S.view), night = S.time === 2, key = scene + night; if (key !== was) { dress(K, scene, night, now, was ? 1.1 : 1.6); was = key; }
    const pouring = typeof LAB !== 'undefined' && LAB.flow, busy = pouring || (typeof hush !== 'undefined' && hush); if (busy) held = now + (pouring ? .4 : 2.2); const to = pouring ? .4 : now < held ? .28 : 1; if (to !== low) { low = to; K.duck.gain.setTargetAtTime(to, now, to < 1 ? .15 : .9); }
    if (next < now) next = now + .12; while (next < now + .9) { bar(K, n++, next, scene, night); next += BAR; } }
  function mute() { quiet = quiet ? 0 : 1; try { localStorage.setItem('drink-music-quiet', quiet); } catch {} if (K && K.smp.pad) tick(); }

  // 給檢查用:把某個地方的音樂離線算成波形
  async function render(scene, night, from, bars) { const o = new OfflineAudioContext(1, Math.ceil(44100 * (bars * BAR + 2)), 44100), K2 = rig(o, o.destination); bakeAll(K2); dress(K2, scene, night, 0, .01); for (let i = 0; i < bars; i++) { K2.live = 0; bar(K2, from + i, .05 + i * BAR, scene, night); } return (await o.startRendering()).getChannelData(0); }
  return { start, mute, get quiet() { return quiet; }, score, render, CH, BAR, get stat() { return K && { live: K.live, peak: K.peak, bar: n, scene: was, duck: low }; } };
})();
