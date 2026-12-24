// 圖位與程式畫的替代圖。正式的圖放在 art/,見 slots.js
const C = '#4a2a2e', INK = `stroke="${C}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const POSE_OF = { float: 'happy', sing: 'happy', sleep: 'sleep', bubble: 'wow', strong: 'wow', joy: 'happy', gasp: 'wow' };

// ---- 圖位 ----
// 找圖的順序:玩家在「換圖」頁換上的 → 這個風格的檔案 → 共用的檔案 → 程式畫的
let MINE = {}; // { '風格/圖位': [網址, 寬, 高] }
const pic = id => MINE[S.look + '/' + id] || ART.styles[S.look].pics[id] || ART.common[id] || null;
const art = (id, drawn) => { const p = pic(id); return p ? `<img src="${p[0]}" alt="" draggable="false">` : drawn(); };
const styleOfLook = () => ART.styles[S.look];
// 發光點的位置:玩家拖過的優先
const spotAt = (scene, id) => S.spots[S.look]?.[scene]?.[id] || styleOfLook()[scene][id] || PLANET.pin(PLANET.of(id), id);
// 走進某個地方時,世界圖的取景:[左 %, 上 %, 放大]
const CROP = { forest: [0, 0, 1.5], meadow: [38, 100, 1.7], hill: [100, 12, 1.6], lake: [88, 100, 1.5], old: [26, 0, 2], cave: [0, 90, 2.2] };
const MAT_ART = {
  tea: `<path d="M30 54C6 40 10 14 34 6c16 18 14 38-4 48z" fill="#9cc56c" ${INK}/><path d="M30 52c2-14 3-24 4-34" stroke="#5f8d4c" stroke-width="3" fill="none"/>`,
  berry: `<path d="M30 10l6 11 13 2-9 10 2 13-12-6-12 6 2-13-9-10 13-2z" fill="#f0708f" ${INK}/><path d="M30 12c-3-7-9-8-13-6 2 6 7 8 13 6 6 2 11 0 13-6-5-2-10-1-13 6z" fill="#7fae58" stroke="${C}" stroke-width="3" stroke-linejoin="round"/><circle cx="25" cy="29" r="3" fill="#fff" opacity=".8"/>`,
  camellia: `<g fill="#fbe3ee" ${INK}><circle cx="30" cy="16" r="11"/><circle cx="16" cy="27" r="11"/><circle cx="44" cy="27" r="11"/><circle cx="21" cy="43" r="11"/><circle cx="39" cy="43" r="11"/></g><circle cx="30" cy="31" r="10" fill="#ffd27a"/>`,
  dew: `<path d="M30 6c14 18 18 26 18 33a18 18 0 0 1-36 0c0-7 4-15 18-33z" fill="#a5e6e0" ${INK}/><path d="M22 40q1 8 9 9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  milk: `<path d="M13 47Q2 45 4 34q1-9 11-9 1-14 15-16 14-1 17 12 11 0 11 12 0 13-12 14z" fill="#fff6e4" ${INK}/><path d="M12 42q18 5 36 0M9 34q2-4 7-4" stroke="#e8c79c" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M31 34q-7 0-6-7 1-8 9-7 9 1 7 11-2 9-13 8" stroke="${C}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 17q4-4 9-5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  pearl: `<circle cx="37" cy="21" r="14" fill="#7d4c3f" ${INK}/><circle cx="20" cy="33" r="15" fill="#6b4238" ${INK}/><circle cx="41" cy="42" r="13" fill="#59342d" ${INK}/><g fill="#fff3d8"><circle cx="32" cy="16" r="3.4"/><circle cx="14" cy="27" r="4"/><circle cx="37" cy="37" r="3"/></g><path d="M24 40l1.6 3 3.4.5-2.5 2.300.7 3.400-3.200-1.700-3 1.700.6-3.400-2.500-2.300 3.400-.5z" fill="#ffd98c"/><path d="M10 40q4 6 10 5" stroke="#b27a62" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  caramel: `<path d="M30 4L49 19 45 45 28 56 11 42 13 17z" fill="#e39534" ${INK}/><path d="M30 6L26 26 12 41 14 18z" fill="#ffd27e"/><path d="M27 26L46 20 44 44 28 54z" fill="#bd6a24"/><path d="M27 26L30 7 47 20z" fill="#f4b04e"/><path d="M30 4L49 19 45 45 28 56 11 42 13 17z" fill="none" ${INK}/><path d="M19 20l-1 9" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  fizz: `<path d="M5 53Q14 35 28 28" stroke="#e8f6ff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="35" cy="24" r="18" fill="#a9d8ff" ${INK}/><path d="M36 13l3.400 7 7.600 1-5.500 5.300 1.400 7.500-6.900-3.600-6.800 3.600 1.300-7.500-5.500-5.300 7.700-1z" fill="#fff2b0" stroke="${C}" stroke-width="2.500" stroke-linejoin="round"/><circle cx="14" cy="38" r="5" fill="#d8f0ff" stroke="${C}" stroke-width="3"/><circle cx="24" cy="50" r="3.500" fill="#d8f0ff" stroke="${C}" stroke-width="2.500"/><path d="M23 17q3-6 9-7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
};
const matSvg = id => `<svg viewBox="0 0 60 60" aria-hidden="true">${MAT_ART[id]}</svg>`;
function jarSvg(id, n) {
  const h = n ? 22 + Math.min(1, n / 12) * 52 : 0;
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M16 34q-4 6-4 14v54q0 12 12 12h52q12 0 12-12V48q0-8-4-14z" fill="#f4fbff" fill-opacity=".55"/>${h ? `<path d="M15 ${111 - h}q18-8 35 0t35 0V102q0 9-9 9H24q-9 0-9-9z" fill="${MATS[id].color}"/>` : ''}<path d="M16 34q-4 6-4 14v54q0 12 12 12h52q12 0 12-12V48q0-8-4-14z" fill="none" ${INK}/><path d="M22 50v40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/><rect x="18" y="10" width="64" height="24" rx="7" fill="#c98a55" ${INK}/><g transform="translate(29 56) scale(.7)">${MAT_ART[id]}</g></svg>`;
}
let uid = 0;
// 混在一起的顏色。直接平均會變混濁,所以把鮮豔度補回材料原本的平均
function blend(c) { const n = totalOf(c), v = idsOf(c).map(i => [[1, 3, 5].map(k => parseInt(MATS[i].color.slice(k, k + 2), 16)), c[i] / n]), avg = a => (a[0] + a[1] + a[2]) / 3, viv = a => Math.max(...a.map(x => Math.abs(x - avg(a)))), m = [0, 1, 2].map(k => v.reduce((s, [a, w]) => s + a[k] * w, 0)), z = Math.min(2.2, Math.max(1, v.reduce((s, [a, w]) => s + viv(a) * w, 0) / Math.max(8, viv(m)))), g = avg(m);
  return '#' + m.map(x => Math.round(Math.min(255, Math.max(0, g * 1.04 + (x - g) * z))).toString(16).padStart(2, '0')).join(''); }
// 杯子:材料由下往上,顏色慢慢過渡。還沒倒滿時,上面是空的
function cupSvg(c, straw) {
  let y = 178, h = ''; const u = 'c' + ++uid, g = 'M24 26h122l-13 142q-1 14-15 14H52q-14 0-15-14z';
  const all = totalOf(c); if (all) { let at = 0, st = ''; for (const id of idsOf(c)) { st += `<stop offset="${(at + c[id] / 2) / all}" stop-color="${MATS[id].color}"/>`; at += c[id]; } y -= all / PARTS * 138; h = `<linearGradient id="${u}g" x1="0" y1="1" x2="0" y2="0">${st}</linearGradient><path d="M10 ${y + 4}q20-7 40 0t40 0 40 0 40 0V187H10z" fill="url(#${u}g)"/>`; }
  return `<svg viewBox="0 -34 170 222" aria-hidden="true"><clipPath id="${u}"><path d="${g}"/></clipPath>${straw ? `<path d="M96 60L118-26" stroke="${C}" stroke-width="16" stroke-linecap="round"/><path d="M96 60L118-26" stroke="#f0708f" stroke-width="9" stroke-linecap="round"/>` : ''}<path d="${g}" fill="#fff8f0" fill-opacity=".72"/><g clip-path="url(#${u})"><g class="liq">${h}</g><path d="M40 26h15l12 160H52z" fill="#fff" opacity=".35"/></g><path d="M30 40h110" stroke="${C}" stroke-width="2" stroke-dasharray="5 7" opacity=".45"/><path d="${g}" fill="none" ${INK}/><rect x="16" y="15" width="138" height="14" rx="7" fill="#fdeedb" ${INK}/></svg>`;
}
const drawnCha = () => !MINE[S.look + '/chacha-front']; // 玩家自己換上茶茶的圖時才用圖,平常用模型
function chaSvg(e, h) {
  if (drawnCha()) return SPIRIT.html(e, h);
  const base = pic('chacha-front'), want = POSE_OF[e], p = want && pic('chacha-' + want), [src, w, t] = p || base;
  // 半身的表情圖以頭的寬度對齊,所以用寬度換算大小
  const z = p ? base[1] * h / base[2] / w * .92 : h / t;
  const fx = { glow: '<i class="glow"></i>', sing: '<b>♪</b>', sleep: '<b>z</b>', bubble: '<b>○</b>' }[e] || '';
  return `<span class="${e === 'float' ? 'a-fly' : 'a-bob'} spr">${fx}<img src="${src}" alt="" draggable="false" style="width:${w * z}px;height:${t * z}px"></span>`;
}
const machineSvg = ok => `<svg viewBox="0 0 120 150" aria-hidden="true"><path d="M14 146V56q0-40 46-40t46 40v90z" fill="${ok ? '#4fa3a0' : '#8d8794'}" ${INK}/><path d="M60 16V4M44 4h32" ${INK} fill="none"/><circle cx="60" cy="68" r="24" fill="${ok ? '#ffe9ae' : '#4b4656'}" ${INK}/><rect x="38" y="112" width="44" height="14" rx="7" fill="#e6b27a" ${INK}/>${ok ? '' : `<path d="M88 34l-12 16 13 4-12 18" fill="none" stroke="#ffd27a" stroke-width="5" class="a-blink"/>`}</svg>`;
const bookSvg = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 10q11-5 19 2 8-7 19-2v28q-11-5-19 2-8-7-19-2z" fill="#fdeedb" stroke="#4a2a2e" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v28M11 18q5-1 8 1M11 25q5-1 8 1M37 18q-5-1-8 1" stroke="#4a2a2e" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
const sinkSvg = `<svg viewBox="0 0 80 70" aria-hidden="true"><path d="M8 20h64l-8 42q-1 6-7 6H23q-6 0-7-6z" fill="#8fb4c4" ${INK}/><path d="M14 20q26-26 52 0" fill="none" ${INK}/></svg>`;
const traySvg = `<svg viewBox="0 0 130 60" aria-hidden="true"><ellipse cx="65" cy="34" rx="60" ry="19" fill="#a8693f" ${INK}/><ellipse cx="65" cy="28" rx="60" ry="18" fill="#d9a066" ${INK}/><ellipse cx="65" cy="28" rx="44" ry="11" fill="#c98a55"/></svg>`;
const ballSvg = `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" fill="#f0708f" ${INK}/><path d="M12 20q18 12 36 0M12 42q18-12 36 0" stroke="#fdeedb" stroke-width="5" fill="none"/></svg>`;
const lampSvg = `<svg viewBox="0 0 80 110" aria-hidden="true"><path d="M40 104V46M20 104h40" ${INK} fill="none"/><path d="M24 8h32l16 40H8z" fill="#ffd98c" ${INK}/></svg>`;
const signSvg = on => `<svg viewBox="0 0 130 100" aria-hidden="true"><path d="M30 38L65 4l35 34" fill="none" ${INK}/><rect x="6" y="36" width="118" height="56" rx="10" fill="${on ? '#e8697a' : '#c98a55'}" ${INK}/><text x="65" y="73" text-anchor="middle" font-size="${LANG === 'zh-Hant' ? 27 : 24}" fill="#fff8ee" font-family="Huninn,sans-serif">${on ? T`營業中` : T`準備中`}</text></svg>`;
const gface = (x, y, w) => `<ellipse cx="${x - w}" cy="${y}" rx="4.5" ry="6.5" fill="${C}"/><ellipse cx="${x + w}" cy="${y}" rx="4.5" ry="6.5" fill="${C}"/><path d="M${x - 8} ${y + 13}q8 9 16 0" stroke="${C}" stroke-width="3.5" fill="none" stroke-linecap="round"/><g fill="#ff7f8f" opacity=".6"><circle cx="${x - w - 11}" cy="${y + 11}" r="6"/><circle cx="${x + w + 11}" cy="${y + 11}" r="6"/></g>`;
const GIFT_ART = {
  lumi: '<g transform="translate(196 232) rotate(-6)"><rect width="66" height="46" fill="#fff5ea"/><rect x="5" y="5" width="56" height="28" fill="#ff8f86"/><circle cx="44" cy="17" r="8" fill="#ffe0a0"/></g>',
  rock: '<g transform="translate(720 276)"><path d="M-30 34q0-44 34-44t34 44z" fill="#ffd23f"/><circle cx="4" cy="8" r="12" fill="#fff8d8" stroke="#a8571f" stroke-width="4"/></g>',
  flies: '<path d="M100 38q100 50 200 6t200 0 200-6" stroke="#5a3a30" stroke-width="3" fill="none"/>' + [[150, 56], [210, 62], [270, 54], [340, 34], [410, 28], [470, 40], [540, 52], [610, 56], [660, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y + 8}" r="17" fill="#ffe873" opacity=".35"/><circle cx="${x}" cy="${y + 8}" r="7" fill="#fff6b8"/>`).join(''),
  shadow: '<g transform="translate(716 100) rotate(5)"><rect width="62" height="54" fill="#5a3a30"/><rect x="6" y="6" width="50" height="42" fill="#e6cfa4"/><path d="M14 48v-20h14v20zM36 48q0-18 8-18t8 18z" fill="#8a6a4a"/></g>',
  twins: '<path d="M382 0v84M420 0v112" stroke="#fff5ea" stroke-width="3"/><path transform="translate(382 98) scale(.36)" d="M0-46l13 28 31 4-23 21 6 31-27-15-27 15 6-31-23-21 31-4z" fill="#ff9ab4"/><path transform="translate(420 126) scale(.36)" d="M0-46l13 28 31 4-23 21 6 31-27-15-27 15 6-31-23-21 31-4z" fill="#ffd23f"/>',
};
const sndSvg = off => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 19h8l11-9v28l-11-9H8z" fill="#4a2a2e"/>${off ? '<path d="M33 18l10 12M43 18L33 30" stroke="#4a2a2e" stroke-width="4" stroke-linecap="round"/>' : '<path d="M33 17q6 7 0 14M38 12q11 12 0 24" fill="none" stroke="#4a2a2e" stroke-width="3.5" stroke-linecap="round"/>'}</svg>`;
