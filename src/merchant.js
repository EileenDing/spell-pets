// ================= THE TRAVELING MERCHANT (Dec 21, 2026) =================
// Once a week, on a surprise day, the turtle's cart stands in Pet Town's Rest Area (all day, for everyone in the family:
// the day comes from the week itself). Since Dec 21, 2026 it brings puzzle pieces: 2 or 3 each visit, picked by luck
// from the pieces you don't have yet. A piece costs $4. Bargain once: half the time the merchant takes 5% off. Keep
// bargaining and the merchant asks a spelling question (your most-missed words): each right answer takes 5% more off,
// at most 3 questions. 6 puzzles of 9 pieces (sets5.js); a finished puzzle makes a window or a figurine for your home.
// Its picture: town/merchant-en|zh.webp.
//   S.merch = { w: <Monday>, got: { '<puzzle>:<piece>': 1 }, hag: { step, off, q, used }, seen: <day of the note> }
//   S.puz = { got: { '<puzzle>:<piece>': 1 }, made: { <puzzle>: <day> } }
const PIECE_PRICE = 4, PUZ_N = 9;
function merchHash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function merchRng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const merchDay = W => shiftDay(W, merchHash('merchant ' + W) % 7);            // the surprise day of week W
const merchHere = () => merchDay(weekOf(today())) === today() || (typeof isTester === 'function' && isTester() && S.merchTest === today());   // Test profile: any day
function merchState() {
  const W = weekOf(today()); if (!S.merch || S.merch.w !== W) S.merch = { w: W, got: {}, hag: { step: 0, off: 0, q: 0, used: [] }, seen: (S.merch || {}).seen };
  S.merch.hag = S.merch.hag || { step: 0, off: 0, q: 0, used: [] };
  return S.merch;
}
const puzState = () => (S.puz = S.puz || { got: {}, made: {} });
const piecePrice = () => Math.round(PIECE_PRICE * (1 - merchState().hag.off / 100) * 10) / 10;
// this visit's pieces: by luck (the same for this player all day), from the ones they don't have yet
function merchGoods() {
  const M = merchState(), U = puzState(), rnd = merchRng(merchHash('pieces ' + M.w + ' ' + (PROFILE ? PROFILE.id : '')));
  const all = PUZZLES.flatMap(p => Array.from({ length: PUZ_N }, (_, i) => p.k + ':' + i));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const n = 2 + (rnd() < 0.5 ? 1 : 0);
  return all.filter(c => M.got[c] || !U.got[c]).slice(0, n);
}
const pieceHtml = (code, cls = '') => { const [k, i] = code.split(':'), c = +i % 3, r = Math.floor(+i / 3);
  return `<span class="piece ${cls}" style="background-image:url(${imgSrc('puz-' + k)});background-position:${c * 50}% ${r * 50}%"></span>`; };
// the merchant's spelling questions: the words missed most (this week and before), then hard words already met
function hagWord() {
  const used = new Set(merchState().hag.used), n = {};
  Object.values(S.wkMiss || {}).forEach(wk => Object.entries(wk).forEach(([id, c]) => { n[id] = (n[id] || 0) + c; }));
  Object.keys(S.mistakes || {}).forEach(id => { n[id] = (n[id] || 0) + 1; });
  const ok = id => BY_ID[id] && !BY_ID[id].lab && BY_ID[id].d && BY_ID[id].d.length >= 3 && !used.has(id);
  const missed = Object.keys(n).filter(ok).sort((a, b) => n[b] - n[a]);
  if (missed.length) return missed[0];
  const seen = ORDER.filter(id => S.seen[id] && ok(id)); return seen.length ? seen[seen.length - 1 - Math.floor(Math.random() * Math.min(20, seen.length))] : ORDER.find(ok);
}
let MERCH_Q = null, MERCH_MSG = '';
function openMerchant() {
  if (!merchHere()) {
    SFX.tap();
    openModal(`<div class="merchtop"><img class="merchpic" src="town/merchant-${S.mapLang === 'zh' ? 'zh' : 'en'}.webp" alt=""><div><h2 class="mtitle">The Rest Area</h2>
      <p>The traveling merchant comes once a week, on a surprise day, with puzzle pieces. Come back and look!</p></div></div>
      <div class="row"><button class="btn go" id="merchPuz">My puzzles</button><button class="btn" id="merchClose">OK</button></div>`);
    $('#merchClose').addEventListener('click', () => closeModal(true)); $('#merchPuz').addEventListener('click', openPuzzles); return;
  }
  const M = merchState(), H = M.hag, goods = merchGoods(), price = piecePrice(), p = PUZZLES;
  const card = c => { const got = M.got[c], P = p.find(x => x.k === c.split(':')[0]);
    return `<div class="card ${got ? 'owned' : ''}"><div class="prevbox">${pieceHtml(c, 'big')}</div><b>Puzzle piece</b><span class="muted small">${esc(P.name)}</span>
      ${got ? `<span class="ownedtag">${icon('check')} Bought</span>` : `${H.off ? `<span class="muted small"><s>$${PIECE_PRICE}</s></span>` : ''}<button class="btn ${S.coins >= price ? 'go' : 'off'}" data-merch="${c}">${icon('coin', 'coin')} $${money(price)}</button>`}</div>`; };
  const left = goods.some(c => !M.got[c]);
  const hag = !left ? '' : MERCH_Q ? (() => { const w = BY_ID[MERCH_Q.id];
      return `<div class="panel hagq"><p><b>"Spell it right and I'll take 5% more off!"</b> Question ${H.q + 1} of 3</p>${hearBtns(w.w)}
        <div class="opts">${MERCH_Q.opts.map((o, i) => `<button class="btn opt" data-hag="${esc(o)}"><b>${i + 1}</b>${esc(o)}</button>`).join('')}</div></div>`; })()
    : `<div class="row hagrow">${H.step === 0 ? '<button class="btn" id="hagGo">\ud83e\udd1d Bargain</button>' : H.q < 3 ? '<button class="btn" id="hagGo">\ud83e\udd1d Keep bargaining</button>' : ''}
        <span class="muted small">${H.off ? `Your price: <b>${H.off}% off</b>. ` : ''}${H.step && H.q >= 3 ? "That's my best price!" : ''}</span></div>`;
  openModal(`<div class="merchtop"><img class="merchpic" src="town/merchant-${S.mapLang === 'zh' ? 'zh' : 'en'}.webp" alt=""><div><h2 class="mtitle">The Traveling Merchant</h2>
      <p>"Hello! Puzzle pieces from faraway places, only here today! Collect all 9 of a puzzle to make something special for your home."</p></div></div>
    ${MERCH_MSG ? `<p class="center hagmsg">${MERCH_MSG}</p>` : ''}
    ${goods.length ? `<div class="shopgrid merchgrid">${goods.map(card).join('')}</div>` : '<p class="center">"You have every piece I could find! Amazing."</p>'}
    ${hag}
    <div class="row"><button class="btn go" id="merchPuz">My puzzles</button><button class="btn" id="merchClose">Goodbye!</button></div>`);
  MERCH_MSG = '';
  $('#merchClose').addEventListener('click', () => { MERCH_Q = null; closeModal(true); });
  $('#merchPuz').addEventListener('click', openPuzzles);
  $('#modalBody').querySelectorAll('[data-merch]').forEach(b => b.addEventListener('click', () => merchBuy(b.dataset.merch)));
  const hg = $('#hagGo'); if (hg) hg.addEventListener('click', haggle);
  if (MERCH_Q) { wireHear(BY_ID[MERCH_Q.id]); setTimeout(() => say(hearText(BY_ID[MERCH_Q.id])), 300);
    $('#modalBody').querySelectorAll('[data-hag]').forEach(b => b.addEventListener('click', () => hagAnswer(b.dataset.hag))); }
}
function haggle() {
  const H = merchState().hag;
  if (H.step === 0) {                                                   // first try: half the time, 5% off
    H.step = 1; if (Math.random() < 0.5) { H.off += 5; MERCH_MSG = '"Hmm... all right, 5% off, just for you!"'; SFX.coin(); } else { MERCH_MSG = '"Oh no, my prices are already fair!" Keep bargaining?'; SFX.bad(); }
    save(); return openMerchant();
  }
  if (H.q >= 3) return;
  const id = hagWord(); if (!id) { MERCH_MSG = "That's my best price!"; return openMerchant(); }
  const w = BY_ID[id]; MERCH_Q = { id, opts: shuffle([w.w, ...w.d.slice(0, 3)]) }; openMerchant();
}
function hagAnswer(o) {
  const H = merchState().hag, Q = MERCH_Q; if (!Q) return; const w = BY_ID[Q.id];
  H.q++; H.used.push(Q.id); MERCH_Q = null;
  if (w.alt.includes(o.toLowerCase()) || o === w.w) { H.off += 5; MERCH_MSG = `"Right, it's <b>${esc(w.w)}</b>! Another 5% off."`; SFX.good(); }
  else { MERCH_MSG = `"Not quite! It's spelled <b>${esc(w.w)}</b>." No discount this time.`; SFX.bad(); S.mistakes[Q.id] = today(); }
  save(); openMerchant();
}
function merchBuy(code) {
  const M = merchState(), U = puzState(); if (M.got[code] || !merchHere()) return;
  const price = piecePrice();
  if (S.coins < price) { toast(`You need $${money(price - S.coins)} more.`); return; }
  S.coins = Math.round((S.coins - price) * 10) / 10; M.got[code] = 1; U.got[code] = 1;
  save(); renderHud(); SFX.coin();
  const k = code.split(':')[0], P = PUZZLES.find(x => x.k === k), have = Array.from({ length: PUZ_N }, (_, i) => U.got[k + ':' + i]).filter(Boolean).length;
  MERCH_MSG = have >= PUZ_N ? `\ud83c\udf89 You have all 9 pieces of the ${esc(P.name)} puzzle! Open My puzzles to make it.` : `A piece of the ${esc(P.name)} puzzle! You have ${have} of 9.`;
  openMerchant();
}
// ---- the puzzle book: what you have, and making the finished ones ----
function openPuzzles() {
  const U = puzState();
  openModal(`<h2 class="mtitle">My puzzles</h2><p class="center muted">The traveling merchant brings pieces. All 9 make a window or a figurine for your home.</p>
    <div class="puzgrid">${PUZZLES.map(p => { const have = Array.from({ length: PUZ_N }, (_, i) => !!U.got[p.k + ':' + i]), n = have.filter(Boolean).length, made = U.made[p.k];
      return `<div class="puzcard ${made ? 'made' : ''}"><div class="puzboard">${have.map((h, i) => h ? pieceHtml(p.k + ':' + i) : '<span class="piece none">?</span>').join('')}</div>
        <b>${esc(p.name)}</b><span class="small muted">${p.kind === 'window' ? 'A window' : 'A figurine'} \u00b7 ${n} / ${PUZ_N} pieces</span>
        ${made ? `<span class="ownedtag">${icon('check')} Made</span>` : n >= PUZ_N ? `<button class="btn go" data-make="${p.k}">Make it!</button>` : ''}</div>`; }).join('')}</div>
    <div class="row"><button class="btn" id="puzClose">Close</button>${merchHere() ? '<button class="btn" id="puzBack">Back to the cart</button>' : ''}</div>`);
  $('#puzClose').addEventListener('click', () => closeModal(true));
  const bk = $('#puzBack'); if (bk) bk.addEventListener('click', openMerchant);
  $('#modalBody').querySelectorAll('[data-make]').forEach(b => b.addEventListener('click', () => makePuzzle(b.dataset.make)));
}
function makePuzzle(k) {
  const U = puzState(), P = PUZZLES.find(x => x.k === k); if (!P || U.made[k]) return;
  if (Array.from({ length: PUZ_N }, (_, i) => U.got[k + ':' + i]).filter(Boolean).length < PUZ_N) return;
  U.made[k] = today(); const me = S.pets[S.active];
  S.owned['f-' + P.item] = boughtF(P.item) + 1; if (me) { me.room = me.room || defaultRoom(); placeItem(me.room, P.item, true); }
  save(); SFX.fanfare();
  openModal(`<div class="center"><h2 class="mtitle">You made the ${esc(P.name)}!</h2><div class="prevbox tall"><img class="prev furn" src="${imgSrc('it-' + P.item)}" alt=""></div>
    <p>${me ? `It's in ${esc(me.name)}'s home now. Move it around in Decorate.` : 'Find it in Decorate.'}</p><div class="row"><button class="btn go" id="puzOk">Yay!</button></div></div>`);
  $('#puzOk').addEventListener('click', openPuzzles);
}
// on the map: the cart stands in the Rest Area on its day
const MERCH_IMG = {};
function drawMerchant(c, t) {
  if (!merchHere()) return;
  const lang = S.mapLang === 'zh' ? 'zh' : 'en';
  if (!MERCH_IMG[lang]) { const im = new Image(); im.src = 'town/merchant-' + lang + '.webp'; MERCH_IMG[lang] = im; }
  const im = MERCH_IMG[lang]; if (!im.complete || !im.naturalWidth) return;
  const w = 200, h = w * im.naturalHeight / im.naturalWidth, bob = Math.sin(t / 500) * 1.5;
  c.drawImage(im, 1022 - w / 2, 640 - h + bob, w, h);
}
// the first time each day it is here: a note on the home screen
function merchNotice() {
  if (!merchHere() || !PROFILE) return; const M = merchState(); if (M.seen === today()) return;
  M.seen = today(); save();
  setTimeout(() => toast(S.mapLang === 'zh' ? '\u6d41\u52a8\u5546\u4eba\u4eca\u5929\u6765\u5230\u4e86\u5c0f\u9547\u7684\u4f11\u606f\u533a\uff01' : 'The traveling merchant is in Pet Town today! Find the cart at the Rest Area.'), 600);
}
