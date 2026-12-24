// 第五版原型的規則與內容,依 docs/GDD.md。規則與第四版相同。不碰畫面,可用 node 測試。
const FLAVORS = ['甜度', '濃度', '香氣', '口感'], PARTS = 20, MENU_MAX = 3, REPAIR_COST = 90; // 一份 = 5%

// rate:每幾秒長出一份;cap:地點儲量上限(原型調得很快)。沒有 rate 的材料只能靠事件取得
const MATS = {
  tea:      { name: '星葉茶',   type: '普通', color: '#8fae5c', f: [1, 9, 5, 3],  note: '茶香、微苦', from: '茶葉森林', rate: 6, cap: 10 },
  berry:    { name: '星星莓果', type: '普通', color: '#e8597c', f: [9, 3, 5, 5],  note: '酸甜、果香', from: '甜果山丘', rate: 6, cap: 10 },
  camellia: { name: '月光茶花', type: '稀有', color: '#f3cfe0', f: [2, 1, 10, 4], note: '清香、淡雅，長得很慢', from: '月光湖', rate: 25, cap: 5 },
  dew:      { name: '古樹露珠', type: '特殊', color: '#8fdcd3', f: [1, 0, 2, 10], note: '很滑，不會自己長回來', from: '古樹的回禮' },
  seed:     { name: '古老茶種', type: '研究', color: '#8a6a4a', note: '研究之後，好像能聽懂一點古樹的話', from: '古樹旁' },
};
const BREW = ['tea', 'berry', 'camellia', 'dew'];
const idsOf = c => BREW.filter(id => c[id] > 0), totalOf = c => idsOf(c).reduce((s, id) => s + c[id], 0), kindOf = c => idsOf(c).join('+');

function mix(cup) {
  const v = [0, 0, 0, 0], n = totalOf(cup);
  for (const id of idsOf(cup)) MATS[id].f.forEach((x, i) => v[i] += x * cup[id] / n);
  return v.map(x => Math.min(10, Math.round(x * 10) / 10));
}
// 這杯的個性:0～3 對應四項風味,4 是平均
const styleOf = v => { const m = Math.max(...v); return m - Math.min(...v) <= 2.5 ? 4 : v.indexOf(m); };

// ---- 隱藏配方 ----
// 每種飲料有幾條風味路線,at 是玩家看不到的理想比例(順序同 kind)。越接近任何一條,分數越高。
// sp:特殊配方,探索時會得到線索 hint;seed:要先研究古老茶種
const DRINKS = {
  'tea':       { name: '星葉純茶',   solo: 62 },
  'berry':     { name: '莓果原汁',   solo: 58 },
  'camellia':  { name: '月光花水',   solo: 60 },
  'dew':       { name: '一杯露珠',   solo: 40 },
  'tea+berry':      { name: '星葉莓果茶', ways: [{ n: '濃茶果韻', at: [14, 6] }, { n: '酸甜莓香', at: [7, 13] }] },
  'tea+camellia':   { name: '月光花茶',   ways: [{ n: '茶底藏花', at: [15, 5] }, { n: '花海浮茶', at: [7, 13] }] },
  'tea+dew':        { name: '古樹清茶',   ways: [{ n: '山泉濃茶', at: [16, 4] }, { n: '晨霧淡茶', at: [9, 11] }] },
  'berry+camellia': { name: '莓果花飲',   ways: [{ n: '花園莓果', at: [15, 5] }, { n: '莓果星雲', at: [9, 11], sp: 'nebula', hint: '莓果和茶花幾乎一樣多，花再多一點點，倒進去會自己轉圈圈。' }] },
  'berry+dew':      { name: '古樹莓果飲', ways: [{ n: '水晶莓果', at: [16, 4] }, { n: '莓果細雨', at: [8, 12] }] },
  'camellia+dew':   { name: '月光花露',   ways: [{ n: '花下微涼', at: [16, 4] }, { n: '月湖倒影', at: [11, 9], sp: 'mirror', hint: '茶花只比露珠多一點，就看得見另一個自己。' }] },
  'tea+berry+camellia': { name: '花果星葉茶', ways: [{ n: '森林午後', at: [10, 6, 4] }, { n: '花果茶會', at: [4, 8, 8] }, { n: '夜濃花淡', at: [15, 2, 3] }] },
  'tea+berry+dew':      { name: '古樹莓果茶', ways: [{ n: '雨後果茶', at: [11, 6, 3] }, { n: '果凍時光', at: [4, 10, 6] }] },
  'tea+camellia+dew':   { name: '古樹花茶',   ways: [{ n: '湖畔清晨', at: [13, 4, 3] }, { n: '古樹的夢', at: [8, 8, 4], sp: 'dream', seed: 1, hint: '茶與花一樣多。最後的露，是它們各自的一半。' }] },
  'berry+camellia+dew': { name: '古樹花果飲', ways: [{ n: '粉紅薄霧', at: [12, 5, 3] }, { n: '花影流水', at: [4, 9, 7] }] },
};
const TIERS = [[0, '難喝'], [30, '普通'], [50, '好喝'], [70, '非常好喝'], [85, '超級好喝'], [95, '傳說級']], PRICE = [0, 1, 2, 3, 5, 8];
const tierOf = s => TIERS.filter(t => s >= t[0]).length - 1;
const CURVE = [98, 88, 77, 66, 55, 46, 37, 29, 22, 16, 11, 7, 4]; // 離理想比例差幾份 → 分數
// 評分:找最近的路線。off 是差最多的材料,正數代表太多
function judge(cup, seed) {
  const ids = idsOf(cup), D = DRINKS[kindOf(cup)];
  if (D.solo) return { score: D.solo, d: 0, solo: 1 };
  return D.ways.map((w, i) => ({ w, i })).filter(({ w }) => !w.seed || seed).map(({ w, i }) => {
    const diff = ids.map((id, j) => cup[id] - w.at[j]), d = diff.reduce((s, x) => s + Math.abs(x), 0) / 2;
    const j = diff.reduce((b, x, k) => Math.abs(x) > Math.abs(diff[b]) ? k : b, 0);
    return { score: CURVE[Math.min(d, CURVE.length - 1)], d, way: i, name: w.n, sp: w.sp, off: d ? [ids[j], diff[j]] : null };
  }).sort((a, b) => a.d - b.d)[0];
}
const MORE = { tea: '茶味太重，把別的都蓋住了。', berry: '莓果搶走了大部分的味道。', camellia: '花香濃得有點像香水。', dew: '滑得太快，還沒嚐到就不見了。' };
const LESS = { tea: '茶味好像躲起來了。', berry: '酸甜味淡得像路過而已。', camellia: '花香要很仔細才聞得到。', dew: '入口還有點澀，不夠滑順。' };
// 漸進提示:第一杯只談感覺,之後才指出方向,永遠不說比例
function hintOf(j, tries) {
  if (j.solo) return '很單純的味道。找另一種材料作伴，也許會更有意思。';
  if (!j.d) return `這就是「${j.name}」。再多一點、再少一點都不對。`;
  if (j.d === 1) return `「${j.name}」幾乎就在眼前，只差一點點。`;
  if (tries < 2) return `隱約喝得出一點「${j.name}」的影子。換個比例，再試一杯看看。`;
  return (j.off[1] > 0 ? MORE : LESS)[j.off[0]];
}
// 改動一種材料的比例,其他材料照原本的比例讓位,總和永遠是 100%
function setPart(cup, id, n) {
  const rest = idsOf(cup).filter(i => i !== id), c = { ...cup }; if (!rest.length) return { [id]: PARTS };
  n = Math.max(1, Math.min(PARTS - rest.length, n)); let left = PARTS - n; const sum = rest.reduce((s, i) => s + cup[i], 0); c[id] = n;
  rest.forEach((i, k) => { const more = rest.length - 1 - k; c[i] = more ? Math.max(1, Math.min(left - more, Math.round(cup[i] / sum * (PARTS - n)))) : left; left -= c[i]; });
  return c;
}
const costOf = cup => Object.fromEntries(idsOf(cup).map(i => [i, i === 'dew' ? 1 : Math.ceil(cup[i] / 5)])); // 正式製作,得到 2 杯

// ---- 茶茶的口味:都喜歡茶香,第二喜歡的味道每個玩家不同 ----
const FAVS = { camellia: '一點花香', berry: '一點果香', dew: '滑滑的口感' };
const TASTE = fav => [['喜歡茶香明顯的飲料', '「啾。」牠把鼻子埋進裝星葉茶的罐子裡，不肯出來。'], [`如果有${FAVS[fav]}，會更開心`, `牠偷偷看著${MATS[fav].name}，發現你在看，趕快把頭轉開。`], ['不喜歡太甜的', '你拿起一顆糖。牠退了兩步，葉子整個垂下來。']];
// 3 最愛、2 喜歡、1 還可以、0 不喜歡
function likes(cup, score, fav) {
  let n = (cup.tea >= 8) + (cup[fav] > 0 && cup.tea > 0) + (score >= 70) - (mix(cup)[0] > 5.5) - (score < 50);
  return Math.max(0, Math.min(3, n));
}

// 每次探索依序遇到 ev;走完後只收材料。cha:要茶茶同行才會發生。
// open 開新地點、mark 茶茶身上的紀念、recipe 特殊配方線索
const PLACES = [
  { id: 'forest', name: '茶葉森林', mat: 'tea', ev: [
    { t: '葉子一片片亮著，像剛擦過的星星。你裝了滿滿一袋。' },
    { t: '搬開一塊鬆動的石頭，後面有條小路，聽得見水聲。', open: 'lake' },
    { cha: 1, t: '茶茶突然往樹上看。樹冠掛著一顆小鈴鐺，你踮腳拿下來，牠立刻戴上了。', mark: 'bell' },
    { cha: 1, t: '茶茶在一棵最老的茶樹前鞠躬，樹根慢慢讓出一條路。', open: 'old' } ] },
  { id: 'meadow', name: '螢火蟲草地', ev: [
    { meet: 1, t: '草叢裡有兩片葉子在發抖。撥開一看，是一隻小小的茶葉精靈。牠聞了聞你身上的茶香，往前走了半步，又退回去。' },
    { cha: 1, t: '茶茶帶你去看牠以前睡覺的地方，是一個用草編的小窩。旁邊還有別人的小窩，都空了很久。' },
    { cha: 1, t: '一隻迷路的小螢火蟲停在茶茶頭上，之後就一直跟著牠。', mark: 'fly' } ] },
  { id: 'hill', name: '甜果山丘', mat: 'berry', ev: [
    { t: '莓果長成星星的形狀。你吃一顆，裝十顆。' },
    { t: '山頂有塊牌子，寫著「請給路過的店留一點」。看來不只你一間店來過。' },
    { cha: 1, t: '茶茶把一顆莓果頂在頭上，走了一整路都沒掉，得意得不得了。', mark: 'berry' } ] },
  { id: 'lake', name: '月光湖', hidden: 1, mat: 'camellia', ev: [
    { t: '湖邊開著白色的茶花，花瓣會跟著月光轉方向。' },
    { t: '花瓣落在水面，排成一個配方似的圖案。', recipe: 'nebula' },
    { cha: 1, t: '湖裡的倒影是另一間移動飲料店，窗邊有人向茶茶揮手。之後，牠臉頰上多了一彎月亮。', mark: 'moon' } ] },
  { id: 'old', name: '古樹旁', hidden: 1, ev: [
    { t: '樹洞裡放著一包古老茶種，紙包上的字已經看不清了。', seed: 1 },
    { t: '古樹動了一下根，底下露出一個洞口，飄出涼涼的水氣。', open: 'cave' },
    { t: '研究過茶種之後，你好像聽得懂古樹在說什麼了。', recipe: 'dream' } ] },
  { id: 'cave', name: '樹根洞穴', hidden: 1, ev: [
    { t: '洞頂掛滿露珠，每一顆裡面都有一小片星空。你小心接住三顆。', dew: 3 },
    { t: '最大的那顆露珠裡，映出一杯你沒調過的飲料。', recipe: 'mirror' },
    { cha: 1, t: '洞穴深處有一只舊木箱，裡面是一條小圍巾，尺寸剛好是茶茶的。', mark: 'scarf' } ] },
];

// style:被哪種個性的飲料吸引(對應 styleOf)。gift 是第三次造訪留在店裡的紀念品。{d} 會換成玩家取的飲料名。
const GUESTS = [
  { id: 'lumi', name: '旅人露米', style: [0], like: '甜甜的飲料', rumor: '碼頭有個暈船的旅人，說只有甜的才壓得住。', want: '坐船坐得頭好暈……有沒有甜一點的？', gift: '露米寄來的明信片', say: [
    '「我要去很遠的地方，但每次都在同一顆星球下船。」露米笑著說，「這次是因為你的招牌。」',
    '露米打開地圖，在你的店旁邊畫了一個杯子。「{d}。這樣下次就不會迷路了。」',
    '「我決定了，要去看看沒有名字的那顆星球。」一星期後，你收到一張明信片。' ] },
  { id: 'rock', name: '礦工阿隕', style: [1], like: '濃濃的飲料', rumor: '山另一頭的礦工嫌大家的茶都太淡。', want: '挖了一整天。來杯濃的，越濃越好。', gift: '阿隕的舊頭燈', say: [
    '阿隕一口喝完，坐了很久才開口：「我爸以前也泡這麼濃。」',
    '「你知道古樹底下是空的嗎？」阿隕敲敲桌子，「我聽得出來。」他幫你把洞口的位置標了出來。',
    '阿隕把舊頭燈掛在你的牆上。「我換新的了。這盞，讓晚回家的人看得到路。」' ], open: [null, 'cave'] },
  { id: 'flies', name: '螢火蟲群', style: [2], like: '香香的飲料', rumor: '最近晚上有一團光，專跟著香味飛。', want: '（一團光停在門口，跟著香氣繞了三圈。）', gift: '自己會亮的燈串', say: [
    '牠們圍著杯子排成一圈，像在烤火。離開時，在空中排出一個湖的形狀。',
    '這次牠們排得比較整齊，看起來是「{d}」。至少你覺得是。',
    '有十幾隻不想走，在窗邊排成一串住了下來。店裡從此不用開燈。' ], open: ['lake'] },
  { id: 'shadow', name: '沒有影子的客人', style: [3], like: '滑順得像水的飲料', rumor: '有位客人總是喝完才被發現來過。', want: '一杯……喝起來像什麼都沒發生的。', gift: '一張很舊的合照', say: [
    '「這張椅子還在啊。」客人摸了摸扶手，好像認得這間店。',
    '「上一位店長，也喜歡幫飲料取名字。」客人唸了一次「{d}」，「這個名字，他會喜歡。」',
    '客人走後，桌上留下一張舊照片：同一間店，同一個吧台，旁邊站著一隻很像茶茶的精靈。照片背面畫著一張星圖。' ], end: 1 },
  { id: 'twins', name: '雙子星姊妹', style: [4], like: '四種風味差不多的飲料', rumor: '有對姊妹老是為了喝什麼吵架。', want: '「我要甜的！」「我要香的！」「……有沒有都有一點的？」', gift: '兩顆星星的吊飾', say: [
    '兩個人用兩根吸管喝同一杯，五分鐘沒有吵架，創下紀錄。',
    '「{d}是我先喜歡的！」「是我！」她們為了這個吵了一個下午，看起來很開心。',
    '「我們要搬去不同的星球了。」她們各留下一顆星星，要你掛在一起。' ] },
];
const matches = (g, v) => g.style.includes(styleOf(v));
// 一次開店最多一位特殊客人。菜單要有吸引他的個性,而且至少「好喝」;m = [{ v, s }]
function whoComes(m, visits, last) {
  const c = GUESTS.filter(g => (visits[g.id] || 0) < 3 && m.some(x => x.s >= 50 && matches(g, x.v))).sort((a, b) => (a.id === last) - (b.id === last) || (visits[a.id] || 0) - (visits[b.id] || 0));
  return c[0];
}
if (typeof module !== 'undefined') module.exports = { FLAVORS, PARTS, MENU_MAX, REPAIR_COST, MATS, BREW, DRINKS, TIERS, PRICE, PLACES, GUESTS, FAVS, idsOf, totalOf, kindOf, mix, styleOf, tierOf, judge, hintOf, setPart, costOf, likes, matches, whoComes };
