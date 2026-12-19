// ================= FISHING at Riverside Park, and the AQUARIUM (Dec 2026) =================
// Cast the line, a fish bites, spell words to reel it in. Easy fish need 1 word, bigger ones 2, precious ones 3,
// very rare ones 5. Every catch joins your aquarium. The aquarium buys the precious ones: a 3-word fish pays $2, a
// 5-word fish $3-5. Finishing an album (a set of fish by home or by age) pays once: easy $5, hard $10-15.
// How often each kind bites: 1 word 45%, 2 words 30%, 3 words 15%, 5 words 10%.
// The words: first the Mistake notebook; when that is empty, the next new words of the daily lessons (a word got
// right here counts as learned there, a word missed goes into the notebook), then words already learned.
// A fish gets away after 2 misses.
//   S.fish = { caught: { <fish>: count }, albums: { <album>: 1 }, earned: coins from the aquarium }
const FISH_ALBUMS = [
  { id: 'pond', name: 'Pond & River', prize: 5, note: 'Fish of ponds, lakes and rivers' },
  { id: 'reef', name: 'Coral Reef', prize: 5, note: 'Bright fish of warm sea reefs' },
  { id: 'ocean', name: 'Big Ocean', prize: 10, note: 'Giants of the open sea' },
  { id: 'deep', name: 'Deep Sea', prize: 12, note: 'Strange fish from the dark deep' },
  { id: 'ancient', name: 'Ancient Fish', prize: 15, note: 'Fish from millions of years ago, and their old relatives' },
];
// id, name, album, words, price (paid by the aquarium), shape, colours [body, belly, fins], features
const FISH = [
  ['goldfish', 'Goldfish', 'pond', 1, 0, 'std', ['#f28c28', '#ffd27a', '#ff6a3d'], ['bigtail']],
  ['carp', 'Carp', 'pond', 1, 0, 'std', ['#a08a4e', '#e6d39a', '#7d6a35'], ['whiskers', 'scales']],
  ['catfish', 'Catfish', 'pond', 1, 0, 'long', ['#6b6f72', '#b9b4a6', '#4d5154'], ['whiskers']],
  ['koi', 'Koi', 'pond', 2, 0, 'std', ['#fbf6ec', '#ffffff', '#f2f0ea'], ['spots:#e8532f', 'bigtail']],
  ['trout', 'Rainbow Trout', 'pond', 2, 0, 'long', ['#7f9c6e', '#efe6cf', '#6c8a5c'], ['band:#e97a8c', 'spots:#3d4a35']],
  ['pike', 'Pike', 'pond', 2, 0, 'long', ['#5f8a3e', '#dfe7b0', '#4f7433'], ['spots:#d9e59a']],
  ['clownfish', 'Clownfish', 'reef', 1, 0, 'std', ['#f47a20', '#f9a04a', '#f47a20'], ['stripes:#ffffff']],
  ['bluetang', 'Blue Tang', 'reef', 1, 0, 'std', ['#2f6fe0', '#5a92f0', '#1b3f8c'], ['tailcolor:#f6d23c', 'band:#16244d']],
  ['butterfly', 'Butterflyfish', 'reef', 1, 0, 'tall', ['#f6d23c', '#fff0a0', '#f2b81c'], ['eyestripe']],
  ['angelfish', 'Angelfish', 'reef', 2, 0, 'tall', ['#d8dde6', '#ffffff', '#b6bdc9'], ['stripes:#30343d', 'longfins']],
  ['puffer', 'Pufferfish', 'reef', 2, 0, 'round', ['#e8c66a', '#fff4cc', '#c9a447'], ['spots:#6b5a2a', 'spikes']],
  ['parrotfish', 'Parrotfish', 'reef', 2, 0, 'std', ['#2ec4b6', '#9df0e0', '#f07ab0'], ['beak', 'scales']],
  ['tuna', 'Tuna', 'ocean', 2, 0, 'torpedo', ['#2b4a7a', '#d8dde6', '#f2c230'], []],
  ['swordfish', 'Swordfish', 'ocean', 3, 2, 'torpedo', ['#4a5f86', '#cfd6e2', '#3b4c6c'], ['sword']],
  ['hammerhead', 'Hammerhead Shark', 'ocean', 3, 2, 'shark', ['#8b97a5', '#e4e8ec', '#717d8b'], ['hammer']],
  ['manta', 'Manta Ray', 'ocean', 3, 2, 'ray', ['#2f3542', '#e9edf2', '#232833'], []],
  ['sunfish', 'Ocean Sunfish', 'ocean', 3, 2, 'sunfish', ['#a9b2bb', '#e3e7ea', '#8b949d'], []],
  ['whaleshark', 'Whale Shark', 'ocean', 5, 4, 'shark', ['#33527a', '#e4e8ec', '#28415f'], ['spots:#ffffff', 'big']],
  ['lantern', 'Lanternfish', 'deep', 2, 0, 'long', ['#3b4d6b', '#8fa1bd', '#2b3a52'], ['glow']],
  ['angler', 'Anglerfish', 'deep', 3, 2, 'round', ['#5a3e36', '#7d5a4e', '#3f2a24'], ['lure', 'teeth']],
  ['gulper', 'Gulper Eel', 'deep', 3, 2, 'eel', ['#2a2433', '#4a3f5c', '#1d1824'], ['bigmouth', 'glowtail']],
  ['oarfish', 'Oarfish', 'deep', 5, 4, 'eel', ['#c9d2dc', '#eef2f6', '#e84a3c'], ['crest']],
  ['lungfish', 'Lungfish', 'ancient', 3, 2, 'long', ['#7a6a4a', '#b9a77c', '#5f5138'], ['spots:#4a3f2a', 'lobefins']],
  ['sturgeon', 'Sturgeon', 'ancient', 3, 2, 'long', ['#7d8791', '#cfd5da', '#5d6670'], ['ridge', 'whiskers']],
  ['coelacanth', 'Coelacanth', 'ancient', 5, 5, 'std', ['#3e5f8a', '#6f8fb6', '#2f4a6e'], ['spots:#d7e2ef', 'lobefins', 'big']],
  ['dunkle', 'Dunkleosteus', 'ancient', 5, 5, 'std', ['#5d6b52', '#a5ad8f', '#4a5541'], ['armor', 'teeth', 'big']],
  ['megalodon', 'Megalodon', 'ancient', 5, 5, 'shark', ['#5f6b78', '#dfe3e7', '#4b5560'], ['teeth', 'big']],
].map(([id, name, album, words, price, shape, c, feat]) => ({ id, name, album, words, price, shape, c, feat }));
const FISH_BY = Object.fromEntries(FISH.map(f => [f.id, f]));
const FISH_ODDS = { 1: 45, 2: 30, 3: 15, 5: 10 }, FISH_LINE = 2;
const fishState = () => (S.fish = S.fish || { caught: {}, albums: {}, earned: 0 });

// ---- drawing a fish: shapes on a small pixel canvas, a dark outline, then shown big and crisp ----
const FISH_IMG = {};
function fishURL(f, shadow) {
  const key = f.id + (shadow ? '-s' : ''); if (FISH_IMG[key]) return FISH_IMG[key];
  const W = 72, H = 44, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const [body, belly, fin] = f.c, fe = n => f.feat.find(s => s.split(':')[0] === n), col = n => (fe(n) || '').split(':')[1];
  const poly = (pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const ell = (cx, cy, rx, ry, color) => { x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
  let hx = 52, hy = 21, eye = [56, 18], mouth = [62, 23];       // head, eye, mouth (the fish faces right)
  const s = f.shape;
  if (s === 'ray') {
    poly([[36, 4], [66, 24], [36, 30], [6, 24]], body); poly([[36, 30], [30, 42], [33, 30]], fin);
    poly([[60, 22], [68, 16], [66, 25]], fin); poly([[24, 24], [36, 28], [48, 24], [36, 26]], belly); eye = [52, 18]; mouth = null;
  } else {
    const B = { std: [34, 22, 20, 11], tall: [36, 22, 15, 15], round: [36, 23, 15, 13], long: [36, 22, 25, 7], eel: [36, 22, 30, 5], torpedo: [36, 22, 24, 9], shark: [36, 23, 25, 9], sunfish: [36, 22, 16, 16] }[s];
    const [bx, by, rx, ry] = B; hx = bx + rx - 4; hy = by - 1; eye = [bx + rx - 7, by - Math.max(3, ry * 0.4)]; mouth = [bx + rx, by + 1];
    const tx = bx - rx + 2;                                       // where the tail joins
    if (s === 'sunfish') { poly([[bx - 6, by - 14], [bx + 2, by - 16], [bx - 2, 2], [bx - 8, 3]], fin); poly([[bx - 6, by + 14], [bx + 2, by + 16], [bx - 2, 42], [bx - 8, 41]], fin); poly([[tx, by - 12], [tx - 4, by], [tx, by + 12], [tx + 3, by]], fin); }
    else if (s === 'shark' || s === 'torpedo') { poly([[tx + 2, by], [tx - 10, by - 14], [tx - 6, by], [tx - 10, by + 10]], fin); poly([[bx - 4, by - ry + 1], [bx + 4, by - ry - 11], [bx + 8, by - ry + 1]], fin); poly([[bx + 4, by + ry - 2], [bx - 2, by + ry + 7], [bx + 10, by + ry - 1]], fin); }
    else if (s === 'eel') { poly([[tx, by - 2], [tx - 8, by - 5], [tx - 8, by + 5], [tx, by + 2]], fin); }
    else { const big = fe('bigtail') ? 1.6 : 1; poly([[tx + 3, by], [tx - 12 * big, by - 11 * big], [tx - 8 * big, by], [tx - 12 * big, by + 11 * big]], fe('tailcolor') ? col('tailcolor') : fin); }
    if (s === 'tall' || fe('longfins')) { poly([[bx - 8, by - ry + 2], [bx + 2, by - ry - 12], [bx + 8, by - ry + 2]], fin); poly([[bx - 8, by + ry - 2], [bx + 2, by + ry + 12], [bx + 8, by + ry - 2]], fin); }
    else if (s === 'std' || s === 'round' || s === 'long') poly([[bx - 6, by - ry + 2], [bx + 2, by - ry - 6], [bx + 8, by - ry + 2]], fin);
    if (fe('crest')) poly([[bx - rx + 2, by - ry + 1], [bx + rx - 2, by - ry - 5], [bx + rx - 4, by - ry + 2]], fin);
    if (fe('ridge')) for (let i = -18; i <= 14; i += 8) poly([[bx + i, by - ry + 1], [bx + i + 3, by - ry - 4], [bx + i + 6, by - ry + 1]], '#e9edf0');
    if (fe('sword')) poly([[bx + rx - 2, by - 2], [71, by - 1], [bx + rx - 2, by + 1]], '#c9d0da');
    ell(bx, by, rx, ry, body);
    x.save(); x.beginPath(); x.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2); x.clip();
    x.fillStyle = belly; x.fillRect(bx - rx, by + ry * 0.25, rx * 2, ry);
    if (fe('band')) { x.fillStyle = col('band'); x.fillRect(bx - rx, by - 2, rx * 2, 3); }
    if (fe('stripes')) { x.fillStyle = col('stripes'); for (const k of [0.35, 0.65]) x.fillRect(bx - rx + rx * 2 * k - 2, by - ry, 4, ry * 2); }
    if (fe('eyestripe')) { x.fillStyle = '#2b2622'; x.fillRect(bx + rx - 11, by - ry, 3, ry * 2); }
    if (fe('spots')) { x.fillStyle = col('spots'); for (let i = 0; i < 9; i++) { const a = hash(i * 31 + 7), b = hash(i * 57 + 11); x.fillRect(bx - rx + 4 + a * (rx * 2 - 10), by - ry + 2 + b * (ry * 1.4), 2, 2); } }
    if (fe('scales')) { x.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 12; i++) x.fillRect(bx - rx + 5 + (i % 6) * 5, by - 3 + Math.floor(i / 6) * 4, 2, 1); }
    if (fe('armor')) { x.fillStyle = '#8c8f86'; x.fillRect(bx + rx - 14, by - ry, 14, ry * 2); }
    if (fe('glow')) { x.fillStyle = '#9ff2ff'; for (let i = 0; i < 5; i++) x.fillRect(bx - rx + 8 + i * 8, by + 3, 2, 2); }
    x.restore();
    if (fe('hammer')) poly([[hx - 2, by - 9], [hx + 5, by - 9], [hx + 5, by + 6], [hx - 2, by + 6]], body), eye = [hx + 3, by - 7];
    if (fe('beak')) poly([[mouth[0] - 2, by - 2], [mouth[0] + 3, by + 1], [mouth[0] - 2, by + 3]], '#f3f0e6');
    if (fe('bigmouth')) poly([[bx + rx - 10, by - 1], [71, by - 7], [71, by + 7]], '#4a3f5c');
    if (fe('lobefins')) { ell(bx - 2, by + ry, 4, 3, fin); ell(bx + 8, by + ry - 1, 4, 3, fin); }
    if (fe('spikes')) { x.fillStyle = belly; for (let i = 0; i < 6; i++) x.fillRect(bx - rx + 4 + i * 5, by - ry - 2, 1, 2); }
    if (fe('lure')) { x.strokeStyle = '#3f2a24'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx - 4, by - ry + 1); x.quadraticCurveTo(hx + 6, by - ry - 10, hx + 10, by - ry - 2); x.stroke(); ell(hx + 10, by - ry - 1, 2.5, 2.5, '#fff3a0'); }
    if (fe('glowtail')) ell(tx - 7, by, 2.5, 2.5, '#ff7ab0');
  }
  if (fe('whiskers')) { x.strokeStyle = '#3a3226'; x.lineWidth = 1; x.beginPath(); x.moveTo(mouth[0] - 2, mouth[1]); x.lineTo(mouth[0] + 4, mouth[1] + 6); x.moveTo(mouth[0] - 4, mouth[1]); x.lineTo(mouth[0], mouth[1] + 8); x.stroke(); }
  if (fe('teeth') && mouth) { x.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) x.fillRect(mouth[0] - 7 + i * 3, mouth[1] - 1, 1, 2); }
  // crisp pixels: no half-see-through edges, then a dark outline round everything
  const im = x.getImageData(0, 0, W, H), d = im.data, solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { solid[i] = d[i * 4 + 3] > 110 ? 1 : 0; d[i * 4 + 3] = solid[i] ? 255 : 0; }
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
    const i = yy * W + xx; if (solid[i]) continue;
    if ((xx > 0 && solid[i - 1]) || (xx < W - 1 && solid[i + 1]) || (yy > 0 && solid[i - W]) || (yy < H - 1 && solid[i + W])) { d[i * 4] = 43; d[i * 4 + 1] = 29; d[i * 4 + 2] = 20; d[i * 4 + 3] = 255; }
  }
  if (shadow) for (let i = 0; i < W * H; i++) if (d[i * 4 + 3]) { d[i * 4] = 60; d[i * 4 + 1] = 70; d[i * 4 + 2] = 90; }
  x.putImageData(im, 0, 0);
  if (!shadow) {                                                  // the eye goes on last, over the outline pass
    x.fillStyle = '#ffffff'; x.fillRect(Math.round(eye[0]) - 1, Math.round(eye[1]) - 1, 3, 3); x.fillStyle = '#16110c'; x.fillRect(Math.round(eye[0]), Math.round(eye[1]), 2, 2);
  }
  return FISH_IMG[key] = c.toDataURL();
}
const fishImg = (f, cls = '', shadow = false) => `<img class="fishimg ${cls}" src="${fishURL(f, shadow)}" alt="">`;

// ---- which fish bites ----
function pickFish() {
  let r = Math.random() * 100, tier = 1;
  for (const t of [1, 2, 3, 5]) { if (r < FISH_ODDS[t]) { tier = t; break; } r -= FISH_ODDS[t]; }
  const pool = FISH.filter(f => f.words === tier); return pool[Math.floor(Math.random() * pool.length)];
}
// ---- the words: Mistake notebook first, then the daily lessons' next new words, then learned ones ----
function fishNextWord(used) {
  const ok = id => okWord(BY_ID[id]) && !BY_ID[id].lab && !used.has(id);
  const mis = Object.keys(S.mistakes).filter(ok).sort((a, b) => (S.mistakes[a] < S.mistakes[b] ? -1 : 1));
  if (mis.length) return { id: mis[0], kind: 'mistake' };
  const start = (S.place && S.place.pos) || 0;
  for (const id of [...ORDER.slice(start), ...ORDER.slice(0, start)]) if (ok(id) && !S.seen[id]) return { id, kind: 'new' };
  const old = ORDER.filter(id => ok(id) && S.seen[id]); return { id: old[Math.floor(Math.random() * old.length)], kind: 'practice' };
}

// ---- the fishing screen ----
let FISHING = null;
function renderFishing() {
  const F = fishState(), n = Object.keys(F.caught).length, mis = Object.keys(S.mistakes).filter(id => okWord(BY_ID[id]) && !BY_ID[id].lab).length;
  FISHING = null;
  $('#fishBody').innerHTML = `<div class="panel fishwater idle"><div class="bobber" aria-hidden="true"></div><p class="fishmsg">The river is calm. Cast your line!</p></div>
    <div class="row center"><button class="btn go big" id="fishCast">Cast your line</button><button class="btn" id="fishAqua">Aquarium (${n}/${FISH.length} kinds)</button></div>
    <p class="muted small center">${mis ? `The words come from your Mistake notebook first (${mis} to fix).` : 'Your Mistake notebook is empty, so the words are the next new ones from your lessons.'}
      Easy fish need 1 word, bigger ones 2, precious ones 3 and very rare ones 5. Two misses and the fish gets away!</p>`;
  $('#fishCast').addEventListener('click', fishCast); $('#fishAqua').addEventListener('click', () => route('aqua'));
}
function fishCast() {
  const f = pickFish();
  FISHING = { f, need: f.words, got: 0, line: FISH_LINE, used: new Set(), word: null, typed: '', busy: true };
  SFX.tap();
  $('#fishBody').innerHTML = `<div class="panel fishwater casting"><div class="bobber" aria-hidden="true"></div><p class="fishmsg">Waiting for a bite\u2026</p></div>`;
  setTimeout(() => { if (FISHING && FISHING.f === f) fishBite(); }, 1400);
}
function fishBite() {
  const Fi = FISHING; Fi.busy = false; SFX.shoot();
  Fi.word = fishNextWord(Fi.used); Fi.used.add(Fi.word.id); Fi.typed = '';
  renderFishTurn(true);
}
const stars = n => '\u2b50'.repeat(n);
function renderFishTurn(first) {
  const Fi = FISHING, f = Fi.f, w = BY_ID[Fi.word.id];
  const size = f.words >= 5 ? 'huge' : f.words >= 3 ? 'big' : f.words >= 2 ? 'mid' : 'small';
  $('#fishBody').innerHTML = `<div class="panel fishwater biting">
      <div class="fishshadow ${size}">${fishImg(f, '', true)}</div>
      <p class="fishmsg">${first ? (f.words >= 5 ? 'Something HUGE is biting!' : f.words >= 3 ? 'Something big is biting!' : 'A fish is biting!') : 'Keep reeling!'}</p>
      <div class="reel"><span>Reel: <b>${Fi.got} / ${Fi.need}</b> ${stars(f.words)}</span><span>Line: ${'\u2764\ufe0f'.repeat(Fi.line)}${'\ud83e\udd0d'.repeat(FISH_LINE - Fi.line)}</span></div>
    </div>
    ${Fi.word.kind === 'mistake' ? '<p class="center small muted">From your Mistake notebook</p>' : Fi.word.kind === 'new' ? '<p class="center small muted">A new word from your lessons</p>' : ''}
    ${hearBtns(w.w)}${cueLine(w)}
    <div class="panel spell"><p class="muted center">Spell the word to reel it in</p><div class="typed" id="fTyped" aria-live="polite"></div></div>
    <div class="kb" id="fKb">${KB.map((row, i) => `<div class="kbrow">${i === 2 ? '<button class="key wide" data-k="back">Back</button>' : ''}${[...row].map(ch => `<button class="key" data-k="${ch}">${ch}</button>`).join('')}${i === 2 ? '<button class="key" data-k="\'" aria-label="apostrophe">\'</button><button class="key wide go" data-k="enter">Reel!</button>' : ''}</div>`).join('')}</div>
    <div class="fb" id="fFb" aria-live="polite"></div>`;
  wireHear(w);
  $('#fKb').addEventListener('click', e => { const k = e.target.closest('.key'); if (k) fishKey(k.dataset.k); });
  fishTyped(); setTimeout(() => say(hearText(w)), 300);
}
function fishTyped(state, correct) {
  const el = $('#fTyped'); if (!el) return;
  el.innerHTML = [...FISHING.typed].map((ch, i) => `<span class="tile ${state === 'ok' ? 'ok' : state === 'no' ? (correct && correct[i] && correct[i].toLowerCase() === ch ? '' : 'no') : ''}">${esc(ch)}</span>`).join('') + (state ? '' : '<span class="tile caret"></span>');
}
function fishKey(k) {
  const Fi = FISHING; if (!Fi || Fi.busy || !Fi.word || currentScreen !== 'fish') return;
  if (k === 'back') Fi.typed = Fi.typed.slice(0, -1);
  else if (k === 'enter') return fishCheck();
  else if (/^[a-z']$/.test(k) && Fi.typed.length < 18) { Fi.typed += k; SFX.tap(); }
  fishTyped();
}
function fishCheck() {
  const Fi = FISHING; if (!Fi.typed) { toast('Type the word first.'); return; }
  Fi.busy = true; const id = Fi.word.id, w = BY_ID[id], t = today();
  const ok = w.alt.includes(Fi.typed.toLowerCase().replace(/\u2019/g, "'"));
  fishTyped(ok ? 'ok' : 'no', w.w);
  if (ok) {                                                       // counts like a word learned in the daily lessons
    delete S.mistakes[id]; S.seen[id] = 1; noteWeekWords(1);
    const W = weekOf(t); S.wkSp = S.wkSp || {}; (S.wkSp[W] = S.wkSp[W] || {})[id] = 1;
    Fi.got++; save(); SFX.good();
    if (Fi.got >= Fi.need) return setTimeout(fishLanded, 700);
    $('#fFb').innerHTML = `<span class="good">${icon('check')} Got it! Reel in more\u2026</span>`;
    setTimeout(() => { Fi.word = fishNextWord(Fi.used); Fi.used.add(Fi.word.id); Fi.typed = ''; Fi.busy = false; renderFishTurn(false); }, 900);
  } else {
    S.mistakes[id] = t; S.seen[id] = 1;
    const W = weekOf(t); S.wkMiss = S.wkMiss || {}; const m = S.wkMiss[W] = S.wkMiss[W] || {}; m[id] = (m[id] || 0) + 1;
    Fi.line--; save(); SFX.bad();
    $('#fFb').innerHTML = `<div class="answer"><span class="badtxt">${icon('cross')} The line slipped! The right spelling is</span><div class="typed">${[...w.w].map(c => `<span class="tile ok">${esc(c)}</span>`).join('')}</div><p class="muted small">This word goes into your Mistake notebook.</p></div>
      <button class="btn go" id="fNext">${Fi.line > 0 ? 'Keep reeling' : 'Oh no\u2026'}</button>`;
    $('#fNext').addEventListener('click', () => {
      if (Fi.line <= 0) return fishLost();
      Fi.word = fishNextWord(Fi.used); Fi.used.add(Fi.word.id); Fi.typed = ''; Fi.busy = false; renderFishTurn(false);
    });
    $('#fNext').focus(); say(hearText(w));
  }
}
function fishLost() {
  const f = FISHING.f; FISHING = null;
  $('#fishBody').innerHTML = `<div class="panel fishwater idle"><div class="fishshadow ${f.words >= 3 ? 'big' : 'mid'} away">${fishImg(f, '', true)}</div><p class="fishmsg">It got away! Try again.</p></div>
    <div class="row center"><button class="btn go big" id="fishCast">Cast again</button><button class="btn" id="fishAqua">Aquarium</button></div>`;
  $('#fishCast').addEventListener('click', fishCast); $('#fishAqua').addEventListener('click', () => route('aqua'));
}
function fishLanded() {
  const f = FISHING.f, F = fishState(), first = !F.caught[f.id]; FISHING = null;
  F.caught[f.id] = (F.caught[f.id] || 0) + 1;
  let pay = f.price; if (pay) { S.coins += pay; S.earned += pay; F.earned = (F.earned || 0) + pay; }
  const done = FISH_ALBUMS.filter(a => !F.albums[a.id] && FISH.filter(x => x.album === a.id).every(x => F.caught[x.id]));
  done.forEach(a => { F.albums[a.id] = 1; S.coins += a.prize; S.earned += a.prize; F.earned += a.prize; });
  save(); renderHud(); SFX.coin(); if (first || done.length) setTimeout(SFX.fanfare, 200);
  const al = FISH_ALBUMS.find(a => a.id === f.album);
  $('#fishBody').innerHTML = `<div class="panel fishcatch">
      ${first ? '<span class="newtag">New</span>' : ''}
      <div class="fishbig">${fishImg(f)}</div>
      <h2 class="center">You caught a ${esc(f.name)}!</h2>
      <p class="center">${stars(f.words)} \u00b7 ${esc(al.name)} album</p>
      ${pay ? `<p class="good center">The aquarium pays you ${coinAmt(pay)} for it!</p>` : `<p class="center muted">It swims off to your aquarium.</p>`}
      ${done.map(a => `<p class="good center big">\ud83c\udf89 You finished the <b>${esc(a.name)}</b> album! ${coinAmt(a.prize)}</p>`).join('')}
    </div>
    <div class="row center"><button class="btn go big" id="fishCast">Cast again</button><button class="btn" id="fishAqua">Aquarium</button></div>`;
  $('#fishCast').addEventListener('click', fishCast); $('#fishAqua').addEventListener('click', () => route('aqua'));
}
// ---- the aquarium: every fish you have caught, album by album ----
function renderAqua() {
  const F = fishState(), kinds = Object.keys(F.caught).length;
  $('#aquaBody').innerHTML = `<div class="panel aquatop"><p><b>${kinds}</b> of <b>${FISH.length}</b> kinds of fish \u00b7 the aquarium has paid you ${coinAmt(F.earned || 0)}</p>
      <p class="muted small">Precious fish (3 words) sell for $2, very rare ones (5 words) for $3\u20135. Finish an album for a prize. Catch fish at Riverside Park!</p>
      <button class="btn go" id="aquaFish">Go fishing</button></div>`
    + FISH_ALBUMS.map(a => { const list = FISH.filter(x => x.album === a.id), got = list.filter(x => F.caught[x.id]).length;
      return `<div class="panel aquatank"><h2 class="shophead">${esc(a.name)} <small class="muted">${got} / ${list.length}</small> ${F.albums[a.id] ? `<span class="good small">\u2713 prize ${coinAmt(a.prize)} collected</span>` : `<span class="small muted">Finish it: ${coinAmt(a.prize)}</span>`}</h2>
        <p class="muted small">${esc(a.note)}</p>
        <div class="fishgrid">${list.map(x => { const n = F.caught[x.id] || 0;
          return `<div class="fishcard ${n ? 'got' : 'no'}">${fishImg(x, '', !n)}<b>${n ? esc(x.name) : '???'}</b><small>${stars(x.words)}${n > 1 ? ` \u00b7 \u00d7${n}` : ''}</small></div>`; }).join('')}</div></div>`; }).join('');
  $('#aquaFish').addEventListener('click', () => route('fish'));
}
function initFish() {
  document.addEventListener('keydown', e => {
    if (currentScreen !== 'fish' || !FISHING || !$('#modal').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') { const nb = $('#fNext'); e.preventDefault(); if (nb) nb.click(); else fishKey('enter'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); fishKey('back'); return; }
    if (e.key === ' ' && FISHING.word) { e.preventDefault(); say(hearText(BY_ID[FISHING.word.id])); return; }
    if (/^[a-zA-Z']$/.test(e.key)) fishKey(e.key.toLowerCase());
  });
}
