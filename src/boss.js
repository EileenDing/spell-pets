// ================= WEEKEND BOSS (Dec 2026) =================
// Saturday and Sunday a boss comes. Two players sit at one device and take turns, one word each, to knock down its health bar.
//   Level 1: 15 words, opens when the team has got 150 words right this week (S.wk, goals.js). Drop: a Christmas look each (weekends 1-3).
//   Level 2: 20 words, opens at 200 words and after level 1 is beaten. Drop: 2-3 Christmas Room things each.
// The words are each player's own words from this week: the ones missed most (and hardest) first; if there aren't enough,
// random words from the hardest ones they spelled this week; then their hardest words ever.
//   S.wkMiss  { '<Monday>': { id: rounds missed } }      S.wkSp  { '<Monday>': { id: 1 } } words spelled this week
//   S.boss    { w, done: { 1: { at, with: [ids], drops: { id: ['c:<shop id>' | 'f:<piece>'] } }, 2: ... } }  fights won on this device
//   S.bossGot { '<Monday>:<level>': 1 }   drops already taken (a partner takes theirs from the winner's save, on their own profile)
//   S.bossPop the day the boss pop-up was last shown
// Nobody writes into anyone else's save: the partner's drops wait in the winner's save until the partner opens the game.
const BOSS_FIRST_WEEK = '2026-12-21';                          // the first boss weekend is Dec 26-27
const BOSS_LV = { 1: { need: 150, words: 15, name: 'Shadow Rex', kind: 'trex', look: { skin: 'midnight', hat: 'crown' } },
                  2: { need: 200, words: 20, name: 'Midnight Dragon', kind: 'dragon', look: { skin: 'midnight', hat: 'wizard' } } };
// What bosses drop, per player: the 3 Christmas looks and the 16 Christmas Room things (14 pieces + wallpaper + floor),
// only during the 6 boss weekends Dec 26 - Jan 31. Nothing of it is sold. Each prize comes out of a lucky box.
//   weekends 1-3: level 1 = a Christmas look only, level 2 = 2-3 Christmas Room things
//   weekend 4:    level 1 = 1-2 things (+ a look still missing), level 2 = 2-3 things
//   weekend 5:    level 1 = 2-3 things (+ any look still missing), level 2 = all the rest
//   weekend 6:    a spare weekend for a missed fight: level 1 = all that is left but 2-3 kept for level 2, level 2 = the rest
// After that (or with nothing left) a boss gives coins.
const BOSS_CLOTHES = ['look-santa', 'look-elf', 'look-reindeer'];
const BOSS_COINS = 30, BOSS_XMAS_WEEKS = 6;
const bossSpellMode = m => !['labx', 'zh', 'zhplace', 'place'].includes(m || 'en');
const okWord = w => w && /^[a-z']+$/i.test(w.w) && !String(w.id).startsWith('labx');
function pruneWk(o) { const keep = shiftDay(weekOf(today()), -7); Object.keys(o).forEach(w => { if (w < keep) delete o[w]; }); }
function noteWeekMiss(id) {
  if (!P || !bossSpellMode(P.mode) || !okWord(BY_ID[id])) return;
  const w = weekOf(today()); S.wkMiss = S.wkMiss || {}; pruneWk(S.wkMiss); const m = S.wkMiss[w] = S.wkMiss[w] || {}; m[id] = (m[id] || 0) + 1;
}
function noteWeekSpelled(items) {
  if (!P || !bossSpellMode(P.mode)) return;
  const w = weekOf(today()); S.wkSp = S.wkSp || {}; pruneWk(S.wkSp); const m = S.wkSp[w] = S.wkSp[w] || {};
  items.forEach(it => { if (okWord(BY_ID[it.id])) m[it.id] = 1; });
}
const hardness = w => (w.lab ? 6 : w.g || 3) * 20 + w.w.length;
// a player's boss words for this week
function bossWords(st, n, W) {
  const miss = ((st.wkMiss || {})[W]) || {}, sp = ((st.wkSp || {})[W]) || {}, out = [];
  const add = id => { if (out.length < n && !out.includes(id) && okWord(BY_ID[id])) out.push(id); };
  Object.keys(miss).filter(id => BY_ID[id]).sort((a, b) => (miss[b] - miss[a]) || (hardness(BY_ID[b]) - hardness(BY_ID[a]))).forEach(add);
  if (out.length < n) {                                       // random picks among the hardest words spelled this week
    const hard = Object.keys(sp).filter(id => BY_ID[id] && !out.includes(id)).sort((a, b) => hardness(BY_ID[b]) - hardness(BY_ID[a]));
    shuffle(hard.slice(0, Math.max((n - out.length) * 2, 6))).forEach(add);
  }
  if (out.length < n) {                                       // hardly played this week: their hardest words ever
    const all = Object.keys(st.seen || {}).concat(Object.keys(((st.lab || {}).ok) || {})).filter(id => BY_ID[id] && !out.includes(id)).sort((a, b) => hardness(BY_ID[b]) - hardness(BY_ID[a]));
    shuffle(all.slice(0, (n - out.length) * 3)).forEach(add);
  }
  if (out.length < n) shuffle(ORDER.slice(0, 300)).forEach(add);
  return out;
}
// ---- the weekend and its levels ----
function bossWeek() {
  const t = today(), W = weekOf(t), dow = daysBetween(W, t);  // 0 = Monday ... 5 = Saturday, 6 = Sunday
  const T = (() => { try { return teamGoal(); } catch (e) { return null; } })();
  const total = T ? T.total : ((S.wk || {})[W] || 0);
  const won = lv => teamMembers().some(m => m.st.boss && m.st.boss.w === W && m.st.boss.done && m.st.boss.done[lv]);
  const first = W >= BOSS_FIRST_WEEK, open = first && dow >= 5;
  const lv = !won(1) ? 1 : !won(2) ? 2 : 0;                   // the next level to beat (0: both beaten)
  const ready = lv && total >= BOSS_LV[lv].need;
  return { W, dow, total, open, first, lv, ready, won1: won(1), won2: won(2), mates: T ? T.got : [] };
}
function bossStatusHtml(B) {
  const more = lv => Math.max(0, BOSS_LV[lv].need - B.total);
  if (!B.first) return `<p class="note">The first boss comes on <b>Saturday, December 26</b>! This week's words count from next Monday: <b>${BOSS_LV[1].need}</b> words together wake level 1, <b>${BOSS_LV[2].need}</b> open level 2.</p>`;
  if (!B.open) return `<p class="note">A boss comes on Saturday! Your team has <b>${B.total}</b> words this week. ${more(1) ? `<b>${more(1)}</b> more wake level 1` : 'Level 1 is ready'}${more(2) ? `, <b>${more(2)}</b> more open level 2.` : ' and level 2 is ready too!'}</p>`;
  if (!B.lv) return `<p class="good">You beat both bosses this weekend! A new boss comes next Saturday.</p>`;
  if (B.lv === 1 && !B.ready) return `<p class="note">The boss is here, but it's still asleep. Your team needs <b>${more(1)}</b> more word${more(1) === 1 ? '' : 's'} this week to wake level 1 (${B.total} of ${BOSS_LV[1].need}).</p>`;
  if (B.lv === 1) return `<p class="note"><b>Level 1: ${BOSS_LV[1].name}</b> is here! Sit together and take turns: ${BOSS_LV[1].words} words knock it out.${more(2) ? ` <b>${more(2)}</b> more words this week open level 2.` : ' Level 2 is open too!'}</p>`;
  if (!B.ready) return `<p class="note">You beat level 1! You need <b>${more(2)}</b> more word${more(2) === 1 ? '' : 's'} this week to open <b>level 2</b> (${B.total} of ${BOSS_LV[2].need}). Play a session, then come back before Sunday ends!</p>`;
  return `<p class="note"><b>Level 2: ${BOSS_LV[2].name}</b> is open! ${BOSS_LV[2].words} words knock it out.</p>`;
}
const bossPic = lv => petURL({ kind: BOSS_LV[lv].kind, ...BOSS_LV[lv].look });
function renderBossPanel() {
  const box = $('#bossPanel'); if (!box || !PROFILE) return;
  let B; try { B = bossWeek(); } catch (e) { console.warn('boss', e); box.hidden = true; return; }
  box.hidden = false;
  const lv = B.lv || 2;
  box.innerHTML = `<h2>Weekend boss</h2><div class="bossrow"><img class="pxi bossmini ${B.open && B.ready ? '' : 'asleep'}" src="${bossPic(lv)}" alt=""><div>${bossStatusHtml(B)}
    ${B.open && B.ready ? `<button class="btn go big" id="bossGo">Fight level ${B.lv}!</button>` : ''}</div></div>`;
  const g = $('#bossGo'); if (g) g.addEventListener('click', bossPickMate);
  bossPopup(B);
}
function bossPopup(B) {
  if (!B.open || S.bossPop === today() || !$('#modal').hidden || PROFILE.test) return;
  S.bossPop = today(); save();
  openModal(`<h2 class="mtitle">Boss weekend!</h2><div class="center"><img class="pxi bossbig ${B.ready ? '' : 'asleep'}" src="${bossPic(B.lv || 2)}" alt=""></div>${bossStatusHtml(B)}
    <div class="row">${B.ready ? `<button class="btn go big" id="bpFight">Fight level ${B.lv}!</button>` : ''}<button class="btn" id="bpLater">${B.ready ? 'Later' : 'OK'}</button></div>`);
  $('#bpLater').addEventListener('click', () => closeModal(true));
  const f = $('#bpFight'); if (f) f.addEventListener('click', () => { closeModal(true); bossPickMate(); });
}
// ---- who plays: me and one partner, at this device ----
function bossPickMate() {
  const B = bossWeek(); if (!B.open || !B.ready) return renderBossPanel();
  const others = teamMembers().filter(m => m.p.id !== PROFILE.id);
  if (!others.length) return bossStart(B.lv, null);
  openModal(`<h2 class="mtitle">Who is fighting with you?</h2><p class="msub">Sit together at this ${'device'}. You take turns: one word each.</p>
    <div class="row">${others.map(m => `<button class="btn go big" data-mate="${esc(m.p.id)}">${esc(m.p.name)}</button>`).join('')}</div>
    <p class="center small"><button class="linkbtn" id="bmCancel">Not now</button></p>`);
  $('#bmCancel').addEventListener('click', () => closeModal(true));
  document.querySelectorAll('[data-mate]').forEach(b => b.addEventListener('click', () => { closeModal(true); bossStart(B.lv, b.dataset.mate); }));
}
let BOSS = null;
function bossStart(lv, mateId) {
  const W = weekOf(today()), L = BOSS_LV[lv], mate = mateId ? PROFILES.find(p => p.id === mateId) : null, mst = mate ? friendSave(mate.id) : null;
  const players = [{ id: PROFILE.id, name: PROFILE.name, st: S }].concat(mate && mst ? [{ id: mate.id, name: mate.name, st: mst }] : []);
  const nMe = players.length > 1 ? Math.ceil(L.words / 2) : L.words;
  players[0].q = bossWords(S, nMe, W); if (players[1]) players[1].q = bossWords(mst, L.words - nMe, W);
  players.forEach(p => { p.pet = (p.st.pets || [])[p.st.active || 0] || null; });
  BOSS = { lv, W, hp: L.words, max: L.words, players, turn: 0, typed: '', busy: false, hits: 0 };
  route('boss'); bossNext(true);
}
function bossCur() { return BOSS.players[BOSS.turn]; }
function bossNext(first) {
  if (!BOSS) return;
  if (BOSS.hp <= 0) return bossWin();
  if (!first && BOSS.players.length > 1) { const o = 1 - BOSS.turn; if (BOSS.players[o].q.length) BOSS.turn = o; }
  if (!bossCur().q.length) BOSS.turn = 1 - BOSS.turn;
  BOSS.typed = ''; BOSS.busy = false; renderBoss();
}
function renderBoss() {
  const B = BOSS, L = BOSS_LV[B.lv], p = bossCur(), w = BY_ID[p.q[0]];
  $('#bossTitle').textContent = `Level ${B.lv}: ${L.name}`;
  $('#bossBody').innerHTML = `<div class="panel bossarena">
      <div class="bosshp"><i style="width:${B.hp / B.max * 100}%"></i><span>${B.hp} / ${B.max}</span></div>
      <img class="pxi bossbig" id="bossImg" src="${bossPic(B.lv)}" alt="${esc(L.name)}">
      <div class="bossteam">${B.players.map((q, i) => `<div class="bossp ${i === B.turn ? 'on' : ''}">${q.pet ? `<img class="pxi" src="${petURL(q.pet)}" alt="">` : ''}<b>${esc(q.name)}</b><small>${q.q.length} left</small></div>`).join('')}</div>
    </div>
    <h2 class="center bossturn">${esc(p.name)}'s turn!</h2>
    ${hearBtns(w.w)}${cueLine(w)}
    <div class="panel spell"><p class="muted center">Spell the word to attack</p><div class="typed" id="bTyped" aria-live="polite"></div></div>
    <div class="kb" id="bKb">${KB.map((row, i) => `<div class="kbrow">${i === 2 ? '<button class="key wide" data-k="back">Back</button>' : ''}${[...row].map(ch => `<button class="key" data-k="${ch}">${ch}</button>`).join('')}${i === 2 ? '<button class="key" data-k="\'" aria-label="apostrophe">\'</button><button class="key wide go" data-k="enter">Attack!</button>' : ''}</div>`).join('')}</div>
    <div class="fb" id="bFb" aria-live="polite"></div>`;
  wireHear(w);
  $('#bKb').addEventListener('click', e => { const k = e.target.closest('.key'); if (k) bossKey(k.dataset.k); });
  bossTyped(); setTimeout(() => say(hearText(w)), 300);
}
function bossTyped(state, correct) {
  const el = $('#bTyped'); if (!el) return;
  el.innerHTML = [...BOSS.typed].map((ch, i) => `<span class="tile ${state === 'ok' ? 'ok' : state === 'no' ? (correct && correct[i] && correct[i].toLowerCase() === ch ? '' : 'no') : ''}">${esc(ch)}</span>`).join('') + (state ? '' : '<span class="tile caret"></span>');
}
function bossKey(k) {
  if (!BOSS || BOSS.busy || currentScreen !== 'boss') return;
  if (k === 'back') BOSS.typed = BOSS.typed.slice(0, -1);
  else if (k === 'enter') return bossCheck();
  else if (/^[a-z']$/.test(k) && BOSS.typed.length < 18) { BOSS.typed += k; SFX.tap(); }
  bossTyped();
}
function bossCheck() {
  if (!BOSS.typed) { toast('Type the word first.'); return; }
  BOSS.busy = true; const p = bossCur(), id = p.q[0], w = BY_ID[id];
  const ok = w.alt.includes(BOSS.typed.toLowerCase().replace(/\u2019/g, "'"));
  bossTyped(ok ? 'ok' : 'no', w.w);
  const img = $('#bossImg');
  if (ok) {
    p.q.shift(); BOSS.hp--; BOSS.hits++; SFX.shoot(); setTimeout(SFX.good, 120);
    img.classList.remove('hit'); void img.offsetWidth; img.classList.add('hit');
    $('.bosshp i').style.width = (BOSS.hp / BOSS.max * 100) + '%'; $('.bosshp span').textContent = `${BOSS.hp} / ${BOSS.max}`;
    $('#bFb').innerHTML = `<span class="good">${icon('check')} Hit! ${BOSS.hp ? '' : 'The boss is going down!'}</span>`;
    setTimeout(() => bossNext(), 1100);
  } else {
    SFX.bad(); img.classList.remove('dodge'); void img.offsetWidth; img.classList.add('dodge');
    p.q.splice(Math.min(p.q.length, 2), 0, p.q.shift());     // the word comes back a little later
    $('#bFb').innerHTML = `<div class="answer"><span class="badtxt">${icon('cross')} The boss dodged! The right spelling is</span><div class="typed">${[...w.w].map(c => `<span class="tile ok">${esc(c)}</span>`).join('')}</div><p class="muted small">This word comes back soon. Remember it!</p></div><button class="btn go" id="bNext">${BOSS.players.length > 1 ? 'Next player' : 'Next'}</button>`;
    $('#bNext').addEventListener('click', () => bossNext()); $('#bNext').focus(); say(hearText(w));
  }
}
// ---- winning: drops for everyone who fought ----
// (the plan for the Christmas prizes is at the top of this file)
// every player's prizes come out of a lucky box: tap it, it shakes, and the prizes pop out one by one
function luckyBoxHtml(drops, pet) {
  return `<div class="lbox"><button class="lboxbtn"><img src="${imgSrc('it-wrappedgifts')}" alt=""><span>Tap to open!</span></button>
    <div class="boxgot" hidden>${drops.map((d, i) => { const x = dropInfo(d, pet); return `<figure style="animation-delay:${0.15 + i * 0.45}s"><div class="dropimg">${x.img}</div><figcaption>${esc(x.name)}</figcaption></figure>`; }).join('')}</div></div>`;
}
function wireLuckyBoxes(root) {
  root.querySelectorAll('.lbox').forEach(bx => bx.querySelector('.lboxbtn').addEventListener('click', e => {
    const btn = e.currentTarget; if (btn.classList.contains('shake')) return;
    btn.classList.add('shake'); SFX.tap();
    setTimeout(() => { btn.hidden = true; bx.querySelector('.boxgot').hidden = false; SFX.fanfare(); }, 900);
  }));
}
const rnd = (a, z) => a + Math.floor(Math.random() * (z - a + 1));
function bossDropsFor(pid, st, lv, W) {
  const owned = (st && st.owned) || {};
  const has = t => { const [kind, k] = t.split(':'); return owned['set-' + BOX_SET] || (kind === 'f' ? !!owned['f-' + k] : !!owned[kind + '-' + k]); };
  const cl = shuffle(BOSS_CLOTHES.filter(id => !owned[id])).map(id => 'c:' + id);
  const left = boxThings(BOX_SET).filter(t => !has(t)), dc = shuffle(left.filter(t => t !== 'f:' + BOX_FIRST));
  if (left.includes('f:' + BOX_FIRST)) dc.unshift('f:' + BOX_FIRST);           // the tree comes first
  if (!cl.length && !dc.length) return ['$:' + BOSS_COINS];
  const wk = Math.floor(daysBetween(BOSS_FIRST_WEEK, W) / 7) + 1, out = [];
  const things = n => { while (n-- > 0 && dc.length) out.push(dc.shift()); };
  if (wk > BOSS_XMAS_WEEKS) return ['$:' + BOSS_COINS];                         // the Christmas prizes are over
  if (lv === 1) {
    if (cl.length) out.push(...(wk >= 5 ? cl.splice(0) : [cl.shift()]));    // a look (from weekend 5 on: any still missing)
    if (wk === 4) things(rnd(1, 2));
    if (wk === 5) things(rnd(2, 3));
    if (wk === 6) things(dc.length - (dc.length > 3 ? rnd(2, 3) : 0));
    if (wk <= 3 && !out.length) things(rnd(1, 2));                            // a look already owned: a Christmas thing instead
  } else {
    if (wk >= 5) out.push(...cl, ...dc); else things(rnd(2, 3));
    if (!out.length && cl.length) out.push(cl.shift());
  }
  return out.length ? out : ['$:' + BOSS_COINS];
}
function giveDrops(list) {                                    // into this player's save: clothes owned, decorations into the home
  const pet = S.pets[S.active];
  list.forEach(d => { const [kind, k] = [d.slice(0, 1), d.slice(2)];
    if (kind === '$') { S.coins += +k; S.earned += +k; }
    else if (kind === 'c') S.owned[k] = 1;
    else if (kind === 'w' || d.startsWith('fl:')) S.owned[d.split(':')[0] + '-' + d.split(':')[1]] = 1;   // wallpaper / floor: waits in Decorate
    else if (FURN[k]) { S.owned['f-' + k] = boughtF(k) + 1; if (pet) { pet.room = pet.room || defaultRoom(); placeItem(pet.room, k, true); } } });
  if (!S.owned['set-' + BOX_SET] && boxThings(BOX_SET).every(hasBoxThing)) {   // all 16: the whole Christmas Room (pieces come with the set)
    S.owned['set-' + BOX_SET] = 1; boxThings(BOX_SET).forEach(t => { if (t.startsWith('f:')) delete S.owned['f-' + t.slice(2)]; });
  }
}
function dropInfo(d, pet) {
  const kind = d.slice(0, 1), k = d.slice(2);
  if (kind === '$') return { name: '$' + k + ' coins', img: `<span class="bigcoin">${icon('coin', 'coin')}</span>` };
  if (kind === 'c') { const it = SHOP.find(i => i.id === k); return it ? { name: it.name, img: itemPreview(it, pet || undefined) } : { name: k, img: '' }; }
  if (kind === 'w' || d.startsWith('fl:')) return boxThingInfo(d);
  return { name: FURN[k] ? FURN[k].name : k, img: `<img class="prev furn" src="${imgSrc('it-' + k)}" alt="">` };
}
function bossWin() {
  const B = BOSS, lv = B.lv, drops = {};
  B.players.forEach(p => { drops[p.id] = bossDropsFor(p.id, p.st, lv, B.W); });
  S.boss = S.boss && S.boss.w === B.W ? S.boss : { w: B.W, done: {} };
  S.boss.done[lv] = { at: Date.now(), with: B.players.map(p => p.id), drops };
  giveDrops(drops[PROFILE.id]); S.bossGot = S.bossGot || {}; S.bossGot[B.W + ':' + lv] = 1;
  save(); renderHud(); SFX.fanfare();
  B.players.slice(1).forEach(p => giveDropsTo(p.id, drops[p.id], B.W + ':' + lv));   // the partner sat right here: their prize goes straight into their save
  const next = bossWeek();
  $('#bossBody').innerHTML = `<div class="panel results bosswin"><h2 class="rt center">You beat ${esc(BOSS_LV[lv].name)}!</h2>
    <div class="center"><img class="pxi bossbig down" src="${bossPic(lv)}" alt=""></div>
    <div class="lboxes">${B.players.map(p => `<div><h3 class="center">${esc(p.name)}'s lucky box</h3>${luckyBoxHtml(drops[p.id], p.pet)}</div>`).join('')}</div>
    ${B.players.length > 1 ? `<p class="muted small center">${esc(B.players[1].name)}'s prizes are already in ${esc(B.players[1].name)}'s game.</p>` : ''}
    <p class="center small">\ud83c\udf84 Christmas Room: you have <b>${boxGot(BOX_SET)} of ${boxThings(BOX_SET).length}</b>${S.owned['set-' + BOX_SET] ? ' \u2014 the whole room is yours! Put it on in Decorate.' : ''}</p>
    ${lv === 1 ? bossStatusHtml(next) : ''}
    <div class="row">${next.ready && next.lv === 2 ? '<button class="btn go big" id="bLv2">Fight level 2!</button>' : ''}<button class="btn" id="bHome">Home</button></div></div>`;
  const mate = B.players[1] ? B.players[1].id : null; BOSS = null;
  wireLuckyBoxes($('#bossBody')); $('#bHome').addEventListener('click', () => route('home'));
  const l2 = $('#bLv2'); if (l2) l2.addEventListener('click', () => bossStart(2, mate));
}
// The partner fought at this device, so their prizes go straight into their save: the newest copy (online or here),
// with the prizes added, saved here and online. If that fails (offline), the prizes still wait in the winner's save
// and claimBossDrops() gives them the next time the partner plays.
async function giveDropsTo(pid, drops, key) {
  try {
    let st = localSave(pid);
    if (cloudDb) { const d = await profDoc(pid).get().catch(() => null);
      if (d && d.exists && d.data().json && (d.data().savedAt || 0) > ((st && st.savedAt) || 0)) st = migrate(JSON.parse(d.data().json)); }
    if (!st) return;
    st.bossGot = st.bossGot || {}; if (st.bossGot[key]) return;
    const me = S; S = st;                                         // giveDrops works on S: point it at the partner for a moment
    try { giveDrops(drops); } finally { S = me; }
    st.bossGot[key] = 1; st.savedAt = Date.now();
    lsSet(lsKey(pid), JSON.stringify(st));
    const prof = PROFILES.find(p => p.id === pid); if (prof) { prof.savedAt = st.savedAt; storeProfiles(); }
    if (cloudDb) await pushProfile(pid);
  } catch (e) { console.warn('boss prize for partner', e); }
}
// a partner's prize that could not be given at once: taken from the winner's save the next time the partner plays
function claimBossDrops() {
  if (!PROFILE || PROFILE.test) return;
  const W = weekOf(today()), got = S.bossGot = S.bossGot || {}, found = [];
  teamMembers().forEach(m => { if (m.p.id === PROFILE.id) return; const b = m.st.boss; if (!b || !b.done) return;
    Object.entries(b.done).forEach(([lv, d]) => { const key = b.w + ':' + lv; if (got[key] || !d.drops || !d.drops[PROFILE.id]) return;
      if (b.w < shiftDay(W, -14)) return;
      got[key] = 1; giveDrops(d.drops[PROFILE.id]); found.push({ lv, from: m.p.name, drops: d.drops[PROFILE.id] }); }); });
  if (!found.length) return;
  save();
  openModal(`<h2 class="mtitle">Boss prize!</h2>${found.map(f => `<p class="msub">A lucky box from the level ${f.lv} boss you beat with ${esc(f.from)}:</p>${luckyBoxHtml(f.drops, S.pets[S.active])}`).join('')}
    <button class="btn big go" id="bpOk">Yay!</button>`);
  wireLuckyBoxes($('#modal')); $('#bpOk').addEventListener('click', () => closeModal(true));
}
function initBoss() {
  $('#bossQuit').addEventListener('click', () => {
    if (!BOSS || !BOSS.hits) { BOSS = null; return route('home'); }
    openModal(`<h2 class="mtitle">Leave the fight?</h2><p class="msub">If you leave now, the boss gets all its health back.</p><div class="row"><button class="btn go" id="bqStay">Keep fighting</button><button class="btn" id="bqLeave">Leave</button></div>`);
    $('#bqStay').addEventListener('click', () => closeModal(true)); $('#bqLeave').addEventListener('click', () => { closeModal(true); BOSS = null; route('home'); });
  });
  document.addEventListener('keydown', e => {
    if (currentScreen !== 'boss' || !BOSS || !$('#modal').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') { const nb = $('#bNext'); e.preventDefault(); if (nb) nb.click(); else bossKey('enter'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); bossKey('back'); return; }
    if (e.key === ' ') { e.preventDefault(); const w = BY_ID[bossCur().q[0]]; if (w) say(hearText(w)); return; }
    if (/^[a-zA-Z']$/.test(e.key)) bossKey(e.key.toLowerCase());
  });
}
