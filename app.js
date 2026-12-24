// 第五版:整個畫面就是遊戲。規則在 game.js,圖位在 slots.js 與 art/,圖在 art.js。
const $ = id => document.getElementById(id), KEY = 'drink-proto-5', TIMES = ['白天', '傍晚', '夜晚'], RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const VIEWS = { home: '', star: '茶香星球', lab: '研發室', nest: '茶茶的窩', shop: '店面' }, HUE = ['#f08aa8', '#c08a55', '#9cc56c', '#6fc3ba'], EFF = ['float', 'strong', 'glow', 'bubble', 'sing'];
const EFFT = ['甜得腳離開了地面，飄了起來。', '濃得葉子都硬了，握著小拳頭四處展示力氣。', '香氣從葉尖溢出來，整隻亮亮的。', '打了一個嗝，吐出一串泡泡。', '瞇起眼睛，唱了一首沒人聽過的歌。'];
const HABIT = ['最近養成了習慣：睡前要舔一口甜的。', '最近學你的樣子，把茶倒來倒去，說這樣比較濃。', '最近走到哪都先聞一聞，再決定要不要坐下。', '最近喜歡用吸管吹泡泡，吹完會看你有沒有在看。', '最近每次開店前，會先唱一小段。'];
const LIKE = ['喝了一口，表情像踩到水窪，但還是把它喝完了。', '點點頭，慢慢喝完。', '喝得很快，喝完舔了舔杯緣。', '喝了一口就停住，然後把杯子緊緊抱在懷裡，誰也不給。'];
const SPOTS = ['home', 'lab', 'nest', 'shop'];
const pick = a => a[Math.floor(Math.random() * a.length)], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var S; const FLAG = id => S.marks.includes(id) || S.open.includes(id);
const fresh = () => ({ v: 5, look: 'a', spots: {}, view: 'home', at: null, card: { t: '一間沒有人的飲料店', m: '你在散步時發現它，停在半空中，燈還亮著。導航儀斷了一條線。', h: '把線頭拖回插座。' },
  nav: 0, coins: 0, time: 1, day: 1, stock: {}, cut: {}, open: PLACES.filter(p => !p.hidden).map(p => p.id), idx: {}, met: 0, cha: 0, chaAt: 'shop', fav: pick(Object.keys(FAVS)), know: 0, marks: [], recipes: [], cup: {}, res: null, book: [], menu: [], visits: {}, lastG: null, q: null, fixed: 0, taps: 0, made: 0, steps: 0, chats: 0, habit: null, share: [0, 0, 0, 0, 0], best3: 0, eff: null, end: 0, log: [], start: Date.now(), seen: Date.now() });
const place = id => PLACES.find(p => p.id === id), guest = id => GUESTS.find(g => g.id === id), entry = k => S.book.find(b => b.k === k), ver = b => b.vers[b.use], pct = n => n * 5 + '%';
const recipe = c => idsOf(c).map(i => MATS[i].name + ' ' + pct(c[i])).join('、'), log = (k, x = '') => S.log.push([Date.now(), k, x]), tierName = s => TIERS[tierOf(s)][1], best = b => Math.max(...b.log.map(l => l.s));
const say = (t, m, h = '') => S.card = { t, m, h }, gain = (id, n) => S.stock[id] = (S.stock[id] || 0) + n, kindsMax = () => S.fixed ? 3 : 2, full = () => totalOf(S.cup) === PARTS;
const grown = p => { const m = MATS[p.mat]; return Math.min(m.cap, S.cut[p.id] ? Math.floor((Date.now() - S.cut[p.id]) / 1000 / m.rate) : m.cap); };
const nextEv = p => { const e = p.ev[S.idx[p.id] || 0]; return e && !(e.cha && !S.cha) && !(e.meet && S.met) ? e : null; };

// ---- 茶茶自己過日子 ----
function life(v) {
  const L = { home: ['茶茶趴在欄杆上，數經過的星星。', '茶茶對著一朵雲揮手，雲沒有理牠。'], shop: ['茶茶踮腳擦著吧台，只擦得到邊邊。', '茶茶把菜單拿反了，看得很認真。', '茶茶把杯子一個一個排成一條線。'], lab: ['茶茶抱著空杯子，等你注意到牠。', '茶茶把臉貼在茶葉罐上。', '茶茶學你量材料，灑了一半。'], nest: ['茶茶在地毯上打滾，假裝沒看到你。', '茶茶追著自己的葉子轉圈。'] }[v].slice();
  if (S.time === 2 && v === 'nest') L.push('茶茶縮在坐墊旁打瞌睡，葉子一開一合。');
  if (FLAG('bell')) L.push('叮鈴。茶茶搖了搖鈴鐺，確認它還在。');
  if (FLAG('fly')) L.push('茶茶在教小螢火蟲認你的招牌。');
  if (S.visits.shadow > 2 && v === 'shop') L.push('茶茶看著那張舊照片，看了很久。');
  if (S.habit !== null) L.push('茶茶' + HABIT[S.habit]);
  return pick(L);
}
function company(v) {
  if (!S.cha || !SPOTS.includes(v)) return; let m = '';
  if (++S.steps % 4 === 0) S.chaAt = pick(SPOTS);
  if (v === 'nest') S.chaAt = 'nest';
  if (S.chaAt === v) m = life(v);
  else if (Math.random() < .45 && v !== 'home') { S.chaAt = v; S.come = 1; const g = Math.random() < .5 ? pick(['tea', 'berry', 'camellia'].filter(i => S.stock[i] !== undefined)) : null;
    if (g) { gain(g, 1); m = `茶茶跑了過來，把一份${MATS[g].name}放在你手上，又假裝什麼事都沒有。`; } else m = '茶茶跑了過來，沒有要做什麼，只是想待在你旁邊。'; log('茶茶來找你'); }
  if (m) { S.card.m += (S.card.m ? '<br>' : '') + m; }
}
function pass() { S.time = (S.time + 1) % 3; if (!S.time) S.day++; if (S.cha) S.chaAt = pick(SPOTS); }

// ---- 動作 ----
const treats = b => b.cups > 0 && ver(b).c.tea && ver(b).s >= 30, offers = b => b.cups > 0 && ver(b).s >= 85;
const ACT = {
  go(v) { hush = 0; clearTimeout(sip); S.eff = null; S.at = null; S.view = v; clearTimeout(still); if (S.res?.made) S.res = null;
    if (v === 'shop' && S.q) return guestCard();
    const h = v === 'lab' ? (Object.keys(S.stock).some(i => BREW.includes(i)) ? S.log.some(l => l[1] === '試作') ? '' : '按住罐子，把材料倒進杯子。倒滿之後，點杯子喝喝看。' : '罐子都是空的。先去星球上採一點材料。') : v === 'shop' ? (!S.book.some(b => b.vers.length) ? '還沒有做好的飲料。到研發室把滿滿的一杯放上托盤。' : !S.menu.length ? '把飲料拖到吧台上，就是今天的菜單。' : S.log.some(l => l[1] === '開店') ? '' : '把牌子翻過來，就開門了。') : v === 'star' ? (S.log.some(l => l[1] === '探索') ? '' : '左右拖動看看四周，點發光的地方走過去。') : v === 'nest' && !S.cha ? '有一張很小的坐墊，還是溫的。這裡以前住過誰？' : '';
    say('', '', h); company(v); },
  nav() { FX.play('coin'); FX.burst(W / 2 + 90 * U, H * .69, 26); S.nav = 1; say('導航儀亮了', '螢幕閃了幾下，浮出一顆綠色的星球。', '點那顆星球，出發。'); log('修好導航'); },
  place(id) { const p = place(id); S.view = 'star'; S.at = id; S.eff = null; S.shy = 0; log('探索', p.name); const dew = S.stock.dew !== undefined;
    say('', id === 'meadow' && S.met && !S.cha ? '小精靈還在。看到你，牠從草叢探出半顆頭。' : id === 'old' && dew ? '「渴。」古樹說。也可能只是風。' : id === 'cave' && !nextEv(p) ? '洞頂的露珠已經空了，它不會自己長回來。' : S.cha ? pick(['茶茶走在前面，走兩步就回頭看你有沒有跟上。', '茶茶撿到一顆圓石頭，送給你。', '茶茶在你旁邊坐下，晃著腳。']) : '風很舒服。',
      id === 'meadow' && S.met === 1 ? '別動，安靜等牠過來。' : id === 'meadow' && S.met === 2 && !S.cha ? shy() : id === 'old' && dew ? '把超級好喝的飲料倒在樹根上，古樹會回送露珠。' : id === 'cave' && !nextEv(p) ? '去問問古樹吧。' : p.mat && !S.log.some(l => l[1] === '採集') ? '點一下或滑過去，把它們採下來。' : ''); wait(); },
  look() { const p = place(S.at), e = nextEv(p); if (!e) return; if (e.meet) { S.met = 1; log('看見小精靈'); say('', e.t, '別動，安靜等牠過來。'); return wait(); }
    let h = ''; S.idx[p.id] = (S.idx[p.id] || 0) + 1; if (e.open && !S.open.includes(e.open)) { S.open.push(e.open); h += `發現新地點：${place(e.open).name}。`; } if (e.mark) S.marks.push(e.mark); if (e.recipe && !S.recipes.includes(e.recipe)) { S.recipes.push(e.recipe); h += '圖鑑多了一則配方線索。'; } if (e.seed) { S.stock.seed = 1; h += '得到古老茶種。'; } if (e.dew) { gain('dew', e.dew); h += `得到古樹露珠 ${e.dew} 份。`; }
    S.seenEv = p.id; say('', e.t, h); log('事件', p.name); },
  scoop(id) { FX.play('pop'); S.cup[id]--; if (!S.cup[id]) delete S.cup[id]; S.res = null; },
  sink() { FX.play('whoosh'); S.cup = {}; S.res = null; say('', '', '倒掉了，重新來過。'); },
  cup() { if (S.res && !S.res.made) return say(...S.res.say); if (!full()) return say('', '', idsOf(S.cup).length ? '還沒倒滿。' : '按住罐子，把材料倒進杯子。'); const no = idsOf(S.cup).find(i => S.stock[i] < 1); if (no) return say('', '', `${MATS[no].name}用完了。`);
    idsOf(S.cup).forEach(i => { if (i !== 'dew') S.stock[i]--; }); taste('試作'); },
  make() { if (!full()) return say('', '', '倒滿的一杯，才能放上托盤。'); const c = costOf(S.cup), no = Object.keys(c).filter(i => S.stock[i] < c[i]); if (no.length) return say('', `做兩杯要${Object.entries(c).map(([i, n]) => `${MATS[i].name} ${n} 份`).join('、')}。`, no.map(i => MATS[i].name).join('、') + '不夠，再去採一點。');
    for (const i in c) S.stock[i] -= c[i]; const b = taste('正式製作'), s = S.res.s; let i = b.vers.findIndex(x => recipe(x.c) === recipe(S.cup)); if (i < 0) i = b.vers.push({ c: { ...S.cup }, s, n: S.res.way }) - 1; b.use = i; b.cups += 2; S.made++; S.res.made = 1; S.cup = {}; S.card.h = `做好 2 杯，手邊有 ${b.cups} 杯。`;
    if (S.cha && S.made % 4 === 0) { b.cups--; S.chaAt = 'lab'; const y = styleOf(S.res.v); S.eff = EFF[y]; S.card.m += `<br>你一轉身，少了一杯。茶茶${EFFT[y]}`; } },
  cha() { if (S.view === 'nest') return ACT.chat(); if (S.view === 'lab' && S.res && !S.res.made) return ACT.sniff(); if (S.view === 'star' && !S.cha) return; S.eff = null; say('', S.at ? pick(['茶茶拉拉你的袖子，指著前面。', '茶茶把一片葉子放在你頭上。']) : life(S.view)); },
  sniff() { const r = S.res; if (!r || r.made) return say('', '茶茶把鼻子湊過來，又縮回去。', '先喝一口，再請牠聞。'); const id = r.off?.[0], knows = r.cup.tea || r.cup[S.fav]; S.chaAt = 'lab';
    S.nudge = knows && id ? [id, r.off[1] > 0 ? 1 : -1] : null;
    say('', !knows ? '牠聞了聞，歪著頭看你。這種味道，牠也不熟。' : r.solo ? '牠聞了聞，然後在罐子前面走來走去，好像想找另一種來配。' : !r.off ? '牠聞了聞，把整杯抱走了。' : r.off[1] > 0 ? `牠聞了聞，把裝${MATS[id].name}的罐子推遠了一點。` : `牠聞了聞，把裝${MATS[id].name}的罐子往你這邊推了一點。`); log('請茶茶聞'); },
  fix() { if (S.fixed) return say('', '機器穩穩地轉著，冒出帶茶香的蒸氣。'); if (S.coins < REPAIR_COST) return say('', '機器咳了兩聲，沒有動。一杯只能放兩種材料。', `修理要 ${REPAIR_COST} 星幣。`); if (++S.taps < 3) return say('', ['', '敲一下。它抖了抖。', '再敲一下。燈閃了一下！'][S.taps], '再敲。');
    S.coins -= REPAIR_COST; S.fixed = 1; say('設備修好了', '機器冒出一團帶茶香的蒸氣，然後穩穩轉了起來。', '現在一杯可以放三種材料。'); log('修好研發設備'); },
  menu(k) { const i = S.menu.indexOf(k), b = entry(k); if (S.q) return; if (i >= 0) S.menu.splice(i, 1); else if (S.menu.length >= MENU_MAX) return say('', '', '吧台放滿了，先拿下一杯。'); else if (ver(b).s < 30) return say('', S.cha ? '茶茶擋在吧台前面，用力搖頭。' : '這杯還是別端出去比較好。'); else S.menu.push(k); say('', '', S.menu.length && !S.log.some(l => l[1] === '開店') ? '把牌子翻過來，就開門了。' : ''); log('換菜單', S.menu.map(x => entry(x).name).join('、') || '清空'); },
  sign() { if (S.q) return S.q.done ? ACT.next() : say('', '還有客人在等。'); if (!S.menu.length) return say('', '吧台上還沒有飲料。', S.book.some(b => b.vers.length) ? '先拖幾杯上來。' : '到研發室把滿滿的一杯放上托盤。');
    const m = S.menu.map(k => { const x = ver(entry(k)); return { v: mix(x.c), s: x.s }; }), g = whoComes(m, S.visits, S.lastG), n = 5 + S.menu.length + Math.floor(Math.random() * 3); let sum = 0;
    for (let i = 0; i < n; i++) { const b = entry(pick(S.menu)); b.sold++; sum += PRICE[tierOf(ver(b).s)]; } S.q = { g: g?.id, n, sum, fresh: 1 }; S.eff = null; log('開店', `${n} 杯 ${sum} 星幣${g ? '，' + g.name : ''}`); if (g) guestCard(); else close(); if (g) S.rain = Math.min(8, n); },
  give(k) { if (!S.q || S.q.done) return; const id = S.q.g, g = guest(id), b = entry(k), x = ver(b), n = S.visits[id] || 0, hit = matches(g, mix(x.c)), ok = hit && x.s >= 70, c = PRICE[tierOf(x.s)] * 2; S.lastG = id; b.sold++; S.coins += c; let h = `收入 ${c} 星幣。`; S.q.done = 1; S.q.ok = ok;
    if (!ok) { S.visits[id] ??= 0; say(g.name, hit ? `喝完「${esc(b.name)}」，想了一下。「是我喜歡的味道。如果再好喝一點，我會為它多繞一段路。」` : `慢慢喝完了「${esc(b.name)}」，禮貌地點點頭。`, h + (hit ? '調到「非常好喝」，也許會聽到更多故事。' : `好像更想喝${g.like}。`)); }
    else { S.visits[id] = n + 1; if (!b.fans.includes(id)) b.fans.push(id); if (g.open?.[n] && !S.open.includes(g.open[n])) { S.open.push(g.open[n]); h += `發現新地點：${place(g.open[n]).name}。`; } if (n === 2) h += `店裡多了${g.gift}。`; if (n === 2 && g.end) { S.end = 1; h += '導航儀收到一張新的星圖。'; }
      say(g.name, `喝下「${esc(b.name)}」，眼睛亮了起來。<br>` + g.say[n].replace('{d}', esc(b.name)), h); } log('接待', `${g.name} 喝 ${b.name}（${x.s} 分${ok ? '，喜歡' : ''}）`); },
  next() { if (S.view === 'shop' && S.q?.done) close(); },
  pet() { FX.play('chirp'); S.eff = 'sing'; say('', pick(['牠把頭往你手心頂了頂，葉子抖了兩下。', '牠裝作不在意，但沒有走開。', '牠抓住你的手指，不讓你停。'])); log('摸摸頭'); },
  ball() { if (!S.cha) return say('', '球滾到坐墊旁邊，停住了。'); S.eff = null; S.toss = 1; say('', pick(['你滾球過去，牠滾回來。就這樣玩了一下午。', '牠抱著球滾了一圈，頭上的葉子都歪了。', '牠把球藏到背後，假裝什麼都沒看到。'])); log('玩耍'); },
  chat() { S.eff = null; S.chats++; const T = TASTE(S.fav); log('聊天');
    if (S.know < 3 && S.chats % 2 === 1) { const t = T[S.know++]; return say('', t[1], `你發現：茶茶${t[0]}。`); }
    const L = ['「啾。」牠指指窗外，好像在問下次去哪。', '牠用葉子比了一個杯子的形狀。大概是渴了。'], f = S.book.find(b => b.love); if (f) L.push(`你問牠最喜歡哪一款。牠跑去翻圖鑑，停在「${esc(f.name)}」那一頁。`); if (S.idx.meadow > 1) L.push('牠把坐墊挪出一半，像在幫誰留位子。'); say('', pick(L)); },
  share(k) { const b = entry(k), x = ver(b), y = styleOf(mix(x.c)), n = likes(x.c, x.s, S.fav); if (!S.cha) return; b.cups--; S.eff = n > 1 ? EFF[y] : null; let h = ''; S.share[y]++;
    if (n === 3 && !b.love) { b.love = 1; h = `「${esc(b.name)}」成了茶茶的最愛。`; if (!S.best3) { S.best3 = 1; S.marks.push('leaf'); } } else if (S.share[y] === 3) { S.habit = y; h = '茶茶' + HABIT[y]; }
    say('', `你們一人一半，分著喝「${esc(b.name)}」。茶茶${LIKE[n]}${n > 1 ? '牠' + EFFT[y] : ''}`, h); log('分享飲料', `${b.name}（${['不喜歡', '還可以', '喜歡', '最愛'][n]}）`); },
  lamp() { $('dim').style.opacity = 1; setTimeout(() => { pass(); S.chaAt = 'nest'; S.eff = S.cha ? 'sleep' : null; say(`第 ${S.day} 天，${TIMES[S.time]}`, S.cha ? '醒來時，茶茶靠在你旁邊，也睡著了。' : '你躺了一下。船身輕輕搖著。'); log('休息'); draw(); $('dim').style.opacity = 0; }, RM ? 0 : 650); },
  treat(k) { const b = entry(k); if (S.met !== 2 || S.cha) return; if (!treats(b)) return say('', '牠聞了聞，退了半步。', '牠喜歡茶香。'); b.cups--; S.cha = 1; S.chaAt = 'home'; S.know = 1; S.idx.meadow = 1; S.eff = 'sing'; say('茶茶', `牠小心地喝了一口「${esc(b.name)}」，然後一口氣喝完，把空杯子抱在懷裡。你往回走，牠就跟在後面。`, '茶茶加入了移動飲料店。'); log('遇見茶茶'); },
  pour(k) { const b = entry(k); if (!offers(b)) return say('', '樹根動了一下，又靜了下來。', '古樹只喝超級好喝的飲料。'); const n = ver(b).s >= 95 ? 6 : 4; b.cups--; gain('dew', n); say('', `「${esc(b.name)}」慢慢滲進土裡。過了一會兒，最低的那根樹枝垂到你面前，葉尖掛著露珠。`, `得到古樹露珠 ${n} 份。`); log('請古樹喝', b.name); },
};
const shy = () => S.book.some(treats) ? '把有茶香的飲料拿到牠面前。' : '牠喜歡茶香。做一杯有星葉茶的飲料，帶來給牠吧。';
const guestCard = () => { const g = guest(S.q.g); if (S.q.done) return; say(g.name, (S.visits[S.q.g] !== undefined ? '又來了。' : '第一次走進你的店。') + g.want, '把一杯飲料端到客人面前。'); };
function close() { const q = S.q; S.coins += q.sum; S.pay = q.sum; pass(); S.q = null; S.eff = null; const avg = tierOf(S.menu.reduce((s, k) => s + ver(entry(k)).s, 0) / (S.menu.length || 1)), un = GUESTS.filter(g => S.visits[g.id] === undefined);
  say('打烊了', `賣出 ${q.n} 杯，收入 ${q.sum} 星幣。${S.cha ? pick(['茶茶端了兩杯，灑了一杯半。', '茶茶站在門口跟每個人揮手。', '茶茶向客人推薦了自己最喜歡的那款。']) : ''}`, ['有人喝完，默默把杯子推遠了一點。', '「嗯，解渴。」有位客人說。', '「不錯耶。」有位客人把杯子喝到見底。', '「這個可以再來一杯嗎？」', '有人站在門口，跟朋友形容了很久這是什麼味道。', '有位客人喝完沒說話，只是在窗邊坐到打烊。'][avg] + (un.length ? '聽說' + pick(un).rumor : '')); }
function taste(k) { const c = { ...S.cup }, j = judge(c, S.stock.seed), v = mix(c), key = kindOf(c); let b = entry(key), tag = '';
  if (!b) { S.book.unshift(b = { k: key, name: DRINKS[key].name, log: [], vers: [], ways: [], use: 0, cups: 0, sold: 0, fans: [] }); tag = '新飲料'; }
  const old = b.log.length ? best(b) : 0, prev = b.log.at(-1)?.s, same = b.log.findIndex(l => recipe(l.c) === recipe(c)); if (same < 0) b.log.push({ c, s: j.score }); if (b.log.length > 40) b.log.splice(b.log.findIndex(l => l.s < best(b)), 1);
  if (j.score >= 85 && !b.ways.includes(j.way)) { b.ways.push(j.way); tag = j.sp ? '特殊配方' : '新的風味路線'; } if (j.score >= 95 && old < 95) tag = '傳說級'; else if (!tag && prev !== undefined && j.score > old) tag = '最佳紀錄';
  const s = ['', hintOf(j, b.log.length), '']; S.res = { k: key, cup: c, v, s: j.score, way: j.score >= 85 ? j.name : '', off: j.off, solo: j.solo, tag, say: s, diff: prev === undefined || same >= 0 ? null : j.score - prev }; S.eff = null; S.nudge = null; S.popped = 1; clearTimeout(sip); FX.slosh(6); FX.play('clink'); const r = S.res; hush = RM ? 0 : 1; sip = setTimeout(() => { hush = 0; if (S.view !== 'lab' || S.res !== r) return; words(); cupNow(); FX.reveal(r.s); }, RM ? 0 : 750); if (S.cha) S.chaAt = 'lab'; log(k, `${b.name}：${recipe(c)}（${j.score} 分）`); say(...s); return b; }
// 草地:安靜等一下,牠才會靠近
let still, sip; function wait() { clearTimeout(still); if (S.at === 'meadow' && S.met === 1) still = setTimeout(() => { if (S.at !== 'meadow' || S.met !== 1) return; S.met = 2; say('', '你坐在草地上，什麼也沒做。過了一會兒，小精靈坐到離你三步遠的地方，盯著你的袖子聞。', shy()); draw(); }, 3500); }

// ---- 畫面 ----
let W, H, U, edit = 0;
const it = (x, y, html, cls = '', st = '') => `<div class="it ${cls}" style="left:${x};top:${y};${st}">${html}</div>`;
// 可以碰的東西。d:可拖的代號;drop:可以接東西
const hot = (id, label, inner, o = {}) => `<button id="${id}" aria-label="${esc(o.aria || label)}" ${o.a ? `data-a="${o.a}"` : ''} ${o.x !== undefined ? `data-x="${esc(o.x)}"` : ''} ${o.d ? `data-d="${esc(o.d)}"` : ''} ${o.drop ? `data-drop="${o.drop}"` : ''} class="${o.c || ''}" style="${o.w ? `width:${o.w}px;` : ''}${o.st || ''}" ${o.off ? 'disabled' : ''}>${inner}${label && !o.quiet ? `<small>${label}</small>` : ''}</button>`;
const cha = (x, y, h, o = {}) => it(x, y, hot('cha', '茶茶', chaSvg(S.eff, h), { a: 'cha', quiet: 1, ...o }), S.come ? 'come' : '');
const cups = (list, a, o = {}) => list.map(b => `<button id="cup-${b.k}" class="cup" data-a="${a}" data-x="${b.k}" data-d="${a}:${b.k}" ${o.off?.(b) ? 'disabled' : ''} style="width:${92 * U}px"><span style="display:block;width:${o.n ? 54 * U : 72 * U}px;margin:auto">${cupSvg(ver(b).c, 1)}</span>${esc(b.name)}<em>${ver(b).s} 分${o.n ? `・${b.cups} 杯` : ''}</em></button>`).join('');
const carry = f => { const l = S.book.filter(b => b.cups > 0); return l.length ? `<div class="shelf" style="bottom:${14 * U}px">${cups(l, f, { n: 1 })}</div>` : ''; };
// 沒有室內圖時,用木牆加圓窗;窗外是這個風格的世界
function room(id, benchTop) {
  const p = pic('room-' + id), w = styleOfLook().wall, r = 150 * U;
  return (p ? `<div class="bg" style="inset:0;background:url(${p[0]}) 50% 40%/cover"></div>` : `<div class="wall" style="--w1:${w[0]};--w2:${w[1]}"></div><div class="win" style="width:${r}px;height:${r}px;left:calc(50% + ${id === 'lab' ? -170 : -r / 2 / U}*var(--u));top:${(id === 'nest' ? .3 : .26) * H}px;background-image:url(${pic('world')[0]});background-position:${{ lab: '15% 20%', shop: '75% 40%', nest: '50% 30%' }[id]}"></div><div class="lampglow"></div>`)
    + (S.time === 2 ? '<div class="shade"></div>' : '') + (benchTop ? bench(benchTop) : '');
}
const bench = y => { const b = pic('bench'); return `<div class="bench" style="top:${y}px;${b ? `background:url(${b[0]}) 50% 0/cover;border:0` : ''}"></div>`; };
// 研發室裡茶茶站在吧台後面。表情圖只有半身,要墊高一點
const LABCHA = 172, behind = () => `bottom:${S.eff && POSE_OF[S.eff] && pic('chacha-' + POSE_OF[S.eff]) ? 40 * U : 0}px`;
// 直式螢幕上下多出來的地方,用圖的最上緣與最下緣拉開來補
const around = u => ['top', 'bottom'].map(e => `<div class="fill" style="${e}:-40px;background-image:url(${u});background-position:20% ${e === 'top' ? 0 : 100}%"></div>`).join('');
const SCENE = {
  home() { const p = pic('ship'), k = p[1] / p[2], ih = Math.min(Math.max(H, W / k), W * .87), iw = ih * k, L = clamp(W / 2 - styleOfLook().shipCenter * iw, W - iw, 0), T = (H - ih) * .42, at = id => { const [x, y] = spotAt('ship', id); return [L + x * iw + 'px', T + y * ih + 'px']; };
    const s = (id, n) => it(...at(id), hot('go-' + id, n, '', { a: 'go', x: id, c: 'spot' })), bg = `${around(p[0])}<div class="bg ${ih < H ? 'fade' : ''}" style="background-image:url(${p[0]});width:${iw}px;height:${ih}px;left:${L}px;top:${T}px"></div>${S.time === 2 ? '<div class="shade"></div>' : ''}`;
    view = { scene: 'ship', L, T, iw, ih };
    if (!S.nav && !edit) return bg + `<svg class="wire"><path id="wire" fill="none" stroke="#4a2a2e" stroke-width="12" stroke-linecap="round"/><path id="wire2" fill="none" stroke="#ffd27a" stroke-width="6" stroke-linecap="round"/></svg>` + it(W / 2 + 90 * U + 'px', H * .72 + 'px', hot('socket', '插座', `<svg viewBox="0 0 80 80"><rect x="6" y="6" width="68" height="68" rx="18" fill="#c98a55" ${INK}/><circle cx="40" cy="40" r="17" fill="#4a2a2e"/><path d="M62 4l8-10M72 14l12-4" stroke="#ffe28a" stroke-width="5" stroke-linecap="round" class="a-blink"/></svg>`, { w: 80 * U, drop: 'plug', a: 'nav', quiet: 1 })) + it(W / 2 - 70 * U + 'px', H * .72 + 'px', hot('plug', '線頭', `<svg viewBox="0 0 80 80"><rect x="16" y="22" width="40" height="36" rx="9" fill="#e8697a" ${INK}/><path d="M56 31h14M56 49h14" ${INK}/></svg>`, { w: 76 * U, d: 'plug:1', a: 'nav', quiet: 1, c: 'want' }));
    const w = pic('world')[0], [dx, dy] = at('deck');
    return bg + s('lab', '研發室') + s('shop', '店面') + s('nest', '茶茶的窩') + it(W - 74 + 'px', Math.max(170, T + ih * .04 + 60) + 'px', hot('go-star', '茶香星球', '', { a: 'go', x: 'star', c: 'planet', st: `background-image:url(${w})` })) + (edit || (S.cha && S.chaAt === 'home') ? it(dx, dy, hot('cha', '茶茶', chaSvg(S.eff, clamp(ih * .16, 62, 130)), { a: 'cha', quiet: 1, c: 'deck' })) : ''); },
  star() { return S.at ? SCENE.place() : SCENE.map(); },
  map() { const p = pic('world'), k = p[1] / p[2], ih = Math.min(H, Math.max(W * 1.3, W / k)), iw = Math.max(W, ih * k), T = (H - ih) * .55; view = { scene: 'world', L: 0, T, iw, ih };
    return `<div style="position:absolute;width:${iw}px;height:100%;overflow:hidden">${around(p[0])}<div class="bg ${ih < H ? 'fade' : ''}" style="background-image:url(${p[0]});width:${iw}px;height:${ih}px;top:${T}px"></div>${S.time === 2 ? '<div class="shade"></div>' : ''}${PLACES.filter(p => edit || S.open.includes(p.id)).map(p => { const [x, y] = spotAt('world', p.id); return it(clamp(x * iw, 50, iw - 50) + 'px', T + y * ih + 'px', hot('at-' + p.id, p.name, '', { a: 'place', x: p.id, c: 'spot ' + (nextEv(p) ? 'new' : '') })); }).join('')}</div>`; },
  place() { const id = S.at, own = pic('place-' + id), [x, y, z0] = own ? [50, 50, 1] : CROP[id], z = W < H ? 1 + (z0 - 1) * .25 : z0, src = (own || pic('world'))[0], p = place(id), ev = nextEv(p) && S.seenEv !== id, n = p.mat ? grown(p) : 0, pet = id === 'meadow' && !S.cha;
    const bag = id === 'old' && S.stock.dew !== undefined ? 'pour' : pet && S.met === 2 ? 'treat' : '';
    return `<div class="bg" style="inset:0;background-size:cover;background-image:url(${src});background-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%;${id === 'cave' && !own ? 'filter:brightness(.5) saturate(.8)' : ''}"></div><div style="position:absolute;inset:45% 0 0;background:linear-gradient(#1a123600,#1a123699);pointer-events:none"></div>${S.time === 2 ? '<div class="shade"></div>' : ''}<div class="col">`
      + (S.cha ? cha('24%', H * .8 + 'px', 170 * U) : pet && S.met ? cha('64%', H * (S.met === 1 ? .6 : .72) + 'px', (S.met === 1 ? 90 : 150) * U, { drop: 'treat' }) : '')
      + (id === 'old' && bag ? it('62%', H * .66 + 'px', hot('root', '樹根', '', { c: 'spot', drop: 'pour', aria: '古樹的樹根' })) : '')
      + Array.from({ length: n }, (_, i) => it([44, 60, 76, 88, 52, 68, 82, 40, 92, 58][i] + '%', H * [.64, .59, .66, .58, .74, .77, .75, .84, .84, .86][i] + 'px', hot('pick-' + i, MATS[p.mat].name, art('mat-' + p.mat, () => matSvg(p.mat)), { a: 'pick', x: i, c: 'plant', w: 54 * U, quiet: 1, st: `touch-action:none` }))).join('')
      + (ev ? it('50%', H * .47 + 'px', hot('ev', id === 'meadow' && !S.met ? '草叢在動' : '那是什麼？', '', { a: 'look', c: 'spot new' })) : '') + '</div>'
      + (bag ? carry(bag) : `<div class="basket" id="basket">${BREW.filter(i => S.stock[i] !== undefined).map(i => `<span>${art('mat-' + i, () => matSvg(i))}${S.stock[i]}</span>`).join('')}</div>`); },
  lab() { const top = H * .6, own = BREW.filter(i => S.stock[i] !== undefined), wj = Math.min(112 * U, W / (Math.max(own.length, 3) + .7));
    return room('lab') + '<div id="gloom"></div>' + (S.cha && S.chaAt === 'lab' ? '<div class="col">' + cha('17%', top + 66 * U + 'px', LABCHA * U, { drop: 'sniff', st: behind() }) + '</div>' : '') + bench(top) + '<div class="col">' + it(CX + '%', top - 70 * U + 'px', '<div id="rays"></div>') + it('87%', top + 4 + 'px', hot('fix', S.fixed ? '研發設備' : '故障的設備', art(S.fixed ? 'machine-fixed' : 'machine-broken', () => machineSvg(S.fixed)), { a: 'fix', w: 88 * U, quiet: 1 }))
      + it('84%', top + 46 * U + 'px', hot('tray', '端上托盤', art('tray', () => traySvg), { a: 'make', drop: 'make', w: 124 * U, aria: '托盤：正式製作' })) + it('12%', top + 72 * U + 'px', hot('sink', '倒掉', art('sink', () => sinkSvg), { a: 'sink', drop: 'sink', w: 66 * U }))
      + it(CX + '%', top + 22 * U + 'px', '<div id="cupbox"></div>') + '<div id="spoons"></div><div id="popbox"></div>'
      + (own.length ? own : ['tea', 'berry']).map((i, n, a) => it(50 + (n - (a.length - 1) / 2) * Math.min(30, 94 / a.length) + '%', H - 62 * U + 'px', hot('jar-' + i, `${MATS[i].name}<br><span id="n-${i}">${S.stock[i] || 0}</span> 份`, art('jar-' + i, () => jarSvg(i, S.stock[i] || 0)), { c: 'jar', w: wj, x: i, off: !(S.stock[i] > 0), aria: `按住倒${MATS[i].name}` }), '', S.nudge?.[0] === i ? `transform:translateY(${S.nudge[1] * 16 * U}px)` : '')).join('') + '</div>'; },
  shop() { const top = H * .57, q = S.q, L = S.book.filter(b => b.vers.length), gifts = GUESTS.filter(g => S.visits[g.id] > 2), g = q && guest(q.g);
    return room('shop', top) + `<div class="col">${gifts.length ? `<svg viewBox="0 0 800 330" style="position:absolute;top:${H * .22}px" aria-hidden="true">${gifts.map(g => GIFT_ART[g.id]).join('')}</svg>` : ''}`
      + (g ? it('54%', top + 6 + 'px', hot('guest', g.name, art('guest-' + g.id, () => `<svg viewBox="0 0 160 170">${GUEST_ART[g.id]}</svg>`), { a: 'next', drop: 'give', w: 178 * U, quiet: 1 }), q.fresh ? 'come' : '') : '')
      + (S.cha && S.chaAt === 'shop' ? cha('16%', top + 14 * U + 'px', 138 * U) : '') + it('86%', top - 58 * U + 'px', hot('sign', q ? '營業中的牌子' : '翻牌子開門', signSvg(q), { a: 'sign', w: 104 * U, quiet: 1, c: S.menu.length && !q ? 'want' : '' }))
      + [0, 1, 2].map(i => { const b = S.menu[i] && entry(S.menu[i]), x = 23 + i * 27 + '%', y = top + 46 * U + 'px'; return it(x, y, `<div class="coaster" data-drop="menu" style="width:${92 * U}px;height:${28 * U}px"></div>`) + (b ? it(x, top + 58 * U + 'px', `<button id="on-${b.k}" class="cup" data-a="${q ? 'give' : 'menu'}" data-x="${b.k}" data-d="${q ? 'give' : 'off'}:${b.k}" style="width:${104 * U}px;touch-action:none;translate:-50% ${34 * U}px"><span style="display:block;width:${76 * U}px;margin:auto">${cupSvg(ver(b).c, 1)}</span>${esc(b.name)}</button>`) : ''); }).join('') + '</div>'
      + `<div class="ledge" style="bottom:${2 * U}px"></div><div class="shelf" data-drop="off" style="bottom:${18 * U}px;min-height:${120 * U}px">${q ? '' : cups(L.filter(b => !S.menu.includes(b.k)), 'menu')}</div>`; },
  nest() { const y = H * .74, L = S.book.filter(b => b.cups > 0); return room('nest') + `<div class="rug" style="top:${y - 4 * U}px;width:min(86%,${430 * U}px);height:${96 * U}px"></div><div class="col">`
      + it('13%', y - 14 * U + 'px', hot('lamp', '關燈休息', art('lamp', () => lampSvg), { a: 'lamp', w: 78 * U })) + it('86%', y + 26 * U + 'px', hot('ball', '玩具球', art('ball', () => ballSvg), { a: 'ball', d: 'ball:1', w: 60 * U, quiet: 1 }))
      + (S.cha ? cha('50%', y + 16 * U + 'px', 250 * U, { drop: 'share ball' }) : '') + `</div>${L.length ? carry('share') : ''}`; },
};
let view = {};
const CW = 146, CX = 45; let hush = 0; // hush:喝了一口,還沒公布結果
// 杯子的寬與水平位置(%)
// 研發室裡會跟著倒而變動的部分
function cupNow(k) {
  if (S.view !== 'lab') return; const top = H * .6, w = CW * U, ids = idsOf(S.cup), r = S.res, f = full(), wasF = document.activeElement?.id;
  const gc = FX.cup; $('cupbox').innerHTML = hot('cup', f && !r ? '喝喝看' : '', gc ? '' : cupSvg(S.cup, f), { a: 'cup', w, d: f ? 'cup:1' : '', c: f && !r ? 'want' : '', aria: f ? '杯子：喝喝看' : '杯子' });
  if (gc) $('cup').prepend(gc); const ch = w * 222 / 170, base = top + 22 * U - (gc ? 17 * U : ch * (10 / 222)), tall = gc ? 128 * U : ch * 138 / 222; let y = 0; const row = {};
  ids.forEach(i => { const h = S.cup[i] / PARTS * tall; row[i] = base - y - h / 2; y += h; }); let last = 1e9; // 標籤不要疊在一起
  $('spoons').innerHTML = ids.map(i => { const yy = last = Math.min(row[i], last - 46); return `<div class="it" style="left:calc(${CX}% + ${w / 2 + 2}px);top:${yy}px"><button id="sc-${i}" class="spoon" style="translate:0 50%!important" data-a="scoop" data-x="${i}" aria-label="舀掉一匙${MATS[i].name}"><svg viewBox="0 0 40 40"><path d="M24 20L36 6" stroke="#4a2a2e" stroke-width="9" stroke-linecap="round"/><path d="M24 20L36 6" stroke="#e6b27a" stroke-width="4" stroke-linecap="round"/><ellipse cx="16" cy="27" rx="12" ry="9" transform="rotate(-45 16 27)" fill="${MATS[i].color}" stroke="#4a2a2e" stroke-width="3"/></svg>${pct(S.cup[i])}</button></div>`; }).join('');
  const legend = r && !hush && !r.made && r.s >= 95; $('rays').className = $('gloom').className = legend ? 'on' : ''; if (hush) return $('popbox').innerHTML = '';
  $('popbox').innerHTML = r ? `<div class="it" style="left:80%;top:${top - 158 * U}px"><div id="pop" style="${S.popped ? '' : 'animation:none'}"><b>${r.s}</b>${tierName(r.s)}<br>${r.tag && r.tag !== tierName(r.s) ? `<i>${r.tag}</i>` : r.diff ? `<small>${r.diff > 0 ? '多' : '少'} ${Math.abs(r.diff)} 分</small>` : ''}</div></div>` : ''; S.popped = 0;
  if (wasF && document.activeElement?.id !== wasF) $(wasF)?.focus({ preventScroll: true });
}
function save() { S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} window.claude?.hot?.snapshot?.(() => S); }
function words() { const c = hush ? { t: '', m: '', h: '喝了一口……' } : S.card, on = !!(S.q?.done && S.view === 'shop'); $('say').className = on ? 'next' : ''; $('say').innerHTML = edit || !(c.t || c.m || c.h) ? '' : (c.t ? `<h2>${c.t}</h2>` : '') + (c.m ? `<p>${c.m}</p>` : '') + (c.h ? `<small>${c.h}</small>` : ''); }
let scrolled = 0, where = '';
function draw() {
  W = innerWidth; H = innerHeight; U = Math.min(1.25, W / 390, H / 740); document.documentElement.style.setProperty('--u', U + 'px'); const w = $('world'), f = document.activeElement?.id, map = S.view === 'star' && !S.at, now = S.view + S.at; if (where === 'starnull') scrolled = w.scrollLeft;
  document.body.className = (S.view === 'home' ? 'isHome' : '') + (edit ? ' edit' : ''); w.className = map ? 'pan' : ''; const sh = document.querySelector('.shelf')?.scrollLeft; w.innerHTML = SCENE[S.view](); w.scrollLeft = map ? where === now || scrolled ? scrolled : (w.scrollWidth - W) * .12 : 0; if (where === now && sh) { const s = document.querySelector('.shelf'); if (s) s.scrollLeft = sh; } where = now;
  $('hud').innerHTML = edit ? '<h2>拖動發光點，放到對的位置</h2>' : (S.view === 'home' ? '<h1>飲料精靈<small>Stellar Sips</small></h1>' : `<button id="back" aria-label="回去"><svg viewBox="0 0 30 30"><path d="M18 6l-9 9 9 9" fill="none" stroke="#4a2a2e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${S.at ? place(S.at).name : VIEWS[S.view]}</h2>`) + `<span>第 ${S.day} 天${TIMES[S.time]}<br>${S.coins} 星幣</span>${W >= 480 ? `<button id="snd" aria-label="${FX.quiet ? '打開聲音' : '關掉聲音'}">${sndSvg(FX.quiet)}</button>` : ''}<button id="bookb" aria-label="打開圖鑑">${bookSvg}</button><button id="look" aria-label="換美術風格，現在是${styleOfLook().name}" style="background-image:url(${pic('ship')[0]})"></button>`;
  let done = $('done'); if (edit && !done) { done = document.createElement('button'); done.id = 'done'; done.className = 'done'; done.textContent = '放好了'; document.body.append(done); } else if (!edit) done?.remove();
  words(); cupNow(); if (S.view === 'home' && !S.nav) wire(); S.come = 0; if (S.q) S.q.fresh = 0;
  if (S.pay) { FX.play('coin'); FX.burst(W / 2, H * .5, 30); rise(`+${S.pay} 星幣`, W / 2, H * .5); S.pay = 0; } if (S.rain) { const n = S.rain; S.rain = 0; for (let i = 0; i < n; i++) setTimeout(() => rise('+1 杯', W * (.2 + .6 * Math.random()), H * .55), i * 130); }
  if (S.toss) { S.toss = 0; if (!RM) $('ball')?.animate([{ transform: 'none' }, { transform: `translate(${-W * .3}px,-90px) rotate(-300deg)`, offset: .45 }, { transform: `translate(${-W * .3}px,-20px) rotate(-360deg)`, offset: .6 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }); }
  if (f && document.activeElement?.id !== f) $(f)?.focus({ preventScroll: true }); save();
}
function rise(t, x, y) { const e = document.createElement('div'); e.className = 'float'; e.textContent = t; e.style.cssText = `left:${x}px;top:${y}px`; document.body.append(e); setTimeout(() => e.remove(), 1100); }
function wire(x, y) { const a = W / 2 - 70 * U, b = H * .72 - 38 * U; x ??= a; y ??= b; for (const i of ['wire', 'wire2']) $(i)?.setAttribute('d', `M-10 ${b + 60}Q${x / 2} ${Math.max(y, b) + 90} ${x - 20 * U} ${y}`); }

// ---- 手:點、按住、拖 ----
let hand = null, muted = 0;
const act = (a, x) => { ACT[a](x); draw(); };
addEventListener('pointerdown', e => {
  if (hand || e.button) return; if (S.at === 'meadow' && S.met === 1 && !e.target.closest('#hud')) { say('', '草叢沙沙響，牠縮了回去。', '別動，安靜等牠過來。'); words(); wait(); }
  const b = e.target.closest('button'), x = e.clientX, y = e.clientY;
  if (edit) { const p = e.target.closest('.spot,.deck'); if (p) hand = { t: 'edit', id: e.pointerId, el: p.parentElement, key: p.dataset.a === 'cha' ? 'deck' : p.dataset.x }; return; }
  if (b?.classList.contains('jar')) { e.preventDefault(); return pourOn(b.dataset.x, e.pointerId); }
  if (b?.classList.contains('plant')) { hand = { t: 'pick', id: e.pointerId, got: 1 }; pluck(b); return; }
  if (b?.id === 'cha' && S.view === 'nest') { hand = { t: 'pet', id: e.pointerId, x, y, d: 0 }; return; }
  if (b?.dataset.d) { hand = { t: 'drag', id: e.pointerId, x, y, b, d: b.dataset.d.split(':') }; return; }
  if (S.view === 'star' && !S.at && e.pointerType === 'mouse') hand = { t: 'pan', id: e.pointerId, x, s: $('world').scrollLeft };
  else if (S.at && place(S.at).mat && !b) hand = { t: 'pick', id: e.pointerId };
});
addEventListener('pointermove', e => { const h = hand; if (!h || h.id !== e.pointerId) return; const x = e.clientX, y = e.clientY;
  if (h.t === 'pick') { const b = document.elementFromPoint(x, y)?.closest('.plant'); if (b) { pluck(b); h.got = 1; } }
  else if (h.t === 'pan') { const d = x - h.x; if (Math.abs(d) > 6) muted = 1; $('world').scrollLeft = h.s - d; }
  else if (h.t === 'edit') { const s = x + $('world').scrollLeft, fx = clamp((s - view.L) / view.iw, 0, 1), fy = clamp((y - view.T) / view.ih, 0, 1); (((S.spots[S.look] ??= {})[view.scene]) ??= {})[h.key] = [+fx.toFixed(3), +fy.toFixed(3)]; h.el.style.left = view.L + fx * view.iw + 'px'; h.el.style.top = view.T + fy * view.ih + 'px'; }
  else if (h.t === 'pet') { h.d += Math.hypot(x - h.x, y - h.y); h.x = x; h.y = y; if (h.d > 40) muted = 1; if (h.d - (h.last || 0) > 55) { h.last = h.d; FX.play('pop'); FX.spray(3, { x, y: y - 20, w: 20, c: '#ff8fa3', k: 'heart', a: 4.2, b: 5.2, v0: 50, v1: 130, g: -30, r0: 7, r1: 14, l0: .7, l1: 1.3 }); } }
  else if (h.t === 'drag') { const dx = x - h.x, dy = y - h.y; if (!h.g) { if (Math.hypot(dx, dy) < 9) return; muted = 1; const i0 = h.b.querySelector('canvas,svg,img'), r = i0.getBoundingClientRect(); h.g = document.createElement('div'); h.g.id = 'ghost'; h.g.style.width = r.width * 1.08 + 'px'; h.g.innerHTML = i0.tagName === 'CANVAS' ? `<img src="${i0.toDataURL()}" alt="">` : i0.outerHTML; document.body.append(h.g); h.b.style.opacity = .25; }
    h.g.style.left = x + 'px'; h.g.style.top = y + 'px'; if (h.d[0] === 'plug') wire(x, y); const z = zone(x, y, h.d[0]); if (z !== h.z) { h.z?.classList.remove('over'); z?.classList.add('over'); h.z = z; } }
});
const TAKES = { cup: ['sniff', 'make', 'sink'], menu: ['menu'], off: ['off'], give: ['give'], share: ['share'], ball: ['ball'], treat: ['treat'], pour: ['pour'], plug: ['plug'] };
// 手指放開的地方,找最近、接得住的東西(放寬 40px)
function zone(x, y, k) { let hit = null, d0 = 40; for (const z of document.querySelectorAll('[data-drop]')) { if (!z.dataset.drop.split(' ').some(t => TAKES[k].includes(t))) continue; const r = z.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < d0) { d0 = d; hit = z; } } return hit; }
function up(e) { const h = hand; if (!h || h.id !== e.pointerId) return; hand = null; const cancel = e.type === 'pointercancel'; setTimeout(() => muted = 0, 0);
  if (h.t === 'pour') return pourOff(); if (h.t === 'edit') return save(); if (h.t === 'pick') return h.got ? draw() : undefined;
  if (h.t === 'pet' && h.d > 160) return act('pet'); if (h.t !== 'drag' || !h.g) return; h.g.remove(); h.b.style.opacity = ''; h.z?.classList.remove('over');
  const z = !cancel && zone(e.clientX, e.clientY, h.d[0]); if (!z) { if (h.d[0] === 'plug') wire(); return; }
  if (h.d[0] === 'cup') act(z.dataset.drop); else if (h.d[0] === 'plug') act('nav'); else if (h.d[0] === 'ball') act('ball'); else act(h.d[0] === 'off' ? 'menu' : h.d[0], h.d[1]); }
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', e => { if (e.target.closest('#world')) e.preventDefault(); });
// 倒:按住罐子,每一下 5%
let flow;
function pourOne(i) { const ids = idsOf(S.cup); if (full()) { say('', '', '滿了。點杯子喝喝看，或用湯匙舀掉一點。'); return 0; } if (!S.cup[i] && ids.length >= kindsMax()) { say('', '', S.fixed ? '一杯最多三種材料。' : '設備故障，一杯只能放兩種材料。'); return 0; } if (S.cup[i] >= PARTS) return 0; S.cup[i] = (S.cup[i] || 0) + 1; S.res = null; S.nudge = null; if (S.eff) { S.eff = null; if ($('cha')) { $('cha').innerHTML = chaSvg(null, LABCHA * U); $('cha').style.bottom = 0; }; } hush = 0; clearTimeout(sip); say('', ''); return 1; }
function pourOn(i, id) { hand = { t: 'pour', id, i }; const jar = $('jar-' + i), w = jar.offsetWidth, top = H * .6, cx = $('cup').getBoundingClientRect().left + $('cup').offsetWidth / 2, col = document.querySelector('.col'), ox = col.getBoundingClientRect().left, ch = CW * U * 222 / 170, jr = jar.getBoundingClientRect(); FX.play('clink');
  const go = () => { const ok = pourOne(i); words(); cupNow(); if (!ok) return stop(); if (!$('pour')) { jar.classList.add('held'); col.insertAdjacentHTML('beforeend', `<div id="pour" style="width:${w}px;left:${cx - ox - 16 * U}px;top:${top - ch - 62 * U}px">${art('jar-' + i, () => jarSvg(i, S.stock[i]))}</div>`); const p = $('pour'), pr = p.getBoundingClientRect(); if (!RM) p.animate([{ transform: `translate(${jr.left - pr.left}px,${jr.top - pr.top}px)` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.3,.6,.4,1)' }); } if (full()) stop(); };
  const stop = () => { clearInterval(flow); $('pour')?.remove(); jar.classList.remove('held'); }; hand.stop = stop; clearInterval(flow); go(); if (!full()) flow = setInterval(go, 170); }
function pourOff() { clearInterval(flow); $('pour')?.remove(); document.querySelector('.held')?.classList.remove('held'); save(); }
// 採:一次一份,飛進籃子
function pluck(b) { if (b.dataset.gone) return; const p = place(S.at), n = grown(p); if (!n) return; b.dataset.gone = 1; const [bx, by] = FX.mid(b); FX.play('pop'); FX.burst(bx, by, 7, MATS[p.mat].color); if (!S.stock[p.mat] && S.stock[p.mat] !== 0) S.stock[p.mat] = 0; gain(p.mat, 1); S.cut[p.id] = Date.now() - (n - 1) * MATS[p.mat].rate * 1000;
  if (S.picked !== p.id + S.steps) { S.picked = p.id + S.steps; log('採集', p.name); } const r = b.getBoundingClientRect(), t = $('basket')?.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.innerHTML = b.querySelector('svg,img').outerHTML; f.style.cssText = `left:${r.left}px;top:${r.top}px`; document.body.append(f); b.style.visibility = 'hidden'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${(t?.right || W) - r.right - 20}px,${(t?.top || H) - r.top}px) scale(.6)`; f.style.opacity = .2; })); setTimeout(() => f.remove(), 600);
  const B = $('basket'); if (B) B.innerHTML = BREW.filter(i => S.stock[i] !== undefined).map(i => `<span>${art('mat-' + i, () => matSvg(i))}${S.stock[i]}</span>`).join(''); }
addEventListener('click', e => { if (muted) { muted = 0; e.preventDefault(); return; } const b = e.target.closest('button'); if (S.q?.done && e.target.closest('#say')) return act('next'); if (!b) return;
  if (b.id === 'done') { edit = 0; return draw(); } if (edit) return;
  if (b.id === 'bookb') return openBook(); if (b.id === 'look') { const k = Object.keys(ART.styles); S.look = k[(k.indexOf(S.look) + 1) % k.length]; log('換風格', styleOfLook().name); draw(); return rise(styleOfLook().name, W / 2, H * .4); }
  if (b.id === 'back') { const v = S.at ? 'star' : 'home'; S.at = null; act('go', v); return FX.arrive(); }
  if (b.classList.contains('plant')) { if (e.detail === 0) { pluck(b); draw(); } return; }
  if (b.classList.contains('jar')) { if (e.detail === 0) { pourOne(b.dataset.x); words(); cupNow(); save(); } return; }
  if (/^(go|at)-/.test(b.id)) return FX.enter(b, () => act(b.dataset.a, b.dataset.x));
  if (b.id === 'snd') { FX.mute(); return draw(); }
  if (b.id === 'cha') { FX.play('chirp'); act(b.dataset.a); return FX.hop($('cha'), 18); }
  if (b.closest('#world') && b.dataset.a) act(b.dataset.a, b.dataset.x); });

// ---- 圖鑑與換圖 ----
let page = null, armed = 0;
const P = {
  list: () => `<h2>飲料圖鑑</h2><div class="vers"><button data-snd="1">聲音：${FX.quiet ? '關' : '開'}</button></div>${S.book.length ? `<div class="grid">${S.book.map(b => `<button data-p="drink" data-k="${b.k}">${cupSvg(ver(b)?.c || b.log.at(-1).c, 1)}${esc(b.name)}<em>${best(b)} 分${b.love ? '・茶茶最愛' : ''}</em></button>`).join('')}</div>` : '<p>第一頁還是空白的。</p>'}
    ${S.recipes.length ? `<h3>配方線索</h3>${Object.entries(DRINKS).flatMap(([k, D]) => (D.ways || []).map((w, i) => [k, w, i])).filter(([, w]) => S.recipes.includes(w.sp)).map(([k, w, i]) => `<p>${w.hint}${entry(k)?.ways.includes(i) ? `（已調出「${w.n}」）` : ''}</p>`).join('')}` : ''}
    ${S.cha ? `<h3>你認識的茶茶</h3>${TASTE(S.fav).slice(0, S.know).map(t => `<p>${t[0]}</p>`).join('')}` : ''}
    ${Object.keys(S.stock).length ? `<h3>材料</h3>${Object.entries(MATS).filter(([i]) => S.stock[i] !== undefined).map(([i, m]) => `<div class="mats">${MAT_ART[i] ? art('mat-' + i, () => matSvg(i)) : '<span></span>'}<span>${m.name}，${S.stock[i]} 份。${m.note}。</span></div>`).join('')}` : ''}
    ${Object.keys(S.visits).length ? `<h3>認識的常客</h3>${GUESTS.filter(g => S.visits[g.id] !== undefined).map(g => `<p>${g.name}：喜歡${g.like}</p>`).join('')}` : ''}
    <h3>製作中</h3><div class="vers"><button data-p="art">換圖</button><button data-p="log">試玩紀錄</button></div>`,
  drink: k => { const b = entry(k), D = DRINKS[k], v = mix(ver(b)?.c || b.log.at(-1).c), left = D.ways ? D.ways.length - b.ways.length : 0; return `<div class="vers"><button data-p="list">回到圖鑑</button></div><input aria-label="飲料名稱" maxlength="14" value="${esc(b.name)}" id="name"><p>最高 ${best(b)} 分，${tierName(best(b))}。${b.ways.length ? '找到的路線：' + b.ways.map(w => D.ways[w].n).join('、') + '。' : ''}${D.solo ? '' : left ? '好像還有別的好喝方式。' : '這款飲料的路線都找到了。'}${b.fans.length ? '喜歡它的常客：' + b.fans.map(f => guest(f).name).join('、') + '。' : ''}</p>
    <div class="flav">${v.map((x, i) => `${FLAVORS[i]}<i style="width:${Math.max(4, x * 10)}%;background:${HUE[i]}"></i>`).join('')}</div><h3>研發日誌</h3><p>點一杯，就照那次的比例重新倒好。</p><div class="diary">${b.log.map((l, i) => `<button data-load="${i}" class="${l.s === best(b) ? 'top' : ''}" aria-label="第 ${i + 1} 杯，${l.s} 分，${recipe(l.c)}">${l.s}<i style="height:${Math.max(4, l.s)}px"></i></button>`).join('')}</div>
    ${b.vers.length > 1 ? `<h3>端上吧台的版本</h3><div class="vers">${b.vers.map((x, i) => `<button data-ver="${i}" class="${i === b.use ? 'on' : ''}" ${b.cups ? 'disabled' : ''}>${x.n || recipe(x.c)}，${x.s} 分</button>`).join('')}</div>${b.cups ? '<p>手邊的杯子用完後，可以換版本。</p>' : ''}` : ''}`; },
  art: () => `<div class="vers"><button data-p="list">回到圖鑑</button></div><h2>換圖：${styleOfLook().name}</h2><p>點一格選一張圖，馬上套進遊戲。只存在這個瀏覽器，不會傳出去。虛線格目前是程式畫的暫時圖。</p><div class="vers"><button data-edit="home">調整飲料店的發光點</button><button data-edit="star">調整星球的發光點</button><button data-spots="1">複製發光點位置</button></div><p id="artmsg" role="status"></p><div class="slots">${SLOTS.map(s => { const p = pic(s.id), mine = MINE[S.look + '/' + s.id]; return `<div><label><input type="file" accept="image/*" data-slot="${s.id}"><span class="${p ? '' : 'none'}">${p ? `<img src="${p[0]}" alt="" loading="lazy">` : '還沒有圖'}</span>${s.name}<small>${s.size}${s.cut ? '，去背 PNG' : ''}</small><small>${s.id}</small></label>${mine ? `<button class="undo" data-undo="${s.id}">換回原本的</button>` : ''}</div>`; }).join('')}</div>`,
  log: () => `<div class="vers"><button data-p="list">回到圖鑑</button></div><h2>試玩紀錄</h2><p>只存在這個瀏覽器，不會自動傳出去。</p><div class="vers"><button data-copy="1">複製紀錄</button><button data-reset="1">清除全部，重新開始</button></div><pre id="log">${esc(report())}</pre>`,
};
function report() { const c = k => S.log.filter(l => l[1] === k).length, m = t => ((t - S.start) / 60000).toFixed(1);
  return [`第五版（風格：${styleOfLook().name}）。玩了 ${S.log.length ? m(S.log.at(-1)[0]) : 0} 分鐘`, `飲料 ${S.book.length} 種，試作 ${c('試作')}，正式製作 ${c('正式製作')}`, `最高分：${S.book.map(b => `${b.name} ${best(b)}（${b.log.length} 杯）`).join('、') || '無'}`, `開店 ${c('開店')}，常客 ${Object.keys(S.visits).length} / ${GUESTS.length}`, `和茶茶：聞 ${c('請茶茶聞')}，分享 ${c('分享飲料')}，摸頭 ${c('摸摸頭')}，玩 ${c('玩耍')}，聊天 ${c('聊天')}，牠來找你 ${c('茶茶來找你')}`, `探索 ${c('探索')}，請古樹喝 ${c('請古樹喝')}，新星圖：${S.end ? '是' : '否'}`, '', ...S.log.map(l => `${m(l[0])} 分　${l[1]}　${l[2]}`)].join('\n'); }
function openBook(p = 'list', k) { const same = page?.[0] === p, t = same ? $('book').firstChild?.scrollTop : 0; page = [p, k]; armed = 0; $('book').innerHTML = `<div class="paper"><button class="x" id="x" aria-label="闔上">×</button>${P[p](k)}</div>`; $('book').className = 'on'; $('book').firstChild.scrollTop = t || 0; if (!same) $('x').focus({ preventScroll: true }); const d = document.querySelector('.diary'); if (d) d.scrollLeft = 9999; }
function shut() { $('book').className = ''; $('book').innerHTML = ''; page = null; draw(); $('bookb')?.focus(); }
const copy = (t, b) => navigator.clipboard.writeText(t).then(() => b.textContent = '已複製', () => b.textContent = '這個瀏覽器不讓我複製');
$('book').addEventListener('click', e => { if (e.target.id === 'book') return shut(); const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
  if (b.id === 'x') shut(); else if (d.snd) { FX.mute(); openBook('list'); } else if (d.p) openBook(d.p, d.k); else if (d.load) { S.cup = { ...entry(page[1]).log[d.load].c }; S.res = null; ACT.go('lab'); shut(); } else if (d.ver) { entry(page[1]).use = +d.ver; save(); openBook(...page); }
  else if (d.copy) copy(report(), b); else if (d.spots) copy(JSON.stringify({ [S.look]: S.spots[S.look] || {} }), b);
  else if (d.edit) { edit = 1; S.nav = 1; S.at = null; S.view = d.edit; shut(); }
  else if (d.undo) store(S.look + '/' + d.undo, null).finally(() => { delete MINE[S.look + '/' + d.undo]; openBook('art'); });
  else if (d.reset) { if (!armed) { armed = 1; b.textContent = '再按一次就會全部清除'; return; } const { look, spots } = S; S = { ...fresh(), look, spots }; shut(); } });
$('book').addEventListener('change', async e => { const t = e.target; if (t.id === 'name') { const b = entry(page[1]), v = t.value.trim(); if (v && v !== b.name) { b.name = v; log('改名', v); save(); } return; }
  const id = t.dataset.slot, f = t.files?.[0]; if (!id || !f) return; try { const p = await shrink(f); MINE[S.look + '/' + id] = p; let kept = 1; try { await store(S.look + '/' + id, p); } catch { kept = 0; } log('換圖', id); openBook('art'); $('artmsg').textContent = kept ? '換好了，闔上圖鑑看看。' : '換好了，但這個瀏覽器存不下來，重新整理後會不見。'; } catch { $('artmsg').textContent = '這個檔案打不開，請換一張 PNG、JPG 或 WebP。'; } });
addEventListener('keydown', e => { if (e.key === 'Escape' && page) shut(); });
// 玩家換上的圖:縮到 2000px 以內,存在 IndexedDB
async function shrink(f) { const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), i = new Image(); i.src = u; await i.decode(); const z = Math.min(1, 2000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * z); c.height = Math.round(i.naturalHeight * z); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return [c.toDataURL('image/webp', .9), c.width, c.height]; }
const db = () => new Promise((ok, no) => { const r = indexedDB.open('drink-art', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (k, v) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('p', 'readwrite'), s = t.objectStore('p'); v ? s.put(v, k) : s.delete(k); t.oncomplete = ok; t.onerror = () => no(t.error); }); };
const loadMine = async () => { const d = await db(); return new Promise((ok, no) => { const o = {}, r = d.transaction('p').objectStore('p').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(o); o[c.key] = c.value; c.continue(); }; r.onerror = no; }); };

S = fresh();
async function boot(d) { let s = d?.v === 5 ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (s?.v === 5) { S = { ...fresh(), ...s }; if (!ART.styles[S.look]) S.look = Object.keys(ART.styles)[0]; const min = (Date.now() - S.seen) / 60000;
    if (min > 5 && S.menu.length && !S.q) { const n = Math.min(20, Math.ceil(min / 5)); let sum = 0; for (let i = 0; i < n; i++) { const b = entry(pick(S.menu)); b.sold++; sum += PRICE[tierOf(ver(b).s)]; } S.coins += sum; S.view = 'home'; S.at = null; say('歡迎回來', `你不在的時候，店裡賣出 ${n} 杯，收入 ${sum} 星幣。${S.cha ? '茶茶把一張客人的留言壓在杯子下面：「很好喝，謝謝。」' : ''}`); } }
  draw(); wait(); try { MINE = await loadMine(); if (Object.keys(MINE).length) draw(); } catch {} }
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!hand && document.activeElement?.id !== 'name') draw(); }, 120); });
setInterval(() => { if (S.at && place(S.at).mat && !hand && !page && !document.hidden && document.querySelectorAll('.plant').length !== grown(place(S.at))) draw(); }, 2500);
