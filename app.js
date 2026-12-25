// 第五版:整個畫面就是遊戲。規則在 game.js,圖位在 slots.js 與 art/,圖在 art.js。
for (const d of [FLAVORS, MATS, PLANETS, DRINKS, TIERS, MORE, LESS, FAVS, KINDS, SPIRITS_INFO, TOGETHER, PLACES, GUESTS, COMPANION, SHIFT]) localize(d, ['type', 'id']); // 材料的 type 會拿來比較
const $ = id => document.getElementById(id), KEY = 'drink-proto-5', TIMES = [T`白天`, T`傍晚`, T`夜晚`], RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const VIEWS = { home: '', star: T`茶香星球`, lab: T`研發室`, nest: T`大家的窩`, shop: T`店面`, door: T`門` }, HUE = ['#f08aa8', '#c08a55', '#9cc56c', '#6fc3ba'], EFF = ['float', 'strong', 'glow', 'bubble', 'sing'];
const EFFT = [T`甜得腳離開了地面，飄了起來。`, T`濃得葉子都硬了，握著小拳頭四處展示力氣。`, T`香氣從葉尖溢出來，整隻亮亮的。`, T`打了一個嗝，吐出一串泡泡。`, T`瞇起眼睛，唱了一首沒人聽過的歌。`];
const HABIT = [T`最近養成了習慣：睡前要舔一口甜的。`, T`最近學你的樣子，把茶倒來倒去，說這樣比較濃。`, T`最近走到哪都先聞一聞，再決定要不要坐下。`, T`最近喜歡用吸管吹泡泡，吹完會看你有沒有在看。`, T`最近每次開店前，會先唱一小段。`];
const LIKE = [T`喝了一口，表情像踩到水窪，但還是把它喝完了。`, T`點點頭，慢慢喝完。`, T`喝得很快，喝完舔了舔杯緣。`, T`喝了一口就停住，然後把杯子緊緊抱在懷裡，誰也不給。`];
const SPOTS = ['home', 'lab', 'nest', 'shop'];
const pick = a => a[Math.floor(Math.random() * a.length)], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var S; const FLAG = id => S.marks.includes(id) || Object.values(S.pals).some(p => p.marks.includes(id)) || S.open.includes(id);
// 茶茶以外的精靈。met:0 沒見過、1 見過面、2 等你請喝一杯;joined:認識了;live:住在店裡;rolls:相遇進行到第幾步
const newPal = id => ({ met: 0, joined: 0, live: 0, at: 'nest', fav: SPIRITS_INFO[id].favs ? pick(Object.keys(SPIRITS_INFO[id].favs)) : null, know: 0, marks: [], eff: null, rolls: 0 });
const fresh = () => ({ v: 5, look: 'a', spots: {}, view: 'home', at: null, card: { t: T`一間沒有人的飲料店`, m: T`燈滅了，船正在往下沉。`, h: T`抓住發光的線頭，拉到船上接好。` },
  nav: 0, coins: 0, time: 1, day: 1, stock: {}, cut: {}, open: PLACES.filter(p => !p.hidden).map(p => p.id), idx: {}, met: 0, cha: 0, chaAt: 'shop', fav: pick(Object.keys(FAVS)), know: 0, marks: [], recipes: [], cup: {}, res: null, book: [], menu: [], visits: {}, lastG: null, q: null, fixed: 0, taps: 0, made: 0, steps: 0, chats: 0, habit: null, share: [0, 0, 0, 0, 0], best3: 0, eff: null, end: 0, planet: 'tea', planets: ['tea'], pals: Object.fromEntries(Object.keys(SPIRITS_INFO).filter(id => id !== 'chacha').map(id => [id, newPal(id)])), saw: {}, decor: [], owned: [], repairs: [], doors: ['tea'], bench: [], with: null, chaLive: 1, crew: null, trail: {}, tales: [], log: [], start: Date.now(), seen: Date.now() });
const place = id => PLACES.find(p => p.id === id), guest = id => GUESTS.find(g => g.id === id), entry = k => S.book.find(b => b.k === k), ver = b => b.vers[b.use], pct = n => n * 5 + '%';
const recipe = c => idsOf(c).map(i => MATS[i].name + ' ' + pct(c[i])).join('、'), log = (k, x = '') => S.log.push([Date.now(), k, x]), tierName = s => TIERS[tierOf(s)][1], best = b => Math.max(...b.log.map(l => l.s));
const say = (t, m, h = '') => S.card = { t, m, h }, gain = (id, n) => S.stock[id] = (S.stock[id] || 0) + n, kindsMax = () => S.fixed ? 3 : 2, full = () => totalOf(S.cup) === PARTS;
const grown = p => { const m = MATS[p.mat]; return Math.min(m.cap, S.cut[p.id] ? Math.floor((Date.now() - S.cut[p.id]) / 1000 / m.rate) : m.cap); };
const evCtx = () => ({ cha: S.cha, met: S.met, pals: S.pals, seed: S.stock.seed, with: S.with, live: CREW.live() }), nextEv = p => nextOf(p, S.idx[p.id], evCtx())?.e;
// 每隻的經歷,外觀會慢慢跟著變(TRAILS)
const trace = (id, from) => { if (id) { const p = (S.trail ||= {})[id] ||= {}; p[from] = (p[from] || 0) + 1; } };
// 這個地方有誰:peeks 是見過但還不熟的,homes 是認識、現在住在這裡的
const peeksAt = id => Object.keys(S.pals).filter(i => SPIRITS_INFO[i].at === id && S.pals[i].met && !S.pals[i].joined), homesAt = id => Object.keys(S.pals).filter(i => SPIRITS_INFO[i].at === id && S.pals[i].joined && !S.pals[i].live);
const meetHint = i => { const m = SPIRITS_INFO[i].meet; return S.pals[i].met === 2 ? m.ask : m.hint; };
function befriended(i, t) { const n = SPIRITS_INFO[i].name; Object.assign(S.pals[i], { joined: 1, met: 3, know: 1, at: 'home', eff: 'joy' }); const live = inviteIn(S.cha && S.chaLive !== 0, S.pals, i); if (live) S.pals = live; log('認識精靈', i); say(n, t, live ? T`${n}住進了移動飲料店。` : T`店裡住滿了。${n}先回家，等你去玩。`); }
// 樹根洞穴走完,或有常客來過三次,就得到第二顆星球的星圖。回傳要接在提示後面的話
function chart() { if (S.planets.includes('milk') || !((S.idx.cave || 0) >= place('cave').ev.length || Object.values(S.visits).some(n => n > 2))) return ''; S.planets.push('milk'); log('得到星圖', 'milk'); return T`導航儀多了一張星圖，遠方亮起一顆奶油色的星球。`; }
const spins = b => b.cups > 0 && ver(b).c.milk && ver(b).s >= 85;

// ---- 茶茶自己過日子 ----
function life(v) {
  const L = [...SPIRITS_INFO.chacha.day[v]];
  if (S.time === 2 && v === 'nest') L.push(T`茶茶縮在坐墊旁打瞌睡，葉子一開一合。`);
  if (S.marks.includes('bell')) L.push(T`叮鈴。茶茶搖了搖鈴鐺，確認它還在。`);
  if (S.marks.includes('fly')) L.push(T`茶茶在教小螢火蟲認你的招牌。`);
  if (S.visits.shadow > 2 && v === 'shop') L.push(T`茶茶看著那張舊照片，看了很久。`);
  if (S.habit !== null) L.push(T`茶茶` + HABIT[S.habit]);
  return pick(L);
}
function company(v) { LIFE.go(v); S.steps++; const m = CREW.enter(v); if (m) S.card.m += (S.card.m ? '<br>' : '') + m; }
function pass() { CREW.here('lab').forEach(i => trace(i, 'lab')); S.time = (S.time + 1) % 3; if (!S.time) S.day++; CREW.pass(); }

// ---- 動作 ----
const treats = b => b.cups > 0 && ver(b).c.tea && ver(b).s >= 30, offers = b => b.cups > 0 && ver(b).s >= 85;
const ACT = {
  go(v) { NEST.leave(); hush = 0; clearTimeout(sip); S.eff = null; S.at = null; S.view = v; clearTimeout(still); if (v === 'door') DOOR.enter(); if (S.res?.made) S.res = null;
    if (v === 'shop' && S.q) return S.q.g ? guestCard() : SHOP.rush ? 0 : close();
    const h = v === 'lab' ? (Object.keys(S.stock).some(i => BREW.includes(i)) ? S.log.some(l => l[1] === '試作') ? '' : T`按住罐子，把材料倒進杯子。倒滿之後，點杯子喝喝看。` : T`罐子都是空的。先去星球上採一點材料。`) : v === 'shop' ? (!S.book.some(b => b.vers.length) ? T`還沒有做好的飲料。到研發室把滿滿的一杯放上托盤。` : !S.menu.length ? T`把飲料拖到吧台上，就是今天的菜單。` : S.log.some(l => l[1] === '開店') ? '' : T`把牌子翻過來，就開門了。`) : v === 'star' ? (S.log.some(l => l[1] === '探索') ? '' : T`左右拖動看看四周，點發光的地方走過去。`) : v === 'nest' && !S.cha ? T`有一張很小的坐墊，還是溫的。這裡以前住過誰？` : '';
    say('', '', v === 'door' ? '' : v === 'home' && DOOR.wants() ? T`門上有個空的掛鉤在搖。把帶回來的材料掛上去。` : h); company(v); },
  nav() { S.nav = 1; say(T`導航儀亮了`, T`燈一盞盞亮起來，船又浮了起來。遠方有一顆綠色的星球。`, T`點那顆星球，出發。`); log('修好導航'); },
  place(id) { const p = place(id); S.view = 'star'; S.at = id; S.seenEv = null; S.eff = null; S.shy = 0; if (id === 'lake' || id === 'mill') trace(S.with, id); log('探索', p.name); BOOK.went(S.with, id); const dew = S.stock.dew !== undefined;
    const near = !(id === 'meadow' && !S.cha) && peeksAt(id)[0], host = homesAt(id)[0], spun = id === 'mill' && S.stock.fizz !== undefined;
    say('', near ? T`${SPIRITS_INFO[near].name}還在這裡。` : spun ? T`風車慢慢停下來，像是口渴了。` : host && Math.random() < .6 ? T`${SPIRITS_INFO[host].name}跑過來找你。` + pick(SPIRITS_INFO[host].life) : id === 'inn' && S.keep ? T`門還是沒有鎖。地板比上次乾淨，有人來掃過。` : id === 'meadow' && S.met && !S.cha ? T`小精靈還在。看到你，牠從草叢探出半顆頭。` : id === 'old' && dew ? T`「渴。」古樹說。也可能只是風。` : id === 'cave' && !nextEv(p) ? T`洞頂的露珠已經空了，它不會自己長回來。` : S.with ? pick(SPIRITS_INFO[S.with].day.star) : p.planet === 'milk' ? T`空氣裡有一點點甜。` : T`風很舒服。`,
      near ? meetHint(near) : spun ? T`請它喝一杯超級好喝、有雲朵奶的飲料，它會轉起來。` : id === 'meadow' && S.met === 1 ? T`別動，安靜等牠過來。` : id === 'meadow' && S.met === 2 && !S.cha ? shy() : id === 'old' && dew ? T`把超級好喝的飲料倒在樹根上，古樹會回送露珠。` : id === 'cave' && !nextEv(p) ? T`去問問古樹吧。` : p.mat && (S.stock[p.mat] === undefined || !S.log.some(l => l[1] === '採集' && l[2] === p.name)) ? HOW[p.mat] : ''); wait(); },
  look() { const p = place(S.at), N = nextOf(p, S.idx[p.id], evCtx()), e = N?.e; if (!e) return; const { t: story, who } = eventText(e, evCtx()); (S.saw ||= {})[p.id + p.ev.indexOf(e)] = [S.with || '', who || '']; if (typeof e.meet === 'string') { const i = e.meet; S.idx[p.id] = N.next; S.pals[i].met = SPIRITS_INFO[i].meet.how === 'drink' ? 2 : 1; S.seenEv = p.id; log('看見精靈', i); say('', story.replace('{w}', S.with ? CREW.name(S.with) : ''), meetHint(i)); return wait(); } if (e.meet) { S.met = 1; log('看見小精靈'); say('', e.t, T`別動，安靜等牠過來。`); return wait(); }
    let h = ''; S.idx[p.id] = N.next; if (e.open && !S.open.includes(e.open)) { S.open.push(e.open); h += T`發現新地點：${place(e.open).name}。`; } if (e.mark) (who === 'chacha' ? S.marks : S.pals[who].marks).push(e.mark); if (e.keep) S.keep = 1; if (e.recipe && !S.recipes.includes(e.recipe)) { S.recipes.push(e.recipe); h += T`圖鑑多了一則配方線索。`; } if (e.seed) { if (!S.stock.seed) GARDEN.found.push('seed'); S.stock.seed = 1; h += T`得到古老茶種。`; } if (e.dew) { if (S.stock.dew === undefined) GARDEN.found.push('dew'); gain('dew', e.dew); h += T`得到古樹露珠 ${e.dew} 份。`; } if (e.fizz) { if (S.stock.fizz === undefined) GARDEN.found.push('fizz'); gain('fizz', e.fizz); h += T`得到流星氣泡 ${e.fizz} 份。`; } h += chart();
    S.seenEv = p.id; say('', story, h); log('事件', p.name); },
  // 和見過的精靈熟起來。每碰一次走一步,方式看牠的個性;安靜等的那種,時間到就好
  befriend(i) { const P_ = S.pals[i], I = SPIRITS_INFO[i], m = I?.meet; if (!P_ || P_.joined || !P_.met || S.at !== I.at) return; if (P_.met === 2) return say('', '', m.ask);
    if (m.how === 'still') { wait(); return say('', T`牠往旁邊縮了一點。`, m.hint); }
    if (m.how === 'bring') { const c = Object.entries(m.need); if (c.some(([k, n]) => (S.stock[k] || 0) < n)) return say('', m.wait, m.hint); c.forEach(([k, n]) => S.stock[k] -= n); return befriended(i, m.done); }
    const t = m.steps[Math.min(P_.rolls++, m.n - 1)]; if (P_.rolls < m.n) return say('', t, m.hint); if (m.drink) { P_.met = 2; return say('', t, m.ask); } befriended(i, t); },
  // 邀請來店裡住,或送牠回家
  invite(i) { if (i === 'chacha') { if (S.chaLive) return; if (CREW.live().length >= LIVE_MAX) return say('', T`${CREW.name(i)}看看店裡，已經擠滿了。`, T`店裡最多住 ${LIVE_MAX} 隻，先送一隻回家看看吧。`); S.chaLive = 1; S.chaAt = 'nest'; log('邀請精靈', i); return say('', T`${CREW.name(i)}收好了行李。行李只有一個杯子。`, T`${CREW.name(i)}住進了移動飲料店。`); }
    const p = inviteIn(S.cha && S.chaLive !== 0, S.pals, i), n = SPIRITS_INFO[i].name; if (!p) return say('', T`${n}看看店裡，已經擠滿了。`, T`店裡最多住 ${LIVE_MAX} 隻，先送一隻回家看看吧。`); S.pals = p; S.pals[i].at = 'nest'; say('', T`${n}收好了行李。行李只有一個杯子。`, T`${n}住進了移動飲料店。`); log('邀請精靈', i); },
  sendHome(i) { if (i === 'chacha') { S.chaLive = 0; S.chaAt = 'away'; CREW.sync(); log('送精靈回家', i); return say('', T`你陪${CREW.name(i)}走回家。牠站在門口跟你揮手，揮了很久。`, T`想牠的時候，去${place('meadow').name}就找得到。`); }
    const p = sendBack(S.pals, i), n = SPIRITS_INFO[i].name; if (!p) return; S.pals = p; say('', T`你陪${n}走回家。牠站在門口跟你揮手，揮了很久。`, T`想牠的時候，去${place(SPIRITS_INFO[i].at).name}就找得到。`); log('送精靈回家', i); },
  scoop(id) { FX.play('pop'); S.cup[id]--; if (!S.cup[id]) delete S.cup[id]; S.res = null; },
  sink() { FX.play('whoosh'); S.cup = {}; S.res = null; say('', '', T`倒掉了，重新來過。`); },
  cup() { if (S.res && !S.res.made) return say(...S.res.say); if (!full()) return say('', '', idsOf(S.cup).length ? T`還沒倒滿。` : T`按住罐子，把材料倒進杯子。`); const no = idsOf(S.cup).find(i => S.stock[i] < 1); if (no) return say('', '', T`${MATS[no].name}用完了。`);
    idsOf(S.cup).forEach(i => { if (MATS[i].type !== '特殊') S.stock[i]--; }); taste('試作'); },
  make() { if (!full()) return say('', '', T`倒滿的一杯，才能放上托盤。`); const c = costOf(S.cup), no = Object.keys(c).filter(i => S.stock[i] < c[i]); if (no.length) return say('', T`做兩杯要${Object.entries(c).map(([i, n]) => T`${MATS[i].name} ${n} 份`).join('、')}。`, no.map(i => MATS[i].name).join('、') + T`不夠，再去採一點。`);
    for (const i in c) S.stock[i] -= c[i]; const b = taste('正式製作'), s = S.res.s; let i = b.vers.findIndex(x => recipe(x.c) === recipe(S.cup)); if (i < 0) i = b.vers.push({ c: { ...S.cup }, s, n: S.res.way }) - 1; b.use = i; b.cups += 2; S.made++; S.res.made = 1; S.cup = {}; { const e = $('tray'); if (e) { const [x, y] = FX.mid(e); FX.burst(x, y, 24); FX.play('coin'); } } S.card.h = T`做好 2 杯，手邊有 ${b.cups} 杯。`;
    const w = S.made % 4 === 0 && pick(CREW.here('lab')); if (w) { b.cups--; const y = styleOf(S.res.v); if (w === 'chacha') S.eff = EFF[y]; else S.pals[w].eff = EFF[y]; S.card.m += '<br>' + T`你一轉身，少了一杯。${CREW.name(w)}${effectLine(w, FLAVOR_EFFECT[y])}`; } },
  cha() { if (S.view === 'nest') return ACT.chat(); if (S.view === 'lab' && S.res && !S.res.made) return ACT.sniff(); if (S.view === 'star' && !S.cha) return; S.eff = null; say('', S.view === 'home' && !S.crew?.met ? CREW.line('chacha') : S.at ? pick([T`茶茶拉拉你的袖子，指著前面。`, T`茶茶把一片葉子放在你頭上。`]) : life(S.view)); },
  duty(i) { CREW.duty(i, true); const L = SPIRITS_INFO[i].help; say(CREW.name(i), Array.isArray(L) ? pick(L) : L || T`${CREW.name(i)}點點頭，自己走進店裡了。`); log('請精靈顧店', i); },
  out(i) { CREW.out(i, true); say(CREW.name(i), COMPANION[i].ask); log('請精靈同行', i); },
  sniff(who = 'chacha') { const r = S.res; if (!r || r.made) return say('', T`${CREW.name(who)}把鼻子湊過來，又縮回去。`, T`先喝一口，再請牠聞。`); const id = r.off?.[0], knows = likesOf(who, r.cup, r.s, who === 'chacha' ? S.fav : S.pals[who].fav) > 0; CREW.put(who, 'lab');
    S.nudge = knows && id ? [id, r.off[1] > 0 ? 1 : -1] : null;
    say('', !knows ? T`牠聞了聞，歪著頭看你。這種味道，牠也不熟。` : r.solo ? T`牠聞了聞，然後在罐子前面走來走去，好像想找另一種來配。` : !r.off ? T`牠聞了聞，把整杯抱走了。` : r.off[1] > 0 ? T`牠聞了聞，把裝${MATS[id].name}的罐子推遠了一點。` : T`牠聞了聞，把裝${MATS[id].name}的罐子往你這邊推了一點。`); log('請茶茶聞', who); },
  fix() { if (S.fixed) return say('', T`機器穩穩地轉著，冒出帶茶香的蒸氣。`); if (S.coins < REPAIR_COST) return say('', T`機器咳了兩聲，沒有動。一杯只能放兩種材料。`, T`修理要 ${REPAIR_COST} 星幣。`); if (++S.taps < 3) return say('', ['', T`敲一下。它抖了抖。`, T`再敲一下。燈閃了一下！`][S.taps], T`再敲。`);
    S.coins -= REPAIR_COST; S.fixed = 1; say(T`設備修好了`, T`機器冒出一團帶茶香的蒸氣，然後穩穩轉了起來。`, T`現在一杯可以放三種材料。`); log('修好研發設備'); },
  menu(k) { const i = S.menu.indexOf(k), b = entry(k); if (S.q) return; if (i >= 0) S.menu.splice(i, 1); else if (S.menu.length >= menuMax()) return say('', '', T`吧台放滿了，先拿下一杯。`); else if (MENU.of(b).s < 30) return say('', CREW.here('shop').length ? T`${CREW.name(CREW.here('shop')[0])}擋在吧台前面，用力搖頭。` : T`這杯還是別端出去比較好。`); else S.menu.push(k); say('', i < 0 && MENU.lured() ? T`香氣飄出去，窗外有個影子停了下來。` : '', S.menu.length && !S.log.some(l => l[1] === '開店') ? T`把牌子翻過來，就開門了。` : ''); log('換菜單', S.menu.map(x => entry(x).name).join('、') || T`清空`); },
  sign() { if (SHOP.rush) return SHOP.hurry(); if (S.q) return !S.q.g ? close() : S.q.done ? ACT.next() : guestCard(); if (!S.menu.length) return say('', T`吧台上還沒有飲料。`, S.book.some(b => b.vers.length) ? T`先拖幾杯上來。` : T`到研發室把滿滿的一杯放上托盤。`);
    const orders = [], g = whoComes(MENU.offer(), S.visits, S.lastG, S.planets), n = 5 + S.menu.length + Math.floor(Math.random() * 3); let sum = 0;
    for (let i = 0; i < n; i++) { const b = entry(pick(S.menu)); orders.push(b.k); b.sold++; sum += PRICE[tierOf(MENU.of(b).s)]; } S.q = { g: g?.id, n, sum, orders }; say('', '', S.log.filter(l => l[1] === '開店').length < 2 ? T`有人在等的時候，可以自己端過去，也可以放著。` : ''); setTimeout(() => { if (SHOP.rush) { hush = 0; words(); } }, 1500); hushT = T`開門了。`; hush = RM ? 0 : 1; FX.play('clink'); S.eff = null; BOOK.kept(S.crew?.duty || []); log('開店', T`${n} 杯 ${sum} 星幣${g ? '，' + g.name : ''}`); SHOP.open(orders, () => { hush = 0; if (g) { guestCard(); if (S.view === 'shop') { draw(); SHOP.arrive(); } } else { close(); draw(); } }); flipped = 1; },
  give(k) { if (SHOP.rush) return SHOP.hand(k); if (!S.q?.g || S.q.done) return; const id = S.q.g, g = guest(id), b = entry(k), x = MENU.of(b), n = S.visits[id] || 0, hit = matches(g, mix(x.c)), ok = hit && x.s >= 70, c = PRICE[tierOf(x.s)] * 2; S.lastG = id; b.sold++; S.coins += c; const h = [T`收入 ${c} 星幣。`]; S.q.done = 1; S.q.ok = ok; S.q.k = k; S.q.tip = c; setTimeout(() => SHOP.drink(ok), 0);
    if (!ok) { S.visits[id] ??= 0; say(g.name, hit ? T`喝完「${MENU.nm(b)}」，想了一下。「是我喜歡的味道。如果再好喝一點，我會為它多繞一段路。」` : T`慢慢喝完了「${MENU.nm(b)}」，禮貌地點點頭。`, phrases(...h, hit ? T`調到「非常好喝」，也許會聽到更多故事。` : T`好像更想喝${g.like}。`)); }
    else { S.visits[id] = n + 1; if (!b.fans.includes(id)) b.fans.push(id); if (g.open?.[n] && !S.open.includes(g.open[n])) { S.open.push(g.open[n]); h.push(T`發現新地點：${place(g.open[n]).name}。`); } if (n === 2) h.push(T`店裡多了${g.gift}。`); if (n === 2 && g.end) S.end = 1; h.push(chart());
      say(g.name, T`喝下「${MENU.nm(b)}」，眼睛亮了起來。` + '<br>' + g.say[n].replace('{d}', MENU.nm(b)), phrases(...h)); } log('接待', T`${g.name} 喝 ${b.name}（${x.s} 分${ok ? T`，喜歡` : ''}）`); },
  next() { if (S.view === 'shop' && S.q?.done && !hush) close(); },
  // 窩裡的互動:對象是玩家碰的那一隻,都在 nest.js
  pet() { NEST.petted(); }, ball() { NEST.played(); }, chat(w = 'chacha') { NEST.talk(w); }, share(k) { NEST.share(k); },
  basket() { NEST.basket(); }, feed(i) { NEST.feed(i); },
  lamp() { NEST.sleep(); },
  treat(k) { const b = entry(k), who = peeksAt(S.at).find(i => S.pals[i].met === 2); if (who) { const m = SPIRITS_INFO[who].meet, c = ver(b).c; if (b.cups < 1 || !c[m.drink] || (m.also && !c[m.also]) || ver(b).s < 30) return say('', m.no, m.ask); b.cups--; return befriended(who, m.done.replace('{d}', esc(b.name)) + (who === 'bobo' && S.with === 'chacha' ? T`茶茶躲在你背後，看了牠很久。` : '')); }
    if (S.met !== 2 || S.cha) return; if (!treats(b)) return say('', T`牠聞了聞，退了半步。`, T`牠喜歡茶香。`); b.cups--; S.chaLive = CREW.live().length < LIVE_MAX ? 1 : 0; S.cha = 1; S.chaAt = 'home'; S.know = 1; S.idx.meadow = 1; S.eff = 'sing'; say(T`茶茶`, T`牠小心地喝了一口「${esc(b.name)}」，然後一口氣喝完，把空杯子抱在懷裡。你往回走，牠就跟在後面。`, T`茶茶加入了移動飲料店。`); log('遇見茶茶'); },
  pour(k) { const b = entry(k); if (S.at === 'mill') { if (!spins(b)) return say('', T`葉片晃了一下，又停住了。`, ver(b).c.milk ? T`老風車只喝超級好喝的飲料。` : T`老風車想喝有雲朵奶的飲料。`); const n = ver(b).s >= 95 ? 6 : 4; b.cups--; gain('fizz', n); say('', T`「${esc(b.name)}」順著齒輪流進去。風車咕嚕一聲，越轉越快，流星一顆一顆被甩下來。`, T`得到流星氣泡 ${n} 份。`); return log('請老風車喝', b.k); }
    if (!offers(b)) return say('', T`樹根動了一下，又靜了下來。`, T`古樹只喝超級好喝的飲料。`); const n = ver(b).s >= 95 ? 6 : 4; b.cups--; gain('dew', n); say('', T`「${esc(b.name)}」慢慢滲進土裡。過了一會兒，最低的那根樹枝垂到你面前，葉尖掛著露珠。`, T`得到古樹露珠 ${n} 份。`); log('請古樹喝', b.name); },
};
const shy = () => S.book.some(treats) ? T`把有茶香的飲料拿到牠面前。` : T`牠喜歡茶香。做一杯有星葉茶的飲料，帶來給牠吧。`;
const guestCard = () => { if (SHOP.rush) return say('', ''); const g = guest(S.q.g); if (S.q.done) return say(g.name, T`喝完了，把空杯子輕輕推回來。`, T`點一下，今天就打烊。`); say(g.name, phrases(S.visits[S.q.g] !== undefined ? T`又來了。` : T`第一次走進你的店。`, g.want), T`把一杯飲料端到客人面前。`); };
function close() { const q = S.q; if (!q) return; CREW.sync(); const duty = [...S.crew.duty], tale = Math.random() < .7 && shiftOf(duty, S.tales); if (tale) S.tales = [...(S.tales || []).filter(x => x !== tale.id), tale.id].slice(-30); duty.forEach(i => trace(i, 'shop')); SHOP.recap(q); const crew = CREW.here('shop'), who = crew.length ? pick(crew) : null; S.coins += q.sum; S.pay = q.sum; pass(); flipped = 1; S.q = null; S.eff = null; const avg = tierOf(S.menu.reduce((s, k) => s + MENU.of(entry(k)).s, 0) / (S.menu.length || 1)), un = GUESTS.filter(g => S.visits[g.id] === undefined && S.planets.includes(g.planet || 'tea'));
  say(T`打烊了`, phrases(T`賣出 ${q.n} 杯，收入 ${q.sum} 星幣。`, tale ? tale.t : who ? pick(SPIRITS_INFO[who].help) : ''), phrases([T`有人喝完，默默把杯子推遠了一點。`, T`「嗯，解渴。」有位客人說。`, T`「不錯耶。」有位客人把杯子喝到見底。`, T`「這個可以再來一杯嗎？」`, T`有人站在門口，跟朋友形容了很久這是什麼味道。`, T`有位客人喝完沒說話，只是在窗邊坐到打烊。`][avg], un.length ? T`聽說${pick(un).rumor}` : '')); }
function taste(k) { const c = { ...S.cup }, j = judge(c, S.stock.seed), v = mix(c), key = kindOf(c); let b = entry(key), tag = '';
  if (!b) { S.book.unshift(b = { k: key, name: DRINKS[key].name, log: [], vers: [], ways: [], use: 0, cups: 0, sold: 0, fans: [] }); tag = T`新飲料`; }
  const old = b.log.length ? best(b) : 0, prev = b.log.at(-1)?.s, same = b.log.findIndex(l => recipe(l.c) === recipe(c)); if (same < 0) b.log.push({ c, s: j.score }); if (b.log.length > 40) b.log.splice(b.log.findIndex(l => l.s < best(b)), 1);
  if (j.score >= 85 && !b.ways.includes(j.way)) { b.ways.push(j.way); tag = j.sp ? T`特殊配方` : T`新的風味路線`; } if (j.score >= 95 && old < 95) tag = T`傳說級`; else if (!tag && prev !== undefined && j.score > old) tag = T`最佳紀錄`;
  const s = ['', hintOf(j, b.log.length), '']; S.res = { k: key, cup: c, v, s: j.score, way: j.score >= 85 ? j.name : '', off: j.off, solo: j.solo, tag, say: s, diff: prev === undefined || same >= 0 ? null : j.score - prev }; S.eff = null; S.nudge = null; S.popped = 1; clearTimeout(sip); FX.slosh(6); FX.play('clink'); const r = S.res; hushT = T`喝了一口……`; hush = RM ? 0 : 1; sip = setTimeout(() => { hush = 0; if (S.view !== 'lab' || S.res !== r) return; words(); cupNow(); FX.reveal(r.s); }, RM ? 0 : SIP); log(k, T`${b.name}：${recipe(c)}（${j.score} 分）`); say(...s); return b; }
// 草地:安靜等一下,牠才會靠近
let still, sip; function wait() { clearTimeout(still); const q = S.at && peeksAt(S.at).find(i => SPIRITS_INFO[i].meet.how === 'still'); if (q) { still = setTimeout(() => { if (S.pals[q].joined || S.at !== SPIRITS_INFO[q].at) return; befriended(q, SPIRITS_INFO[q].meet.done); draw(); }, 5000); return; } if (S.at === 'meadow' && S.met === 1) still = setTimeout(() => { if (S.at !== 'meadow' || S.met !== 1) return; S.met = 2; say('', T`你坐在草地上，什麼也沒做。過了一會兒，小精靈坐到離你三步遠的地方，盯著你的袖子聞。`, shy()); draw(); }, 3500); }

// ---- 畫面 ----
let W, H, U, edit = 0;
const it = (x, y, html, cls = '', st = '') => `<div class="it ${cls}" style="left:${x};top:${y};${st}">${html}</div>`;
// 可以碰的東西。d:可拖的代號;drop:可以接東西
const hot = (id, label, inner, o = {}) => `<button id="${id}" aria-label="${esc(o.aria || label)}" ${o.a ? `data-a="${o.a}"` : ''} ${o.x !== undefined ? `data-x="${esc(o.x)}"` : ''} ${o.d ? `data-d="${esc(o.d)}"` : ''} ${o.drop ? `data-drop="${o.drop}"` : ''} class="${o.c || ''}" style="${o.w ? `width:${o.w}px;` : ''}${o.st || ''}" ${o.off ? 'disabled' : ''}>${inner}${label && !o.quiet ? `<small>${label}</small>` : ''}</button>`;
const cha = (x, y, h, o = {}) => it(x, y, hot('cha', T`茶茶`, chaSvg(S.eff, h), { a: 'cha', quiet: 1, ...o }), S.come ? 'come' : '');
const cups = (list, a, o = {}) => list.map(b => `<button id="cup-${b.k}" class="cup" data-a="${a}" data-x="${b.k}" data-d="${a}:${b.k}" ${o.off?.(b) ? 'disabled' : ''} style="width:${Math.max(LANG === 'zh-Hant' ? 84 : 96, 92 * U)}px"><span style="display:block;width:${o.n ? 54 * U : 72 * U}px;margin:auto">${cupSvg(ver(b).c, 1)}</span><q>${esc(b.name)}</q><em>${o.n ? T`${ver(b).s} 分・${b.cups} 杯` : T`${ver(b).s} 分`}</em></button>`).join('');
const carry = f => { const l = S.book.filter(b => b.cups > 0); return l.length ? `<div class="shelf" style="bottom:${14 * U}px">${cups(l, f, { n: 1 })}</div>` : ''; };
// 沒有室內圖時,用木牆加圓窗;窗外是這個風格的世界
function room(id, benchTop, win) {
  const p = pic('room-' + id), w = styleOfLook().wall, r = 150 * U;
  return (p ? `<div class="bg" style="inset:0;background:url(${p[0]}) 50% 40%/cover"></div>` : `<div class="wall" style="--w1:${w[0]};--w2:${w[1]}"></div><div class="win" style="${win || `width:${r}px;height:${r}px;left:calc(50% - ${r / 2}px);top:${(id === 'nest' ? .3 : .26) * H}px`};background-image:url(${pic('world')[0]});background-position:${{ lab: '15% 20%', shop: '75% 40%', nest: '50% 30%' }[id]}"></div><div class="lampglow"></div>`)
    + DAY.veil('room') + (benchTop ? bench(benchTop) : '');
}
const bench = (y, face) => { const b = pic('bench'); return `<div class="bench" style="top:${y}px;${face ? `--face:${face}px;` : ''}${b ? `background:url(${b[0]}) 50% 0/cover;border:0` : ''}"></div>`; };
// 研發室裡茶茶站在吧台後面。表情圖只有半身,要墊高一點
const behind = () => `bottom:${!drawnCha() && S.eff && POSE_OF[S.eff] && pic('chacha-' + POSE_OF[S.eff]) ? LAB.L.ch * .22 : 0}px`;
// 直式螢幕上下多出來的地方,用圖的最上緣與最下緣拉開來補
const around = u => ['top', 'bottom'].map(e => `<div class="fill" style="${e}:-40px;background-image:url(${u});background-position:20% ${e === 'top' ? 0 : 100}%"></div>`).join('');
const SCENE = {
  home() { const p = pic('ship'), k = p[1] / p[2], ih = Math.min(Math.max(H, W / k), W * .87), iw = ih * k, L = clamp(W / 2 - styleOfLook().shipCenter * iw, W - iw, 0), T0 = (H - ih) * .42, at = id => { const [x, y] = spotAt('ship', id); return [L + x * iw + 'px', T0 + y * ih + 'px']; };
    const s = (id, n, drop) => it(...at(id), hot('go-' + id, n, '', { a: 'go', x: id, c: 'spot', drop })), bg = `${around(p[0])}<div class="bg ${ih < H ? 'fade' : ''}" style="background-image:url(${p[0]});width:${iw}px;height:${ih}px;left:${L}px;top:${T0}px"></div>`;
    view = { scene: 'ship', L, T: T0, iw, ih };
    const stage = `<div class="homeBg">${bg}</div><div id="skybox"></div>${DAY.veil('out')}<div id="cordbox"></div>`;
    if (!S.nav && !edit) return stage + '<div id="ride" class="asleep"></div>' + it('0px', '0px', hot('socket', T`船上的插座`, '', { quiet: 1 })) + it('0px', '0px', hot('plug', T`發光的線頭：拉到船上接好`, '', { quiet: 1 }));
    const w = pic('world')[0], [dx, dy] = at('deck');
    return stage + `<div id="ride">` + s('lab', T`研發室`) + s('shop', T`店面`, 'duty') + s('nest', T`大家的窩`) + DOOR.home() + (edit || (S.cha && S.chaAt === 'home') ? it(W < H && !edit ? CREW.row(0)[0] + 'px' : dx, W < H && !edit ? CREW.row(0)[1] + 'px' : dy, hot('cha', T`茶茶`, chaSvg(S.eff, W < H ? CREW.row(0)[2] : clamp(ih * .16, 62, 130)), { a: 'cha', quiet: 1, c: 'deck', d: edit ? '' : 'crew:chacha' })) : '') + '</div>' + PLANET.skyballs(W - 74, Math.max(170, T0 + ih * .04 + 8)); },
  star() { return S.at ? SCENE.place() : SCENE.map(); }, door: () => DOOR.html(),
  map() { if (!edit) return MAP.html(); const p = pic('world'), k = p[1] / p[2], ih = Math.min(H, Math.max(W * 1.3, W / k)), iw = Math.max(W, ih * k), T0 = (H - ih) * .55; view = { scene: 'world', L: 0, T: T0, iw, ih };
    return `<div style="position:absolute;width:${iw}px;height:100%;overflow:hidden">${around(p[0])}<div class="bg ${ih < H ? 'fade' : ''}" style="background-image:url(${p[0]});width:${iw}px;height:${ih}px;top:${T0}px"></div>${DAY.veil('out')}${PLACES.filter(p => edit || S.open.includes(p.id)).map(p => { const [x, y] = spotAt('world', p.id); return it(clamp(x * iw, 50, iw - 50) + 'px', T0 + y * ih + 'px', hot('at-' + p.id, p.name, '', { a: 'place', x: p.id, c: 'spot ' + (nextEv(p) ? 'new' : '') })); }).join('')}</div>`; },
  place() { const id = S.at, own = pic('place-' + id), [x, y, z0] = own ? [50, 50, 1] : CROP[id], z = W < H ? 1 + (z0 - 1) * .25 : z0, src = (own || pic('world'))[0], p = place(id), ev = nextEv(p) && S.seenEv !== id, n = p.mat ? grown(p) : 0, pet = id === 'meadow' && !S.cha;
    const bag = id === 'old' && S.stock.dew !== undefined ? 'pour' : pet && S.met === 2 || peeksAt(id).some(i => S.pals[i].met === 2) ? 'treat' : PLANET.bagOf(id);
    return `<div id="cam"><div class="bg far" style="inset:-40px;background-size:cover;background-image:url(${src});background-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%;${id === 'cave' && !own ? 'filter:brightness(.5) saturate(.8)' : ''}"></div>${PLANET.back(id)}${DAY.veil('out')}<div class="col" style="width:min(100%,1060px)">`
      + (S.cha ? S.with === 'chacha' ? cha('24%', H * .8 + 'px', 170 * U) : '' : pet && S.met ? cha('64%', H * (S.met === 1 ? .6 : .72) + 'px', (S.met === 1 ? 90 : 150) * U, { drop: 'treat' }) : '')
      + (id === 'old' && bag ? it('62%', H * .66 + 'px', hot('root', T`樹根`, '', { c: 'spot', drop: 'pour', aria: T`古樹的樹根` })) : '')
      + peeksAt(id).filter(k => k !== 'bobo').map((k, i) => it((S.pals[k].met === 2 ? 66 : [17, 45, 31][(i + (SPIRITS_INFO[k].meet.how === 'seek' ? S.pals[k].rolls : 0)) % 3]) + '%', Math.min(H * (S.pals[k].met === 2 ? .8 : .97), bag && S.book.some(b => b.cups > 0) ? H - 132 * U - 14 : H) + 'px', hot('pal-' + k, SPIRITS_INFO[k].name, SPIRIT.html('', 150 * U, k), { a: 'befriend', x: k, drop: 'treat', quiet: 1 }), '', 'z-index:12')).join('') // 見過但還不熟的
      + PLANET.things(id) + (PLANET.rolling(id) ? '' : GARDEN.plants(p, n))
      + (ev ? it(PLANET.evAt(id)[0], PLANET.evAt(id)[1] + 'px', hot('ev', id === 'meadow' && !S.met ? T`草叢在動` : T`那是什麼？`, '', { a: 'look', c: 'spot new' }), '', 'z-index:13') : '') + '</div>'
      + '</div>' + (bag ? carry(bag) : `<div class="basket" id="basket">${BREW.filter(i => S.stock[i] !== undefined && PLANET.mats(PLANET.of(id)).includes(i)).map(i => `<span>${art('mat-' + i, () => matSvg(i))}<b id="b-${i}">${S.stock[i]}</b></span>`).join('')}<i class="bk">${basketSvg}</i></div>`); },
  lab() { const own = BREW.filter(i => S.stock[i] !== undefined), list = RACK.bench(), L = LAB.layout(), px = ([x, y]) => [x + 'px', y + 'px'], [wx, wy, wr] = L.win;
    return '<div id="cam">' + room('lab', 0, `width:${wr}px;height:${wr}px;left:${wx - wr / 2}px;top:${wy - wr / 2}px`) + RACK.html(L) + '<div id="gloom"></div>'
      + it(L.cup[0] + 'px', L.top - 90 * L.k + 'px', '<div id="rays"></div>')
      + (S.fixed || S.made && own.length > 2 ? it(...px(L.fix), hot('fix', S.fixed ? T`研發設備` : T`故障的設備`, art(S.fixed ? 'machine-fixed' : 'machine-broken', () => machineSvg(S.fixed)), { a: 'fix', w: L.fw, quiet: 1 }), 'extra') : '')
      + (S.cha && S.chaAt === 'lab' ? cha(...px(L.cha), L.ch, { drop: 'sniff', st: behind() }) : '') + bench(L.top, L.face)
      + it(...px(L.tray), hot('tray', T`端上托盤`, art('tray', () => traySvg), { a: 'make', drop: 'make', w: L.tw, aria: T`托盤：正式製作` }), 'extra whenfull') + it(...px(L.sink), hot('sink', T`倒掉`, art('sink', () => sinkSvg), { a: 'sink', drop: 'sink', w: L.sw }), 'extra whenany')
      + it(L.cup[0] + 'px', L.cup[1] + L.cw * 470 / 380 * .05 + 'px', '<div id="cupbox"></div>') + '<div id="spoons" class="extra"></div><div id="pct"></div><div id="popbox"></div>'
      + list.map((i, n) => it(...px(L.jars[n]), hot('jar-' + i, MATS[i].name, labJar(i, S.stock[i] || 0), { c: 'jar' + (S.stock[i] > 0 ? '' : ' dry'), w: L.jw, x: i, st: `--lw:${L.gap}px;--ls:${clamp(L.gap / 6, 12, 15)}px`, aria: T`按住倒${MATS[i].name}，剩 ${S.stock[i] || 0} 份` }), '', S.nudge?.[0] === i ? `transform:translateY(${S.nudge[1] * 16 * U}px)` : '')).join('') + '</div>'; },
  shop() { return SHOP.scene(); },
  nest() { return NEST.html(); },
};
let view = {};
let hushT = '', hush = 0; // hush:喝了一口,還沒公布結果
// 研發室裡會跟著倒而變動的部分
function cupNow(k) {
  if (S.view !== 'lab') return; const L = LAB.L, w = L.cw, ids = idsOf(S.cup), r = S.res, f = full(), wasF = document.activeElement?.id;
  const gc = FX.cup; $('cupbox').innerHTML = hot('cup', f && !r ? T`喝喝看` : '', gc ? '' : cupSvg(S.cup, f), { a: 'cup', w, d: f ? 'cup:1' : '', c: f && !r ? 'want' : '', aria: f ? T`杯子：喝喝看` : T`杯子` });
  if (gc) $('cup').prepend(gc); const { base, tall } = LAB.cupBox(); $('world').dataset.cup = f ? 'full' : ids.length ? 'some' : 'none'; let y = 0; const row = {};
  ids.forEach(i => { const h = S.cup[i] / PARTS * tall; row[i] = base - y - h / 2; y += h; }); let last = 1e9; // 標籤不要疊在一起
  $('spoons').innerHTML = ids.map(i => { const yy = last = Math.min(row[i], last - Math.max(46, 60 * L.k)); return `<div class="it" style="left:${L.cup[0] + w * (L.tall ? .08 : .45)}px;top:${yy}px"><button id="sc-${i}" class="spoon" style="translate:0 50%!important" data-a="scoop" data-x="${i}" aria-label="${T`舀掉一匙${MATS[i].name}`}"><svg viewBox="0 0 40 40"><path d="M24 20L36 6" stroke="#4a2a2e" stroke-width="9" stroke-linecap="round"/><path d="M24 20L36 6" stroke="#e6b27a" stroke-width="4" stroke-linecap="round"/><ellipse cx="16" cy="27" rx="12" ry="9" transform="rotate(-45 16 27)" fill="${MATS[i].color}" stroke="#4a2a2e" stroke-width="3"/></svg>${pct(S.cup[i])}</button></div>`; }).join('');
  const legend = r && !hush && !r.made && r.s >= 95; $('rays').className = $('gloom').className = legend ? 'on' : ''; if (hush) return $('popbox').innerHTML = '';
  $('popbox').innerHTML = r ? `<div class="it" style="left:${L.pop[0]}px;top:${L.pop[1]}px"><div id="pop" style="--big:${L.big}px;${S.popped ? '' : 'animation:none'}"><b>${r.s}</b>${tierName(r.s)}<br>${r.tag && r.tag !== tierName(r.s) ? `<i>${r.tag}</i>` : r.diff ? `<small>${r.diff > 0 ? T`多 ${r.diff} 分` : T`少 ${-r.diff} 分`}</small>` : ''}</div></div>` : ''; S.popped = 0;
  if (wasF && document.activeElement?.id !== wasF) $(wasF)?.focus({ preventScroll: true });
}
function save() { S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} window.claude?.hot?.snapshot?.(() => S); }
function words() { const c = hush ? { t: '', m: '', h: hushT } : S.card, on = !!(S.q?.done && S.view === 'shop' && !hush); $('say').className = on ? 'next' : ''; $('say').innerHTML = edit || !(c.t || c.m || c.h) ? '' : (c.t ? `<h2>${c.t}</h2>` : '') + (c.m ? `<p>${c.m}</p>` : '') + (c.h ? `<small>${c.h}</small>` : ''); }
let scrolled = 0, where = '';
// 重畫時避免閃一下(CONTENT 9):同一張圖沿用原本的元素,不必重新解碼;循環的動畫都對齊同一個時鐘,不會從頭播;會動的東西先擺到該在的位置
const imgKey = e => { const u = e.getAttribute('src') || /url\(["']?([^"')]*)/.exec(e.getAttribute('style') || '')?.[1]; return u ? e.className + '|' + u : ''; };
function fill(w, html) { const old = {}, all = 'img,.bg,.win,.fill'; for (const e of w.querySelectorAll(all)) (old[imgKey(e)] ||= []).push(e); w.innerHTML = html;
  for (const e of w.querySelectorAll(all)) { const k = imgKey(e), o = k && !e.children.length && old[k]?.shift(); if (!o || o.children.length) continue; for (const a of [...o.attributes]) if (!e.hasAttribute(a.name)) o.removeAttribute(a.name); for (const a of e.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); e.replaceWith(o); } }
let settling = 0, flipped = 0;
function settle() { if (settling) return; settling = 1; try { const t = performance.now() / 1000; for (const m of [GARDEN, PLANET, NEST, MAP, DOOR]) m.tick(0, t); if (S.view === 'shop') { SHOP.outs(); if (flipped) SHOP.flip(); } flipped = 0; for (const a of document.getAnimations?.() || []) if (a.animationName && a.effect) { if (a.effect.getTiming().iterations === Infinity) a.startTime = 0; else if (SHOP.crowd.contains(a.effect.target)) a.finish(); } } finally { settling = 0; } }
function draw() {
  W = innerWidth; H = innerHeight; U = Math.min(1.25, W / 390, H / 740); document.documentElement.style.setProperty('--u', U + 'px'); const w = $('world'), f = document.activeElement?.id, map = S.view === 'star' && !S.at, now = S.view + S.at; if (where === 'starnull') scrolled = w.scrollLeft;
  document.body.className = (S.view === 'home' ? 'isHome' : '') + (edit ? ' edit' : ''); w.className = map ? 'pan' : ''; const sh = document.querySelector('.shelf')?.scrollLeft; fill(w, SCENE[S.view]()); w.scrollLeft = map ? where === now || scrolled ? scrolled : (w.scrollWidth - W) * .12 : 0; if (where === now && sh) { const s = document.querySelector('.shelf'); if (s) s.scrollLeft = sh; } where = now;
  $('hud').innerHTML = edit ? `<h2>${T`拖動發光點，放到對的位置`}</h2>` : (S.view === 'home' ? `<h1>Stellar Sips</h1><button id="lang" lang="${otherLang()}">${globe}${LANGS[otherLang()]}</button>` : `<button id="back" aria-label="${T`回去`}"><svg viewBox="0 0 30 30"><path d="M18 6l-9 9 9 9" fill="none" stroke="#4a2a2e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${S.at ? place(S.at).name : S.view === 'star' ? PLANETS[S.planet || 'tea'].name : VIEWS[S.view]}</h2>`) + `<span>${T`第 ${S.day} 天${TIMES[S.time]}`}<br>${T`${S.coins} 星幣`}</span>${W >= 480 ? `<button id="snd" aria-label="${FX.quiet ? T`打開聲音` : T`關掉聲音`}">${sndSvg(FX.quiet)}</button>` : ''}<button id="bookb" aria-label="${T`打開圖鑑`}">${bookSvg}</button><button id="look" aria-label="${T`換美術風格，現在是${T(styleOfLook().name)}`}" style="background-image:url(${pic('ship')[0]})"></button>`;
  let done = $('done'); if (edit && !done) { done = document.createElement('button'); done.id = 'done'; done.className = 'done'; done.textContent = T`放好了`; document.body.append(done); } else if (!edit) done?.remove();
  $('crowdbox')?.append(SHOP.crowd); words(); cupNow(); LIFE.mount(); if (S.view === 'home') HOME.mount(); DAY.mount(); DECOR.mount(); if (S.view === 'door') DOOR.mount(); S.come = 0;
  if (S.pay) { FX.play('coin'); FX.burst(W / 2, H * .5, 30); rise(T`+${S.pay} 星幣`, W / 2, H * .5); S.pay = 0; } 
  if (GARDEN.found.length && S.view === 'star') setTimeout(() => GARDEN.discover([W / 2, H * .47]), RM ? 0 : 500);
  if (f && document.activeElement?.id !== f) $(f)?.focus({ preventScroll: true }); settle(); save();
}
function rise(t, x, y) { const e = document.createElement('div'); e.className = 'float'; e.textContent = t; e.style.cssText = `left:${x}px;top:${y}px`; document.body.append(e); setTimeout(() => e.remove(), 1100); }

// ---- 手:點、按住、拖 ----
let hand = null, muted = 0;
const act = (a, x) => { ACT[a](x); draw(); };
addEventListener('pointerdown', e => {
  if (hand || e.button) return; if (S.at === 'meadow' && S.met === 1 && !e.target.closest('#hud')) { say('', T`草叢沙沙響，牠縮了回去。`, T`別動，安靜等牠過來。`); words(); wait(); }
  const b = e.target.closest('button'), x = e.clientX, y = e.clientY;
  if (edit) { const p = e.target.closest('.spot,.deck'); if (p) hand = { t: 'edit', id: e.pointerId, el: p.parentElement, key: p.dataset.a === 'cha' ? 'deck' : p.dataset.x }; return; }
  if (RACK.down(e)) return e.preventDefault(); if (b?.classList.contains('jar')) { e.preventDefault(); return LAB.grab(b.dataset.x, e); }
  if (b?.classList.contains('plant')) return GARDEN.down(e, b);
  if (b?.id === 'cha' && S.view === 'nest') { hand = { t: 'pet', id: e.pointerId, x, y, d: 0 }; return; }
  if (b?.id === 'plug') { e.preventDefault(); return HOME.grab(e); }
  if (b?.dataset.d) { hand = { t: 'drag', id: e.pointerId, x, y, b, d: b.dataset.d.split(':') }; return; }
  if (S.view === 'star' && !S.at && e.pointerType === 'mouse') hand = { t: 'pan', id: e.pointerId, x, s: $('world').scrollLeft };
  else if (S.at && place(S.at).mat && !b) GARDEN.down(e);
});
addEventListener('pointermove', e => { const h = hand; if (!h || h.id !== e.pointerId) return; const x = e.clientX, y = e.clientY;
  if (h.t === 'pick') GARDEN.move(e);
  else if (h.t === 'pour') LAB.steer(e, h); else if (/^(carry|roll|cord|pull)$/.test(h.t)) RACK.move(e, h);
  else if (h.t === 'pan') { const d = x - h.x; if (Math.abs(d) > 6) muted = 1; $('world').scrollLeft = h.s - d; }
  else if (h.t === 'edit') { const s = x + $('world').scrollLeft, fx = clamp((s - view.L) / view.iw, 0, 1), fy = clamp((y - view.T) / view.ih, 0, 1); (((S.spots[S.look] ??= {})[view.scene]) ??= {})[h.key] = [+fx.toFixed(3), +fy.toFixed(3)]; h.el.style.left = view.L + fx * view.iw + 'px'; h.el.style.top = view.T + fy * view.ih + 'px'; }
  else if (h.t === 'pet') { h.d += Math.hypot(x - h.x, y - h.y); h.x = x; h.y = y; if (h.d > 40) muted = 1; if (h.d - (h.last || 0) > 55) { h.last = h.d; FX.play('pop'); FX.spray(3, { x, y: y - 20, w: 20, c: '#ff8fa3', k: 'heart', a: 4.2, b: 5.2, v0: 50, v1: 130, g: -30, r0: 7, r1: 14, l0: .7, l1: 1.3 }); } }
  else if (h.t === 'drag') { const dx = x - h.x, dy = y - h.y; if (!h.g) { if (Math.hypot(dx, dy) < 9) return; muted = 1; const i0 = h.b.querySelector('canvas,svg,img'), r = i0.getBoundingClientRect(); h.g = document.createElement('div'); h.g.id = 'ghost'; h.g.style.width = r.width * 1.08 + 'px'; h.g.innerHTML = i0.tagName === 'CANVAS' ? `<img src="${i0.toDataURL()}" alt="">` : i0.outerHTML; document.body.append(h.g); h.b.style.opacity = .25; }
    h.g.style.left = x + 'px'; h.g.style.top = y + 'px'; h.vx = (h.vx || 0) * .5 + (x - (h.lx ?? x)) * .5; h.lx = x; const z = zone(x, y, h.d[0]); if (z !== h.z) { h.z?.classList.remove('over'); z?.classList.add('over'); h.z = z; } }
});
const TAKES = { cup: ['sniff', 'make', 'sink'], menu: ['menu'], off: ['off'], give: ['give'], share: ['share'], feed: ['share'], ball: ['ball'], treat: ['treat'], pour: ['pour'], crew: ['duty', 'out'] };
// 手指放開的地方,找最近、接得住的東西(放寬 40px)
function zone(x, y, k) { let hit = null, d0 = 40; for (const z of document.querySelectorAll('[data-drop]')) { if (!z.dataset.drop.split(' ').some(t => TAKES[k].includes(t))) continue; const r = z.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < d0 || !d && S.view === 'lab') { d0 = d; hit = z; } } return hit; }
function up(e) { const h = hand; if (!h || h.id !== e.pointerId) return; hand = null; const cancel = e.type === 'pointercancel'; setTimeout(() => muted = 0, 0);
  if (h.t === 'pour') return LAB.drop(); if (/^(carry|roll|cord|pull)$/.test(h.t)) return RACK.up(e, h); if (h.t === 'edit') return save(); if (h.t === 'pick') { hand = h; return GARDEN.up(); }
  if (h.t === 'pet' && h.d > 160) return act('pet'); if (h.t !== 'drag' || !h.g) return; h.z?.classList.remove('over');
  const z = !cancel && zone(e.clientX, e.clientY, h.d[0]); if (!z) { const r = h.b.getBoundingClientRect(), g = h.g, end = () => { g.remove(); h.b.style.opacity = ''; }; if (RM) return end(); g.animate([{}, { left: r.left + r.width / 2 + 'px', top: r.top + r.height * .6 + 'px', rotate: '0rad' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = end; return; }
  h.g.remove(); h.b.style.opacity = ''; FX.play('clink'); if (h.d[0] === 'menu') setTimeout(() => $('on-' + h.d[1])?.animate([{ transform: `translateY(${-46 * U}px) rotate(5deg)` }, { transform: 'none', offset: .5 }, { transform: 'scale(1.08,.9)', offset: .7 }, { transform: 'none' }], { duration: RM ? 1 : 380 }), 0);
  if (h.d[0] === 'cup') act(z.dataset.drop, z.dataset.x); else if (h.d[0] === 'crew') act(z.dataset.drop === 'duty' ? 'duty' : 'out', h.d[1]); else if (h.d[0] === 'ball') act('ball'); else act(h.d[0] === 'off' ? 'menu' : h.d[0], h.d[1]); }
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', e => { if (e.target.closest('#world')) e.preventDefault(); });
// 倒一份(5%)。按住罐子的動作在 lab.js
function pourOne(i) { const ids = idsOf(S.cup); if (full()) { say('', '', T`滿了。點杯子喝喝看，或用湯匙舀掉一點。`); return 0; } if (!S.cup[i] && ids.length >= kindsMax()) { say('', '', S.fixed ? T`一杯最多三種材料。` : T`設備故障，一杯只能放兩種材料。`); return 0; } if (S.cup[i] >= PARTS) return 0; S.cup[i] = (S.cup[i] || 0) + 1; S.res = null; S.nudge = null; if (S.eff) { S.eff = null; if ($('cha')) { $('cha').innerHTML = chaSvg(null, LAB.L.ch); $('cha').style.bottom = 0; }; } hush = 0; clearTimeout(sip); say('', ''); return 1; }
addEventListener('click', e => { if (muted) { muted = 0; e.preventDefault(); return; } const b = e.target.closest('button'); if (S.q?.done && e.target.closest('#say')) return act('next'); if (!b) return;
  if (b.id === 'done') { edit = 0; return draw(); } if (edit) return;
  if (b.id === 'bookb') return openBook(); if (b.id === 'look') { const k = Object.keys(ART.styles); S.look = k[(k.indexOf(S.look) + 1) % k.length]; log('換風格', styleOfLook().name); draw(); return rise(styleOfLook().name, W / 2, H * .4); }
  if (b.id === 'back') { const v = S.at ? 'star' : 'home'; S.at = null; act('go', v); return FX.arrive(); }
  if (b.classList.contains('plant')) { if (e.detail === 0) { GARDEN.take(b); if (!GARDEN.finding) setTimeout(draw, 560); } return; }
  if (b.closest('#rack')) { if (e.detail === 0) RACK.key(b); return; }
  if (b.classList.contains('jar')) { if (e.detail === 0 && !hush) { if (S.stock[b.dataset.x] > 0) pourOne(b.dataset.x); else say('', '', T`${MATS[b.dataset.x].name}用完了，再去採一點。`); words(); cupNow(); save(); } return; }
  if (/^at-/.test(b.id)) return MAP.enter(b, () => act('place', b.dataset.x));
  if (/^go-/.test(b.id)) return FX.enter(b, () => act(b.dataset.a, b.dataset.x));
  if (b.id === 'lang') return setLang(otherLang());
  if (b.id === 'snd') { FX.mute(); return draw(); }
  if (b.id === 'cha') { FX.play('chirp'); act(b.dataset.a); return S.view === 'lab' || S.view === 'shop' ? LAB.kick(420, -4) : FX.hop($('cha'), 18); }
  if (b.closest('#world') && b.dataset.a) act(b.dataset.a, b.dataset.x); });

// ---- 換圖(圖鑑在 book.js) ----
// 玩家換上的圖:縮到 2000px 以內,存在 IndexedDB
async function shrink(f) { const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), i = new Image(); i.src = u; await i.decode(); const z = Math.min(1, 2000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * z); c.height = Math.round(i.naturalHeight * z); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return [c.toDataURL('image/webp', .9), c.width, c.height]; }
const db = () => new Promise((ok, no) => { const r = indexedDB.open('drink-art', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (k, v) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('p', 'readwrite'), s = t.objectStore('p'); v ? s.put(v, k) : s.delete(k); t.oncomplete = ok; t.onerror = () => no(t.error); }); };
const loadMine = async () => { const d = await db(); return new Promise((ok, no) => { const o = {}, r = d.transaction('p').objectStore('p').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(o); o[c.key] = c.value; c.continue(); }; r.onerror = no; }); };

S = fresh();
async function boot(d) { let s = d?.v === 5 ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (s?.v === 5) { { const f = fresh(); S = { ...f, ...s, pals: Object.fromEntries(Object.keys(f.pals).map(id => [id, { ...f.pals[id], ...s.pals?.[id] }])), open: [...new Set([...s.open, ...f.open])] }; } // 沒改過名字的飲料,換語言之後跟著換(改過的不動)
    for (const b of S.book) { if (!b.named && !S.log.some(l => l[1] === '改名' && l[2] === b.name)) b.name = DRINKS[b.k].name; b.vers.forEach(x => x.n = judge(x.c, 1).name || x.n); }
    const news = chart(); if (!ART.styles[S.look]) S.look = Object.keys(ART.styles)[0]; const min = (Date.now() - S.seen) / 60000;
    DAY.away(min); if (news) S.card = { ...S.card, h: (S.card.h || '') + news }; }
  if (!S.nav) S.card = fresh().card; draw(); wait(); askLang(); try { MINE = await loadMine(); if (Object.keys(MINE).length) draw(); } catch {} }
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
const kept = []; function preload() { for (const p of [...Object.values(ART.common), ...Object.values(ART.styles[S.look].pics)]) { const i = new Image(); i.src = p[0]; i.decode?.().catch(() => 0); kept.push(i); } } setTimeout(preload, 600);
// 轉方向或改變視窗大小。手上正拿著東西就等放開再重畫,不能略過,不然位置會一直停在舊的
let rz; const refit = () => { clearTimeout(rz); rz = setTimeout(() => { if (hand || document.activeElement?.id === 'name') return refit(); if (W !== innerWidth || H !== innerHeight) draw(); }, 120); }; addEventListener('resize', refit);
setInterval(() => { if (S.at && place(S.at).mat && !hand && !page && !GARDEN.finding && !document.hidden && document.querySelectorAll('.plant').length !== GARDEN.room(place(S.at))) draw(); }, 2500);
