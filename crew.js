// 今天誰想做什麼(CONTENT 5.7)。茶茶和其他精靈一樣,都從這裡取得。
//   早上每隻各有想做的事,會自己先去做;玩家可以邀請誰顧店、誰同行。沒有效率高低,不理牠們也沒關係。
//   S.crew = { day, want: { 代號: 'shop'|'out'|'lab'|'nest'|'home' }, duty: [顧店的,最多 DUTY_MAX 隻], met: 早上看過了沒 };同行的是 S.with
const CREW = (() => {
  // 個性:寫越多次越常想做
  const LEAN = { chacha: 'lab lab shop out nest', elder: 'nest nest shop out home', star: 'out out home nest shop', roast: 'shop shop out lab', bloom: 'shop shop out home', sprout: 'lab out shop nest home', bobo: 'shop out out nest', berrybo: 'shop shop out home', matchabo: 'home nest shop out' };
  const any = a => a[Math.random() * a.length | 0], name = id => SPIRITS_INFO[id].name;
  const live = () => livingOf(S.cha && S.chaLive !== 0, S.pals).filter(id => LOOKS[id]);
  const at = id => id === 'chacha' ? S.chaAt : S.pals[id].at, put = (id, v) => { if (id === 'chacha') S.chaAt = v; else S.pals[id].at = v; };
  const here = v => { sync(); const l = live().filter(id => at(id) === v), D = S.crew.duty; return v === 'shop' ? [...D.filter(id => l.includes(id)), ...l.filter(id => !D.includes(id))] : l; }; // 店面:顧店的排前面,串門子的有位置才站
  // 新的一天:盡量不要跟昨天想的一樣。兩隻以上時,至少有一隻想顧店、一隻想出門
  function morning() { const ids = live(), old = S.crew?.want || {}, want = {}; for (const id of ids) { const l = LEAN[id].split(' '); want[id] = any(l.filter(w => w !== old[id])) || l[0]; }
    if (ids.length > 1) for (const w of ['shop', 'out']) if (!ids.some(id => want[id] === w)) { const free = ids.filter(id => ids.filter(k => want[k] === want[id]).length > 1 || !/shop|out/.test(want[id])); if (free.length) want[any(free)] = w; }
    S.crew = { day: S.day, want, duty: ids.filter(id => want[id] === 'shop').slice(0, DUTY_MAX), met: 0 }; S.with = ids.find(id => want[id] === 'out') || null; if (S.time) settle(); else ids.forEach(id => put(id, 'home')); }
  function sync() { const ids = live(); if (!S.crew || S.crew.day !== S.day) return morning(); const C = S.crew; C.duty = C.duty.filter(id => ids.includes(id)); if (S.with && !ids.includes(S.with)) S.with = null; for (const id of ids) if (!C.want[id]) C.want[id] = any(LEAN[id].split(' ')); }
  // 各自去做想做的事
  function settle() { const C = S.crew; C.met = 1; for (const id of live()) put(id, C.duty.includes(id) ? 'shop' : S.with === id ? 'home' : /shop|out/.test(C.want[id]) ? any(['home', 'lab', 'nest']) : C.want[id]); }
  // 時間過了一段。顧店的留著,其他的換地方
  function pass() { sync(); if (!S.crew.met && S.time) return settle(); if (!S.time) return; for (const id of live()) if (!S.crew.duty.includes(id) && S.with !== id && Math.random() < .5) put(id, any(['home', 'lab', 'nest'])); }
  function duty(id, on = !S.crew.duty.includes(id)) { sync(); const C = S.crew; C.duty = C.duty.filter(k => k !== id); if (on) { if (S.with === id) S.with = null; C.duty.push(id); while (C.duty.length > DUTY_MAX) put(C.duty.shift(), 'home'); /* 滿了就跟最早來的那隻換手 */ } put(id, on ? 'shop' : 'home'); return on; }
  function out(id, on = S.with !== id) { sync(); if (on) S.crew.duty = S.crew.duty.filter(k => k !== id); S.with = on ? id : null; put(id, 'home'); return on; }
  // 牠今天想做什麼,用一句話說
  const line = id => { sync(); const w = S.crew.want[id], L = SPIRITS_INFO[id].morning?.[w]; return L ? (Array.isArray(L) ? any(L) : L) : w === 'out' ? COMPANION[id].ask : { shop: T`${name(id)}已經站在吧台旁邊了，好像今天想顧店。`, lab: T`${name(id)}一直往研發室那邊看。`, nest: T`${name(id)}還沒完全睡醒。`, home: T`${name(id)}想在甲板上吹風。` }[w]; };
  // 進到一個場景時,在場的其中一隻說話;不在的偶爾會跑過來
  function enter(v) { sync(); if (v !== 'home' && !S.crew.met) settle(); if (!SPOTS.includes(v)) return ''; let ids = here(v), come = null;
    if (!ids.length && v !== 'home' && Math.random() < .5) { const free = live().filter(id => !S.crew.duty.includes(id) && S.with !== id); if (free.length) { come = any(free); put(come, v); if (come === 'chacha') S.come = 1; else LIFE.come(come); ids = [come]; } }
    if (!ids.length) return ''; if (v === 'home' && !S.crew.met) return line(any(ids)); const two = togetherOf(ids, v); if (two.length && Math.random() < .4) return any(two); const id = come || any(ids);
    if (come && Math.random() < .5) { const g = any(['tea', 'berry', 'camellia'].filter(i => S.stock[i] !== undefined)); if (g) { S.stock[g]++; return T`${name(id)}跑了過來，把一份${MATS[g].name}放在你手上，又假裝什麼事都沒有。`; } }
    return chatter(id, v); }
  const chatter = (id, v) => id === 'chacha' ? life(v) : any([...(SPIRITS_INFO[id].day[v] || []), ...(SPIRITS_INFO[id].life || [])]);
  const row = i => [W * (.14 + .24 * i), H * .87, Math.min(118, W * .27)]; // 直式首頁:在船下面的雲上排一列
  return { row, live, at, put, here, sync, morning, settle, pass, duty, out, line, enter, chatter, name, on: id => !!S.crew?.duty.includes(id), LEAN };
})();
