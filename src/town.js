// ================= PET TOWN (Dec 2026: one painted town that changes with the seasons) =================
// One picture per season (assets/v23, packed to town/<season>.webp, loaded only when the map is shown).
// Only your own house is in town now; the shops are on the shopping street at the bottom. The other places
// (station, amusement park, square, rest corner, library, town tour) are "coming soon". Riverside Park is for
// fishing and the Aquarium shows the fish (fish.js).
const TOWN_W = 1536, TOWN_H = 1024;
// ---- which picture: Christmas Dec 1 - Jan 14, then the four seasons by 立春 / 立夏 / 立秋 / 立冬 ----
// The day of each "start of season" solar term, by the usual 21st-century formula [Y*D + C] - L (Y = year % 100,
// D = 0.2422, L = leap days so far). Checked against 2026 and 2027 (Feb 4, May 5/6, Aug 7/8, Nov 7).
function seasonStarts(y) {
  const Y = y % 100, d = c => Math.floor(Y * 0.2422 + c), L = Math.floor(Y / 4);
  const p = (m, day) => `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { spring: p(2, d(3.87) - Math.floor((Y - 1) / 4)), summer: p(5, d(5.52) - L), autumn: p(8, d(7.5) - L), winter: p(11, d(7.438) - L) };
}
function townSeason(day = today()) {
  const q = (location.search.match(/[?&]season=(\w+)/) || [])[1];      // ?season=spring to look at another season
  if (q && TOWN_PICS[q]) return q;
  const y = +day.slice(0, 4), md = day.slice(5);
  if (md >= '12-01' || md < '01-15') return 'xmas';
  const s = seasonStarts(y);
  return day < s.spring ? 'winter' : day < s.summer ? 'spring' : day < s.autumn ? 'summer' : day < s.winter ? 'autumn' : 'winter';
}
const TOWN_PICS = { spring: 1, summer: 1, autumn: 1, winter: 1, xmas: 1 }, TOWN_IMG = {};
function townPic(k) {
  if (!TOWN_IMG[k]) { const im = new Image(); im.decoding = 'async'; im.src = 'town/' + k + '.webp'; TOWN_IMG[k] = im; }
  const im = TOWN_IMG[k]; return im.complete && im.naturalWidth ? im : null;
}
// ---- the places you can tap (in picture pixels) ----
const TOWN_SPOTS = [
  { id: 'home', x0: 170, y0: 405, x1: 445, y1: 605, label: 'My House' },
  { id: 'shop', tab: 'food', x0: 165, y0: 815, x1: 298, y1: 930, label: 'Food Shop', not: 'xmas' },   // at Christmas a snowman stands there
  { id: 'shop', tab: 'food', x0: 300, y0: 815, x1: 407, y1: 930, label: 'Treat Café' },
  { id: 'shop', tab: 'clothes', x0: 409, y0: 815, x1: 522, y1: 930, label: 'Clothes Shop' },
  { id: 'shop', tab: 'room', x0: 524, y0: 815, x1: 637, y1: 930, label: 'Furniture Shop' },
  { id: 'shop', tab: 'skins', x0: 639, y0: 815, x1: 757, y1: 930, label: 'Pet Salon' },
  { id: 'friends', x0: 985, y0: 72, x1: 1122, y1: 128, label: "Friends' towns" },
  { id: 'aqua', x0: 170, y0: 135, x1: 460, y1: 330, label: 'Aquarium' },
  { id: 'soon', x0: 590, y0: 140, x1: 890, y1: 330, label: 'Train Station' },
  { id: 'soon', x0: 1000, y0: 135, x1: 1440, y1: 385, label: 'Amusement Park' },
  { id: 'soon', x0: 620, y0: 500, x1: 810, y1: 650, label: 'Town Square' },
  { id: 'soon', x0: 890, y0: 460, x1: 1150, y1: 650, label: 'Rest Corner' },
  { id: 'fish', x0: 1160, y0: 440, x1: 1420, y1: 700, label: 'Riverside Park: go fishing' },
  { id: 'soon', x0: 870, y0: 700, x1: 1110, y1: 900, label: 'Library' },
  { id: 'soon', x0: 1345, y0: 805, x1: 1495, y1: 885, label: 'Town Tour' },
];
// ---- pets walking along the town's paths ----
// whose town is on screen: mine, or a friend's (Nov 2026: tap a friend to see their Pet Town)
let TOWN_OF = null;
const townPets = () => { const st = TOWN_OF && typeof friendSave === 'function' && friendSave(TOWN_OF); return TOWN_OF ? (st ? st.pets : []) : S.pets; };
function showTownOf(id) { if (TOWN_OF !== id) { TOWN_OF = id; Object.keys(WALKERS).forEach(k => delete WALKERS[k]); townLast = 0; } }
// the paths drawn on the map, as points joined by straight walks (checked against the picture)
const TN = { home: [345, 600], gate: [342, 648], pond: [560, 645], plw: [596, 600], pnw: [625, 505], pln: [715, 468], pne: [808, 505], ple: [838, 600],
  pse: [790, 690], pls: [715, 702], psw: [640, 690], aq: [310, 352], aj: [440, 400], j1: [575, 425], st: [740, 352], ne0: [850, 440], ne1: [940, 415],
  ne2: [1080, 385], amu: [1175, 378], rest: [1000, 610], riv: [1150, 640], s1: [748, 790], s2: [795, 915], shop: [620, 945], shopw: [260, 945], lib: [985, 925] };
const TE = [['home', 'gate'], ['gate', 'pond'], ['pond', 'plw'], ['plw', 'pnw'], ['pnw', 'pln'], ['pln', 'pne'], ['pne', 'ple'], ['ple', 'pse'], ['pse', 'pls'],
  ['pls', 'psw'], ['psw', 'plw'], ['aq', 'aj'], ['aj', 'j1'], ['j1', 'pnw'], ['pln', 'st'], ['pne', 'ne0'], ['ne0', 'ne1'], ['ne1', 'ne2'], ['ne2', 'amu'],
  ['ple', 'rest'], ['rest', 'riv'], ['pls', 's1'], ['s1', 's2'], ['s2', 'shop'], ['shop', 'shopw'], ['s2', 'lib']];
const TADJ = {}; TE.forEach(([a, b]) => { (TADJ[a] = TADJ[a] || []).push(b); (TADJ[b] = TADJ[b] || []).push(a); });
const TSTOPS = ['home', 'aq', 'st', 'pln', 'pls', 'rest', 'riv', 'amu', 'shop', 'shopw', 'lib', 'plw', 'ple'];   // where pets like to stop
function tRoute(a, b) {                                     // fewest steps from node a to node b
  const prev = { [a]: null }, q = [a];
  while (q.length) { const n = q.shift(); if (n === b) break; for (const m of TADJ[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); } }
  const out = []; for (let n = b; n && n !== a; n = prev[n]) out.unshift(n); return out;
}
const WALKERS = {};
function updateWalkers(dt) {
  const PETS_T = townPets(), n = PETS_T.length;
  for (let i = 0; i < n; i++) {
    let w = WALKERS[i];
    if (!w || w.kind !== PETS_T[i].kind) {
      const start = i === 0 ? 'home' : TSTOPS[Math.floor(hash(i * 13) * TSTOPS.length)];
      w = WALKERS[i] = { kind: PETS_T[i].kind, at: start, x: TN[start][0] + (i ? (hash(i) - 0.5) * 40 : 0), y: TN[start][1], wp: [], wait: 1 + hash(i * 7) * 4, dir: -1 };
    }
    if (w.wp.length) {
      const t = w.wp[0], dx = t[0] - w.x, dy = t[1] - w.y, d = Math.hypot(dx, dy), step = 60 * dt;
      if (Math.abs(dx) > 0.5) w.dir = dx < 0 ? -1 : 1;
      if (d <= step) { w.x = t[0]; w.y = t[1]; w.wp.shift(); if (!w.wp.length) w.wait = 3 + Math.random() * 6; }
      else { w.x += dx / d * step; w.y += dy / d * step; }
      continue;
    }
    w.wait -= dt; if (w.wait > 0) continue;
    let to = TSTOPS[Math.floor(Math.random() * TSTOPS.length)]; if (to === w.at) to = 'pln';
    const path = tRoute(w.at, to); w.at = to;
    w.wp = path.map(k => [TN[k][0], TN[k][1]]);
    const last = w.wp[w.wp.length - 1]; if (last && to !== 'home') last[0] += Math.round((Math.random() - 0.5) * 30);   // not all on one spot
  }
}
let townLast = 0;
function drawTown(c, t) {
  const dt = townLast ? Math.min(0.25, (t - townLast) / 1000) : 0; townLast = t;
  if (!reduceMotion) updateWalkers(dt);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const pic = townPic(townSeason());
  if (pic) c.drawImage(pic, 0, 0, TOWN_W, TOWN_H); else { c.fillStyle = '#9fd36a'; c.fillRect(0, 0, TOWN_W, TOWN_H); }
  const PETS_T = townPets(), PH = 78;
  const order = PETS_T.map((pet, i) => ({ pet, i, w: WALKERS[i] || { x: TN.home[0], y: TN.home[1], dir: -1, wp: [] } })).sort((a, b) => a.w.y - b.w.y);
  order.forEach(({ pet, i, w }) => {
    const moving = w.wp && w.wp.length;
    const img = petCanvas(pet, { blink: !moving && (t + i * 900) % 4200 < 160 }), PW = PH * img.width / PET_CH;
    const bob = moving ? (Math.floor(t / 140) % 2) * 3 : 0;
    const x = w.x - PW / 2, y = w.y - PH + 6 - bob;
    c.save(); c.globalAlpha = .25; c.fillStyle = '#2a1d33'; c.beginPath(); c.ellipse(w.x, w.y + 4, 16, 5, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawPetSick(c, pet, () => { if (w.dir > 0) { c.save(); c.translate(x + PW, y); c.scale(-1, 1); c.drawImage(img, 0, 0, PW, PH); c.restore(); } else c.drawImage(img, x, y, PW, PH); }, w.x + PH * 0.32, y + PH * 0.15, PH * 0.32, t);
  });
}
function drawSpriteScaled(c, rows, pal, x, y, s) {
  for (let r = 0; r < rows.length; r++) for (let k = 0; k < rows[r].length; k++) { const col = pal[rows[r][k]]; if (!col || rows[r][k] === '.') continue; c.fillStyle = col; c.fillRect(Math.round(x + k * s), Math.round(y + r * s), s, s); }
}
