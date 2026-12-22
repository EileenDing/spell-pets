// ================= THE TRAVELING MERCHANT (Dec 21, 2026) =================
// Once a week, on a surprise day, the turtle's cart stands in Pet Town's Rest Area (all day, for everyone in the family:
// the day comes from the week itself). It sells 2 pieces of furniture and 2 clothes at 30% off, plus one mystery box
// with something you don't have yet. Each thing can be bought once that week. Its picture: town/merchant-en|zh.webp.
//   S.merch = { w: <Monday>, got: { 'f:<key>' | 'i:<id>' | 'box': 1 }, seen: <the day its "it's here" note showed> }
const MERCH_OFF = 0.3, MERCH_BOX = 12;
function merchHash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function merchRng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const merchDay = W => shiftDay(W, merchHash('merchant ' + W) % 7);            // the surprise day of week W
const merchHere = () => merchDay(weekOf(today())) === today();
function merchState() {
  const W = weekOf(today()); if (!S.merch || S.merch.w !== W) S.merch = { w: W, got: {}, seen: (S.merch || {}).seen };
  return S.merch;
}
const merchPrice = p => Math.max(1, Math.round(p * (1 - MERCH_OFF)));
// this week's goods: the same order for everyone, each player gets the first ones they don't have yet
function merchGoods() {
  const M = merchState(), rnd = merchRng(merchHash('goods ' + M.w));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const furn = shuffle(FURN_LIST.filter(f => f[3] > 0 && !f[8]).map(f => f[0]).sort());
  const wear = shuffle(SHOP.filter(i => (i.cat === 'clothes' || i.cat === 'costumes') && !i.legacy && !i.drop && !i.petKind && i.price > 0).map(i => i.id).sort());
  const f = furn.filter(k => M.got['f:' + k] || !ownsF(k)).slice(0, 2), w = wear.filter(id => M.got['i:' + id] || !S.owned[id]).slice(0, 2);
  return f.map(k => ({ code: 'f:' + k, name: FURN[k].name, img: imgSrc('it-' + k), price: merchPrice(FURN[k].price), was: FURN[k].price }))
    .concat(w.map(id => { const it = SHOP.find(i => i.id === id); return { code: 'i:' + id, name: it.name, img: null, it, price: merchPrice(it.price), was: it.price }; }));
}
function openMerchant() {
  if (!merchHere()) { SFX.tap(); toast(S.mapLang === 'zh' ? '\u6d41\u52a8\u5546\u4eba\u6bcf\u5468\u53ea\u6765\u4e00\u6b21\uff0c\u54ea\u5929\u6765\u662f\u4e2a\u60ca\u559c\uff01' : 'The traveling merchant comes once a week, on a surprise day. Come back and look!'); return; }
  SFX.tap(); const M = merchState(), goods = merchGoods(), me = S.pets[S.active];
  const card = g => { const got = M.got[g.code];
    return `<div class="card ${got ? 'owned' : ''}"><span class="newtag sale">-30%</span><div class="prevbox">${g.img ? `<img class="prev furn" src="${g.img}" alt="">` : itemPreview(g.it, me)}</div><b>${esc(g.name)}</b>
      ${got ? `<span class="ownedtag">${icon('check')} Bought</span>` : `<span class="muted small"><s>$${g.was}</s></span><button class="btn ${S.coins >= g.price ? 'go' : 'off'}" data-merch="${g.code}">${icon('coin', 'coin')} $${g.price}</button>`}</div>`; };
  const box = M.got.box ? `<div class="card owned"><div class="prevbox mystery"><span class="qmark">?</span></div><b>Mystery box</b><span class="ownedtag">${icon('check')} Opened</span></div>`
    : `<div class="card"><div class="prevbox mystery"><span class="qmark">?</span></div><b>Mystery box</b><span class="muted small">Something you don't have yet!</span><button class="btn ${S.coins >= MERCH_BOX ? 'go' : 'off'}" data-merch="box">${icon('coin', 'coin')} $${MERCH_BOX}</button></div>`;
  openModal(`<div class="merchtop"><img class="merchpic" src="town/merchant-${S.mapLang === 'zh' ? 'zh' : 'en'}.webp" alt=""><div><h2 class="mtitle">The Traveling Merchant</h2>
      <p>"Hello! I'm only here today. Everything is 30% off, and each thing can be bought once. See you next week, somewhere along the road!"</p></div></div>
    <div class="shopgrid merchgrid">${goods.map(card).join('')}${box}</div>
    <div class="row"><button class="btn" id="merchClose">Goodbye!</button></div>`);
  $('#merchClose').addEventListener('click', () => closeModal(true));
  $('#modalBody').querySelectorAll('[data-merch]').forEach(b => b.addEventListener('click', () => merchBuy(b.dataset.merch)));
}
function merchBuy(code) {
  const M = merchState(); if (M.got[code] || !merchHere()) return;
  const me = S.pets[S.active];
  if (code === 'box') {
    if (S.coins < MERCH_BOX) { toast(`You need $${money(MERCH_BOX - S.coins)} more.`); return; }
    const pool = FURN_LIST.filter(f => f[3] > 0 && !f[8] && !ownsF(f[0]) && f[3] <= 80).map(f => f[0]);
    const k = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    S.coins = Math.round((S.coins - MERCH_BOX) * 10) / 10; M.got.box = 1;
    if (k) { S.owned['f-' + k] = boughtF(k) + 1; if (me) { me.room = me.room || defaultRoom(); placeItem(me.room, k, true); } }
    else S.coins += MERCH_BOX;                                                 // nothing left to find: money back
    save(); renderHud(); SFX.fanfare();
    openModal(`<div class="center"><h2 class="mtitle">Mystery box!</h2>${k ? `<div class="prevbox tall"><img class="prev furn" src="${imgSrc('it-' + k)}" alt=""></div><p class="big">A <b>${esc(FURN[k].name)}</b>!</p><p class="muted">${me ? `It's in ${esc(me.name)}'s home now.` : ''}</p>` : '<p>You already have everything! Here is your money back.</p>'}
      <div class="row"><button class="btn go" id="merchBack">Back to the cart</button></div></div>`);
    $('#merchBack').addEventListener('click', openMerchant); return;
  }
  const g = merchGoods().find(x => x.code === code); if (!g) return;
  if (S.coins < g.price) { toast(`You need $${money(g.price - S.coins)} more.`); return; }
  const [kind, k] = code.split(':');
  if (kind === 'f') { S.coins = Math.round((S.coins - g.price) * 10) / 10; S.owned['f-' + k] = boughtF(k) + 1; if (me) { me.room = me.room || defaultRoom(); placeItem(me.room, k, true); } }
  else { if (!buy(k, g.price)) return; }
  M.got[code] = 1; save(); renderHud(); SFX.coin();
  if (kind === 'f') toast(`Bought ${g.name}!${me ? ` It's in ${me.name}'s home now.` : ''}`);   // clothes: buy() says who is wearing it
  openMerchant();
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
