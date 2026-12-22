// ================= PET TOWN (Dec 2026: one painted town that changes with the seasons) =================
// One picture per season (assets/v23, packed to town/<season>.webp, loaded only when the map is shown).
// Only your own house is in town now; the shops are on the shopping street at the bottom. The other places
// (square, rest corner, library, town tour) are "coming soon". Riverside Park is for fishing and the Aquarium
// shows the fish (fish.js). The train station takes you anywhere by train, friends' towns too (through the tunnel;
// its sign is only decoration now). Your house in town becomes the house you bought (your pet's), once you buy one.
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
  { id: 'home', x0: 170, y0: 405, x1: 445, y1: 605, label: 'My House', zh: '我的家' },
  { id: 'mall', x0: 165, y0: 775, x1: 757, y1: 930, label: 'Pawprint Mall', zh: '商业街' },        // the shopping street: the mall's four shops inside
  { id: 'aqua', x0: 170, y0: 135, x1: 460, y1: 330, label: 'Aquarium', zh: '水族馆' },
  { id: 'station', x0: 590, y0: 140, x1: 890, y1: 330, label: 'Train Station', zh: '火车站' },
  { id: 'park', x0: 1000, y0: 135, x1: 1440, y1: 385, label: 'Starloop Park', zh: '游乐园' },
  { id: 'soon', x0: 620, y0: 500, x1: 810, y1: 650, label: 'Town Square', zh: '中心广场' },
  { id: 'rest', x0: 890, y0: 460, x1: 1150, y1: 650, label: 'Rest Area', zh: '休息区' },        // the traveling merchant's cart, on its day (merchant.js)
  { id: 'fish', x0: 1160, y0: 440, x1: 1420, y1: 700, label: 'Riverside Park: go fishing', zh: '河滨公园：去钓鱼' },
  { id: 'soon', x0: 870, y0: 700, x1: 1110, y1: 900, label: 'Library', zh: '图书馆' },
  { id: 'soon', x0: 1345, y0: 805, x1: 1495, y1: 885, label: 'Town Tour', zh: '环城观光' },
];
const townZh = () => S.mapLang === 'zh';                                  // the map's language (the button at the top): signs, names and notes follow it
const spotName = b => townZh() && b.zh ? b.zh : b.label;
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
  const pic = townPic(townSeason() + townLangSfx());
  if (pic) c.drawImage(pic, 0, 0, TOWN_W, TOWN_H); else { c.fillStyle = '#9fd36a'; c.fillRect(0, 0, TOWN_W, TOWN_H); }
  const ex = townExtra(townSeason());
  drawTownHouse(c, ex);
  if (typeof drawMerchant === 'function') drawMerchant(c, t);
  drawRide(c, t, ex);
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
// ---- extras for each season (assets/v27, town/extra-<season>.webp): the train, and my house painted out ----
// [sx, sy, w, h, x on the map, y on the map]
const TOWN_EXTRA = { trainpatch: [0, 0, 155, 65, 785, 250], engine: [0, 67, 81, 51, 792, 259], car: [0, 120, 63, 50, 871, 261],
  homepatch: [0, 172, 235, 214, 215, 392], homefg: [0, 388, 260, 140, 160, 490] };
const TOWN_EX_IMG = {};
const townLangSfx = () => S.mapLang === 'zh' ? '' : '-en';             // the map with English signs, or Chinese (Dec 21: English first)
function townExtra(k) {
  k += townLangSfx();
  if (!TOWN_EX_IMG[k]) { const im = new Image(); im.decoding = 'async'; im.src = 'town/extra-' + k + '.webp'; TOWN_EX_IMG[k] = im; }
  const im = TOWN_EX_IMG[k]; return im.complete && im.naturalWidth ? im : null;
}
const putExtra = (c, ex, k) => { const [sx, sy, w, h, x, y] = TOWN_EXTRA[k]; c.drawImage(ex, sx, sy, w, h, x, y, w, h); };
// ---- my house: the bought house of my pet (the one out walking first), or of any pet that has one ----
const HOUSE_IMG = {};
function townHouse() {
  const st = TOWN_OF ? (typeof friendSave === 'function' && friendSave(TOWN_OF)) : S; if (!st || !st.pets) return null;
  const pets = st.pets, a = pets[st.active || 0], p = (a && a.house && HOUSES[a.house]) ? a : pets.find(q => q && q.house && HOUSES[q.house]);
  if (!p) return null;
  const k = 'house-' + p.house; if (!HOUSE_IMG[k]) { const im = new Image(); im.src = imgSrc(k); HOUSE_IMG[k] = im; }
  const im = HOUSE_IMG[k]; return im.complete && im.naturalWidth ? im : null;
}
function drawTownHouse(c, ex) {
  const H = townHouse(); if (!H || !ex) return;
  putExtra(c, ex, 'homepatch');
  const sc = Math.min(230 / H.width, 205 / H.height), w = H.width * sc, h = H.height * sc;   // standing where the painted house stood
  c.drawImage(H, 328 - w / 2, 603 - h, w, h);
  putExtra(c, ex, 'homefg');                                                                // the sign, mailbox and dog stay in front
}
// ---- the train: tap the station, pick where to go, and ride there along the tracks ----
// The tracks, in map pixels (checked against the pictures; the same in every season). The train leaves the station
// up the branch to the tunnel, then goes round the big loop clockwise (right side, bottom, left side, top).
// Dec 21: the train leaves the platform to the left and goes round the loop anticlockwise (top, left side, bottom, right side);
// only the trip to friends' towns leaves to the right, up the branch into the tunnel.
const RAIL_WEST = [[832, 301], [600, 301], [572, 292], [550, 252], [540, 185], [528, 132], [505, 104], [490, 96]];
const RAIL_BRANCH = [[905, 301], [935, 266], [962, 236], [1000, 193], [1050, 160], [1100, 128], [1127, 98], [1133, 74]];
const RAIL_LOOP = [[1133, 74], [1160, 95], [1250, 99], [1350, 110], [1430, 145], [1480, 195], [1505, 270], [1510, 400], [1510, 780], [1495, 860],
  [1470, 915], [1430, 952], [1360, 967], [200, 967], [140, 950], [95, 915], [60, 870], [35, 810], [25, 740], [22, 400], [25, 280], [35, 215],
  [60, 160], [110, 120], [190, 97], [290, 88], [390, 88], [490, 96]];
const RIDES = [
  { k: 'home', name: 'My House', zh: '\u6211\u7684\u5bb6', icon: '\ud83c\udfe0', stop: [22, 520], go: () => openRoom(S.active) },
  { k: 'aqua', name: 'Aquarium', zh: '\u6c34\u65cf\u9986', icon: '\ud83d\udc33', stop: [190, 97], go: () => route('aqua') },
  { k: 'park', name: 'Starloop Park', zh: '\u6e38\u4e50\u56ed', icon: '\ud83c\udfa1', stop: [1508, 330], go: () => openPlace('park') },
  { k: 'fish', name: 'Riverside Park', zh: '\u6cb3\u6ee8\u516c\u56ed', icon: '\ud83c\udfa3', stop: [1510, 560], go: () => route('fish') },
  { k: 'mall', name: 'Pawprint Mall', zh: '\u5546\u4e1a\u8857', icon: '\ud83d\udecd\ufe0f', stop: [450, 967], go: () => openPlace('mall') },
  { k: 'friends', name: "Friends' towns", zh: '\u597d\u53cb\u5c0f\u9547', icon: '\ud83d\ude87', tunnel: true, go: () => route('friends') },
  { k: 'lib', name: 'Library', zh: '\u56fe\u4e66\u9986', icon: '\ud83d\udcda', soon: true },
  { k: 'tour', name: 'Town Tour', zh: '\u73af\u57ce\u89c2\u5149', icon: '\ud83d\uddfa\ufe0f', soon: true },
];
function openStation() {
  SFX.tap();
  const zh = townZh();
  openModal(`<h2 class="mtitle">\ud83d\ude82 ${zh ? '<span class="zh">火车站</span>' : 'Train Station'}</h2><p class="center muted">${zh ? '<span class="zh">想去哪里？上车啦！</span>' : 'Where would you like to go? All aboard!'}</p>
    <div class="stationgrid">${RIDES.map(r => `<button class="btn stationgo ${r.soon ? 'soon' : ''}" data-ride="${r.k}" ${r.soon ? 'aria-disabled="true"' : ''}>
      <span class="sgi" aria-hidden="true">${r.icon}</span><b ${zh ? 'class="zh"' : ''}>${esc(zh ? r.zh : r.name)}</b><small ${zh ? '' : 'class="zh"'}>${r.soon ? (zh ? '<span class="zh">快开放了</span>' : 'Coming soon') : esc(zh ? r.name : r.zh)}</small></button>`).join('')}</div>
    <div class="row"><button class="btn" id="stClose">${zh ? '<span class="zh">不去了</span>' : 'Stay here'}</button></div>`);
  $('#stClose').addEventListener('click', () => closeModal(true));
  $('#modalBody').querySelectorAll('[data-ride]').forEach(b => b.addEventListener('click', () => {
    const r = RIDES.find(x => x.k === b.dataset.ride); if (!r) return;
    if (r.soon) { SFX.tap(); toast(townZh() ? `${r.zh}快开放了！` : `The ${r.name} is coming soon!`); return; }
    closeModal(true); startRide(r);
  }));
}
// a path as points, with the distance along it to every point
function railPath(pts) { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, d, len: d[d.length - 1] }; }
function railAt(P, s) {
  s = Math.max(0, Math.min(P.len, s)); let i = 1; while (i < P.d.length - 1 && P.d[i] < s) i++;
  const a = P.pts[i - 1], b = P.pts[i], k = (s - P.d[i - 1]) / ((P.d[i] - P.d[i - 1]) || 1);
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
function ridePath(r) {
  if (r.tunnel) return railPath(RAIL_BRANCH.concat([[1135, 40], [1136, 74 - RIDE_GAP - 30]]));   // into the tunnel, the carriage too
  const loop = RAIL_LOOP.slice().reverse();                                  // anticlockwise, from the top left
  let best = 0, bd = 1e9;                                                    // the point of the loop nearest the stop
  for (let i = 1; i < loop.length; i++) {
    const a = loop[i - 1], b = loop[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((r.stop[0] - a[0]) * dx + (r.stop[1] - a[1]) * dy) / L2)), x = a[0] + dx * k, y = a[1] + dy * k;
    const d = Math.hypot(r.stop[0] - x, r.stop[1] - y); if (d < bd) { bd = d; best = { i, x, y }; }
  }
  return railPath(RAIL_WEST.concat(loop.slice(1, best.i), [[best.x, best.y]]));
}
let RIDE = null;
const RIDE_GAP = 74;                                                         // engine to carriage, along the track
function startRide(r) {
  const P = ridePath(r), lead = RIDE_GAP;                                    // the carriage starts on the platform, behind the engine
  const full = railPath([r.tunnel ? [905 - lead, 301] : [832 + lead, 301]].concat(P.pts));
  RIDE = { r, P: full, s0: lead, dur: Math.max(2.6, Math.min(7, (full.len - lead) / 620)), t0: 0, puffs: [], flip: {}, done: false };
  $('.townbox').classList.add('riding'); SFX.tap();
  toast(townZh() ? (r.tunnel ? '上车啦！穿过隧道去好友小镇！' : `上车啦！下一站：${r.zh}！`) : r.tunnel ? 'All aboard! Off through the tunnel to your friends\' towns!' : `All aboard! Next stop: ${r.name}!`);
}
function endRide() {
  const R = RIDE; if (!R || R.done) return; R.done = true; RIDE = null;
  const box = $('.townbox'); if (box) box.classList.remove('riding');
  R.r.go();
}
// on a narrow screen the map scrolls sideways: keep the train in view
function followTrain(p) {
  const sc = document.querySelector('.townscroll'), cv = $('#townMap'); if (!sc || !cv || sc.scrollWidth <= sc.clientWidth + 2) return;
  const x = p.x / TOWN_W * cv.clientWidth, want = Math.max(0, Math.min(sc.scrollWidth - sc.clientWidth, x - sc.clientWidth / 2));
  sc.scrollLeft += (want - sc.scrollLeft) * 0.15;
}
function skipRide() { const R = RIDE; if (R && !R.done) { RIDE = null; R.done = true; $('.townbox').classList.remove('riding'); R.r.go(); } }
function drawCar(c, ex, k, at, R, alpha) {
  const [sx, sy, w, h] = TOWN_EXTRA[k], cs = Math.cos(at.ang);
  let f = R.flip[k]; if (f === undefined || (f && cs < -0.35) || (!f && cs > 0.35)) f = R.flip[k] = cs >= 0;   // the picture faces left: mirrored when heading right
  c.save(); c.globalAlpha = alpha; c.translate(at.x, at.y); c.rotate(f ? at.ang : at.ang - Math.PI); if (f) c.scale(-1, 1);
  c.drawImage(ex, sx, sy, w, h, -w / 2, -h + 8, w, h); c.restore();
}
function drawRide(c, t, ex) {
  const R = RIDE; if (!R || !ex) return;
  if (!R.t0) R.t0 = t;
  const u = Math.min(1, (t - R.t0) / 1000 / R.dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;   // speed up, slow down
  const s = R.s0 + (R.P.len - R.s0) * e, eng = railAt(R.P, s), car = railAt(R.P, s - RIDE_GAP);
  putExtra(c, ex, 'trainpatch');                                             // the station, empty while the train is away
  // smoke from the chimney
  if (u < 1 && (!R.lastPuff || t - R.lastPuff > 110)) { R.lastPuff = t; R.puffs.push({ x: eng.x + Math.cos(eng.ang) * 22, y: eng.y + Math.sin(eng.ang) * 22 - 50, t }); }
  R.puffs = R.puffs.filter(p => t - p.t < 1200);
  c.save(); R.puffs.forEach(p => { const a = (t - p.t) / 1200; c.globalAlpha = (1 - a) * .7 * (R.r.tunnel ? Math.max(0, Math.min(1, (p.y + 50 - 48) / 26)) : 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(p.x + a * 10, p.y - a * 30, 6 + a * 14, 0, Math.PI * 2); c.fill(); }); c.restore();
  const bump = Math.floor(t / 90) % 2;
  const inTunnel = p => R.r.tunnel ? Math.max(0, Math.min(1, (p.y - 48) / 26)) : 1;   // fading into the dark of the tunnel
  drawCar(c, ex, 'car', { ...car, y: car.y - bump }, R, inTunnel(car));
  drawCar(c, ex, 'engine', { ...eng, y: eng.y - (1 - bump) }, R, inTunnel(eng));
  followTrain(eng);
  if (u >= 1 && !R.endAt) R.endAt = t;
  if (R.endAt && t - R.endAt > (R.r.tunnel ? 600 : 450)) endRide();
}
function drawSpriteScaled(c, rows, pal, x, y, s) {
  for (let r = 0; r < rows.length; r++) for (let k = 0; k < rows[r].length; k++) { const col = pal[rows[r][k]]; if (!col || rows[r][k] === '.') continue; c.fillStyle = col; c.fillRect(Math.round(x + k * s), Math.round(y + r * s), s, s); }
}

// ---- inside places: the mall and the amusement park, each a picture in English and in Chinese ----
//   S.mapLang 'en' | 'zh': which picture (the button at the top switches; English first)
const PLACES = {
  mall: { name: { en: 'Pawprint Mall', zh: '\u722a\u5370\u5546\u573a' }, spots: [
    { x0: 90, y0: 165, x1: 525, y1: 430, en: 'Little Paw Cafe', zh: '\u5c0f\u722a\u98df\u5802', shop: 'food' },
    { x0: 548, y0: 112, x1: 988, y1: 398, en: 'Home Builder', zh: '\u623f\u5c4b\u5de5\u574a', shop: 'homes' },
    { x0: 1012, y0: 165, x1: 1452, y1: 430, en: 'Button Closet', zh: '\u7ebd\u6263\u8863\u6a71', shop: 'clothes' },
    { x0: 60, y0: 495, x1: 482, y1: 772, en: 'Cozy Den Home', zh: '\u8f6f\u7a9d\u5bb6\u5c45', shop: 'room' },
    { x0: 1052, y0: 495, x1: 1478, y1: 772, en: 'Bubble & Brush', zh: '\u6ce1\u6ce1\u7f8e\u5bb9\u5c4b', shop: 'skins' },
    { x0: 625, y0: 800, x1: 905, y1: 1010, en: 'Back to Town', zh: '\u56de\u5c0f\u9547', go: 'town' } ] },
  park: { name: { en: 'Starloop Park', zh: '\u661f\u73af\u4e50\u56ed' }, spots: [
    { x0: 60, y0: 60, x1: 565, y1: 440, en: 'Roller Coaster', zh: '\u8fc7\u5c71\u8f66' },
    { x0: 965, y0: 140, x1: 1480, y1: 445, en: 'Bumper Cars', zh: '\u78b0\u78b0\u8f66' },
    { x0: 585, y0: 190, x1: 960, y1: 660, en: 'Carousel', zh: '\u65cb\u8f6c\u6728\u9a6c' },
    { x0: 60, y0: 485, x1: 500, y1: 850, en: 'Prize Targets', zh: '\u6253\u9776\u62ff\u793c\u7269' },
    { x0: 1000, y0: 500, x1: 1480, y1: 865, en: 'Teacups', zh: '\u8f6c\u676f' },
    { x0: 520, y0: 775, x1: 1010, y1: 960, en: 'Back to Town', zh: '\u56de\u5c0f\u9547', go: 'town' } ] },
};
let CUR_PLACE = 'mall';
function openPlace(id) { CUR_PLACE = id; route('place'); }
function renderPlace() {
  const P0 = PLACES[CUR_PLACE], lang = S.mapLang === 'zh' ? 'zh' : 'en', pct = (v, tot) => (v / tot * 100).toFixed(2) + '%';
  $('#placeTitle').textContent = P0.name[lang];
  $('#placeLang').textContent = lang === 'zh' ? 'English' : '\u4e2d\u6587';
  $('#placeLang').setAttribute('aria-label', lang === 'zh' ? 'Show the English map' : 'Show the Chinese map');
  $('#placeBody').innerHTML = `<div class="placemap"><img src="town/${CUR_PLACE}-${lang}.webp" alt="${esc(P0.name.en)}" width="1536" height="1024">
    ${P0.spots.map((s, i) => `<button class="plot quiet" data-pspot="${i}" style="left:${pct(s.x0, TOWN_W)};top:${pct(s.y0, TOWN_H)};width:${pct(s.x1 - s.x0, TOWN_W)};height:${pct(s.y1 - s.y0, TOWN_H)}" aria-label="${esc(s.en)}${s.shop || s.go ? '' : ' (coming soon)'}"><span class="plotname">${esc(s[lang])}</span></button>`).join('')}</div>`;
}
function initPlaces() {
  $('#placeLang').addEventListener('click', () => { S.mapLang = S.mapLang === 'zh' ? 'en' : 'zh'; save(); renderPlace(); });
  $('#placeBody').addEventListener('click', e => {
    const b = e.target.closest('[data-pspot]'); if (!b) return; const s = PLACES[CUR_PLACE].spots[+b.dataset.pspot];
    if (s.shop) { shopTab = s.shop; return route('shop'); }
    if (s.go) return route(s.go);
    SFX.tap(); toast(S.mapLang === 'zh' ? `${s.zh}\u5feb\u5f00\u653e\u4e86\uff01` : `The ${s.en} is coming soon!`);
  });
}
