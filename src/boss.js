// ================= WEEKEND BOSS (Dec 2026) =================
// Saturday and Sunday a boss comes. Two players sit at one device and take turns, one word each, to knock down its health bar.
//   (hearts and retry prices: see BOSS_HEARTS below)
//   Level 1: 12 words (15 until Dec 21), opens when the team has got 150 words right this week (S.wk, goals.js). Drop: a Christmas look each (weekends 1-3).
//   Level 2: 20 words, opens at 200 words and after level 1 is beaten. Drop: 2-3 Christmas Room things each.
// The words are each player's own words from this week: the ones missed most (and hardest) first; if there aren't enough,
// random words from the hardest ones they spelled this week; then their hardest words ever.
//   S.wkMiss  { '<Monday>': { id: rounds missed } }      S.wkSp  { '<Monday>': { id: 1 } } words spelled this week
//   S.boss    { w, done: { 1: { at, with: [ids], drops: { id: ['c:<shop id>' | 'f:<piece>'] } }, 2: ... } }  fights won on this device
//   S.bossGot { '<Monday>:<level>': 1 }   drops already taken (a partner takes theirs from the winner's save, on their own profile)
//   S.bossPop the day the boss pop-up was last shown
// Nobody writes into anyone else's save: the partner's drops wait in the winner's save until the partner opens the game.
const BOSS_FIRST_WEEK = '2026-12-21';                          // the first boss weekend is Dec 26-27
const BOSS_LV = { 1: { need: 150, words: 12, name: 'Shadow Rex', kind: 'trex', look: { skin: 'midnight', hat: 'crown' } },
                  2: { need: 200, words: 20, name: 'Midnight Dragon', kind: 'dragon', look: { skin: 'midnight', hat: 'wizard' } } };
// What bosses drop, per player: the 3 Christmas looks and the 16 Christmas Room things (14 pieces + wallpaper + floor),
// only during the 6 boss weekends Dec 26 - Jan 31. Nothing of it is sold. Each prize comes out of a lucky box.
//   weekends 1-3: level 1 = a Christmas look only, level 2 = 2-3 Christmas Room things
//   weekend 4:    level 1 = 1-2 things (+ a look still missing), level 2 = 2-3 things
//   weekend 5:    level 1 = 2-3 things (+ any look still missing), level 2 = all the rest
//   weekend 6:    a spare weekend for a missed fight: level 1 = all that is left but 2-3 kept for level 2, level 2 = the rest
// After that (or with nothing left) a boss gives coins.
// The prize seasons, one after another for each player: Lunar New Year starts the weekend after that player has
// found every Christmas prize (or after the Christmas weekends are over), with the same plan and its own 6 weekends.
//   S.evDone { <season>: the week the last of its prizes came }
const EVENTS = [
  { k: 'xmas', name: 'Christmas', icon: '\ud83c\udf84', looks: ['look-santa', 'look-elf', 'look-reindeer'], set: 'xmas', first: 'xmastree', weeks: 6,
    boss: { 1: { name: 'Frosty', img: 'boss-snowman' }, 2: { name: 'Giant Gift Box', img: 'boss-giftbox' } } },   // pictures: assets/v26
  { k: 'cny', name: 'Lunar New Year', icon: '\ud83e\udde7', looks: ['look-general', 'look-official', 'look-emperor'], set: 'cny', first: 'silklantern', weeks: 6,
    boss: { 1: { name: 'Lantern Imp', img: 'boss-lantern' }, 2: { name: 'Nian Beast', img: 'boss-nian' } } },   // pictures: assets/v26
];
const BOSS_COINS = 30;
function evOwns(owned, ev, t) { const [kind, k] = t.split(':'); return !!owned['set-' + ev.set] || (kind === 'f' ? !!owned['f-' + k] : !!owned[kind + '-' + k]); }
const evComplete = (st, ev) => { const o = (st && st.owned) || {}; return ev.looks.every(id => o[id]) && boxThings(ev.set).every(t => evOwns(o, ev, t)); };
// which season's prizes this player is on in week W, and its weekend number (null: none right now)
function playerEvent(st, W) {
  let start = BOSS_FIRST_WEEK;
  for (const ev of EVENTS) {
    if (W < start) return null;
    const end = shiftDay(start, 7 * (ev.weeks - 1)), done = evComplete(st, ev);
    if (!done && W <= end) return { ev, wk: Math.floor(daysBetween(start, W) / 7) + 1 };
    start = shiftDay(done ? (((st && st.evDone) || {})[ev.k] || start) : end, 7);
  }
  return null;
}
const hostEvent = () => { const W = weekOf(today()); if (W < BOSS_FIRST_WEEK) return EVENTS[0]; const e = PROFILE ? playerEvent(S, W) : null; return e ? e.ev : null; };
const bossLv = lv => { const ev = hostEvent(); return (ev && ev.boss && ev.boss[lv]) ? { ...BOSS_LV[lv], ...ev.boss[lv] } : BOSS_LV[lv]; };
const bossSpellMode = m => !['labx', 'zh', 'zhplace', 'zhtest', 'place'].includes(m || 'en');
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
  const total = T ? T.total : Math.floor(((S.wk || {})[W] || 0) + 1e-6);
  const won = lv => teamMembers().some(m => m.st.boss && m.st.boss.w === W && m.st.boss.done && m.st.boss.done[lv]);
  const first = W >= BOSS_FIRST_WEEK, open = first && dow >= 5;
  const lv = !won(1) ? 1 : !won(2) ? 2 : 0;                   // the next level to beat (0: both beaten)
  const ready = lv && total >= BOSS_LV[lv].need;
  const done5 = lv ? bossOutOfTries(bossLosses(lv, W, teamMembers().map(m => m.p.id))) : false;
  return { W, dow, total, open, first, lv, ready: ready && !done5, done5, won1: won(1), won2: won(2), mates: T ? T.got : [] };
}
function bossStatusHtml(B) {
  const more = lv => Math.max(0, BOSS_LV[lv].need - B.total);
  if (!B.first) return `<p class="note">The first boss comes on <b>Saturday, December 26</b>! This week's words count from next Monday: <b>${BOSS_LV[1].need}</b> words together wake level 1, <b>${BOSS_LV[2].need}</b> open level 2.</p>`;
  if (!B.open) return `<p class="note">A boss comes on Saturday! Your team has <b>${B.total}</b> words this week. ${more(1) ? `<b>${more(1)}</b> more wake level 1` : 'Level 1 is ready'}${more(2) ? `, <b>${more(2)}</b> more open level 2.` : ' and level 2 is ready too!'}</p>`;
  if (!B.lv) return `<p class="good">You beat both bosses this weekend! A new boss comes next Saturday.</p>`;
  if (B.done5) return `<p class="note">You fought <b>${bossLv(B.lv).name}</b> ${BOSS_MAX_TRIES} times this weekend. It's resting now. A new boss comes next Saturday!</p>`;
  if (B.lv === 1 && !B.ready) return `<p class="note">The boss is here, but it's still asleep. Your team needs <b>${more(1)}</b> more word${more(1) === 1 ? '' : 's'} this week to wake level 1 (${B.total} of ${BOSS_LV[1].need}).</p>`;
  if (B.lv === 1) return `<p class="note"><b>Level 1: ${bossLv(1).name}</b> is here! Sit together and take turns: ${BOSS_LV[1].words} words knock it out.${more(2) ? ` <b>${more(2)}</b> more words this week open level 2.` : ' Level 2 is open too!'}</p>`;
  if (!B.ready) return `<p class="note">You beat level 1! You need <b>${more(2)}</b> more word${more(2) === 1 ? '' : 's'} this week to open <b>level 2</b> (${B.total} of ${BOSS_LV[2].need}). Play a session, then come back before Sunday ends!</p>`;
  return `<p class="note"><b>Level 2: ${bossLv(2).name}</b> is open! ${BOSS_LV[2].words} words knock it out.</p>`;
}
const bossPic = lv => { const L = bossLv(lv); return L.img ? imgSrc(L.img) : petURL({ kind: L.kind, ...L.look }); };
const bossCls = lv => { const L = bossLv(lv); return (L.img ? 'drawn ' : '') + 'lv' + lv; };   // a drawn boss faces us (no flip); level 2 is bigger
// a short always-visible line: how many more words open level 2 (the long note can be cut short on the iPad)
function bossMeter(B) {
  if (!B.first || B.won2) return '';
  const need = BOSS_LV[2].need, left = Math.max(0, need - B.total), pct = Math.min(100, Math.round(B.total / need * 100));
  return `<div class="bossmeter"><span>Level 2: ${left ? `<b>${left}</b> more word${left === 1 ? '' : 's'}` : '<b>open!</b>'} <span class="muted">(${B.total} / ${need})</span></span><i style="--p:${pct}%"></i></div>`;
}
function renderBossPanel() {
  const box = $('#bossPanel'); if (!box || !PROFILE) return;
  let B; try { B = bossWeek(); } catch (e) { console.warn('boss', e); box.hidden = true; return; }
  box.hidden = false;
  const lv = B.lv || 2;
  box.innerHTML = `<h2>Weekend boss</h2><div class="bossrow"><img class="pxi bossmini ${bossCls(lv)} ${B.open && B.ready ? '' : 'asleep'}" src="${bossPic(lv)}" alt=""><div>${bossStatusHtml(B)}
    ${B.open && B.ready ? `<button class="btn go big" id="bossGo">Fight level ${B.lv}!</button>` : ''}</div></div>${bossMeter(B)}`;
  const g = $('#bossGo'); if (g) g.addEventListener('click', bossPickMate);
  bossPopup(B);
  if (typeof bossNetCheck === 'function') bossNetCheck();
}
function bossPopup(B) {
  if (!B.open || S.bossPop === today() || !$('#modal').hidden || PROFILE.test) return;
  S.bossPop = today(); save();
  openModal(`<h2 class="mtitle">Boss weekend!</h2><div class="center"><img class="pxi bossbig ${bossCls(B.lv || 2)} ${B.ready ? '' : 'asleep'}" src="${bossPic(B.lv || 2)}" alt=""></div>${bossStatusHtml(B)}
    <div class="row">${B.ready ? `<button class="btn go big" id="bpFight">Fight level ${B.lv}!</button>` : ''}<button class="btn" id="bpLater">${B.ready ? 'Later' : 'OK'}</button></div>`);
  $('#bpLater').addEventListener('click', () => closeModal(true));
  const f = $('#bpFight'); if (f) f.addEventListener('click', () => { closeModal(true); bossPickMate(); });
}
// ---- who plays: me and one partner, at this device ----
function bossPickMate() {
  const B = bossWeek(); if (!B.open || !B.ready) return renderBossPanel();
  const others = teamMembers().filter(m => m.p.id !== PROFILE.id);
  if (!others.length) return bossTry(B.lv, null);
  const net = typeof netOn === 'function' && netOn();
  openModal(`<h2 class="mtitle">Who is fighting with you?</h2><p class="msub">You take turns: one word each.</p>
    ${others.map(m => `<div class="matepick"><b>${esc(m.p.name)}</b><div class="row"><button class="btn go" data-mate="${esc(m.p.id)}">Sit together here</button>${net ? `<button class="btn go" data-netmate="${esc(m.p.id)}">Online: on ${esc(m.p.name)}'s own ${'device'}</button>` : ''}</div></div>`).join('')}
    <p class="center small"><button class="linkbtn" id="bmCancel">Not now</button></p>`);
  $('#bmCancel').addEventListener('click', () => closeModal(true));
  document.querySelectorAll('[data-mate]').forEach(b => b.addEventListener('click', () => { closeModal(true); bossTry(B.lv, b.dataset.mate); }));
  document.querySelectorAll('[data-netmate]').forEach(b => b.addEventListener('click', () => { closeModal(true); bossNetInvite(B.lv, b.dataset.netmate); }));
}
// The fight (Dec 21, 2026): every word tried (right or wrong) is a turn, one player after the other. Every 4 words the
// boss strikes back and every player loses half a heart. The count is one word early (strikes after words 3, 7, 11, ...),
// so a fight with no misses gets struck 3 times on level 1 (12 words) and 5 times on level 2 (20 words). Each player
// starts every fight with 3 hearts. All hearts gone: the boss wins this time. Fighting again costs each player coins:
// $10 the first time, $15 the second, $5 more each time after (per level, per week). A right word makes the boss flash.
// Dec 26: level 2 gives every player 4 hearts (level 1: 3). A lost fight: the next try costs $5 for the team, then $10,
// $15, $20 (split between the players), and a boss can be fought at most 5 times a week (per level).
const BOSS_STRIKE_EVERY = 4, BOSS_HEARTS = 3, BOSS_MAX_TRIES = 5;
const bossHearts = lv => lv === 2 ? 4 : BOSS_HEARTS;
const bossStrikeEvery = () => BOSS_STRIKE_EVERY;
let BOSS = null;
function bossStart(lv, mateId) {
  const W = weekOf(today()), L = BOSS_LV[lv], mate = mateId ? PROFILES.find(p => p.id === mateId) : null, mst = mate ? friendSave(mate.id) : null;
  const players = [{ id: PROFILE.id, name: PROFILE.name, st: S }].concat(mate && mst ? [{ id: mate.id, name: mate.name, st: mst }] : []);
  const nMe = players.length > 1 ? Math.ceil(L.words / 2) : L.words;
  players[0].q = bossWords(S, nMe, W); if (players[1]) players[1].q = bossWords(mst, L.words - nMe, W);
  players.forEach(p => { p.pet = (p.st.pets || [])[p.st.active || 0] || null; p.hp = p.max = bossHearts(lv) * 2; });   // in half hearts
  BOSS = { lv, W, hp: L.words, max: L.words, players, turn: 0, typed: '', busy: false, hits: 0, tries: 0, strikes: 0, mate: mateId };
  route('boss'); bossNext(true);
}
function bossCur() { return BOSS.players[BOSS.turn]; }
function bossNext(first) {
  if (!BOSS) return;
  if (BOSS.hp <= 0) return bossWin();
  if (!first) { BOSS.tries++; if ((BOSS.tries + 1) % bossStrikeEvery(BOSS) === 0) return bossStrike(); }
  bossTurn(first);
}
function bossTurn(first) {
  const P = BOSS.players, up = i => P[i] && P[i].hp > 0 && P[i].q.length;
  if (!first && P.length > 1 && up(1 - BOSS.turn)) BOSS.turn = 1 - BOSS.turn;
  if (!up(BOSS.turn) && P.length > 1) BOSS.turn = 1 - BOSS.turn;
  BOSS.typed = ''; BOSS.busy = false; renderBoss();
}
const hearts = p => Array.from({ length: p.max / 2 }, (_, i) => `<i class="heart ${p.hp >= i * 2 + 2 ? 'full' : p.hp === i * 2 + 1 ? 'half' : ''}"></i>`).join('');
const heartsTxt = h => (h / 2) + (h === 2 ? ' heart' : ' hearts');
function bossStrike() {
  const B = BOSS, P = B.players, L = bossLv(B.lv);
  B.strikes++; P.forEach(p => { if (p.hp > 0) p.hp--; });                // everyone loses half a heart
  renderBoss({ hit: 'all' });
  SFX.bad(); const img = $('#bossImg'); img.classList.add('attack');
  $('#bossArena').classList.add('hurt');
  const out = P.every(x => x.hp <= 0);
  $('#bStrike').innerHTML = `<p class="strikemsg">${esc(L.name)} strikes back! ${P.length > 1 ? 'Everyone loses' : 'You lose'} half a heart.
    ${out ? '' : P.map(p => `${esc(p.name)}: ${heartsTxt(p.hp)} left.`).join(' ')}</p>`;
  setTimeout(() => { if (BOSS !== B) return; out ? bossLose() : bossTurn(false); }, 1900);
}
// ---- losing, and paying to fight again ----
const bossLosses = (lv, W, ids) => Math.max(0, ...ids.map(id => { const st = id === PROFILE.id ? S : friendSave(id); const b = st && st.boss; return b && b.w === W && b.lost ? b.lost[lv] || 0 : 0; }));
const bossTeamCost = n => n <= 0 ? 0 : 5 * n;                                   // the whole team's price after n lost fights
const bossAgainCost = (n, k = 2) => Math.round(bossTeamCost(n) / Math.max(1, k) * 10) / 10;   // each player's share
const bossOutOfTries = n => n >= BOSS_MAX_TRIES;
const bossPriceTxt = (n, k) => bossOutOfTries(n) ? `That was try ${BOSS_MAX_TRIES} of ${BOSS_MAX_TRIES}. No more fights with this boss this week.` : `Fighting again costs ${coinAmt(bossTeamCost(n))}${k > 1 ? ` together (${coinAmt(bossAgainCost(n, k))} each)` : ''}. Try ${n + 1} of ${BOSS_MAX_TRIES}.`;
const noteLoss = (st, W, lv, n) => { if (!st.boss || st.boss.w !== W) st.boss = { w: W, done: {} }; st.boss.lost = st.boss.lost || {}; st.boss.lost[lv] = Math.max(st.boss.lost[lv] || 0, n); };
// change a partner's save from this device (their prize, their coins): the newest copy, changed, saved here and online
async function editPartner(pid, fn) {
  let st = localSave(pid);
  if (cloudDb) { const d = await profDoc(pid).get().catch(() => null);
    if (d && d.exists && d.data().json && (d.data().savedAt || 0) > ((st && st.savedAt) || 0)) st = migrate(JSON.parse(d.data().json), pid); }
  if (!st || fn(st) === false) return;
  st.savedAt = Date.now(); lsSet(lsKey(pid), JSON.stringify(st));
  const prof = PROFILES.find(p => p.id === pid); if (prof) { prof.savedAt = st.savedAt; storeProfiles(); }
  if (typeof FCACHE !== 'undefined') delete FCACHE[pid];
  if (cloudDb) await pushProfile(pid);
}
// start a fight; after a lost one this week, each player pays first
function bossTry(lv, mateId) {
  const W = weekOf(today()), ids = [PROFILE.id].concat(mateId ? [mateId] : []), lost = bossLosses(lv, W, ids), cost = bossAgainCost(lost, ids.length);
  if (bossOutOfTries(lost)) { openModal(`<h2 class="mtitle">${esc(bossLv(lv).name)} has had enough for this week</h2><p class="center">You fought it ${BOSS_MAX_TRIES} times. A new boss comes next Saturday!</p><div class="row"><button class="btn" id="baNo">OK</button></div>`); $('#baNo').addEventListener('click', () => closeModal(true)); return; }
  if (!cost) return bossStart(lv, mateId);
  const mate = mateId && PROFILES.find(p => p.id === mateId), mst = mateId && friendSave(mateId), short = [];
  if (S.coins < cost) short.push(`${PROFILE.name} needs $${money(cost - S.coins)} more`);
  if (mst && (mst.coins || 0) < cost) short.push(`${mate.name} needs $${money(cost - (mst.coins || 0))} more`);
  openModal(`<h2 class="mtitle">Fight ${esc(bossLv(lv).name)} again?</h2><div class="center"><img class="pxi bossbig ${bossCls(lv)}" src="${bossPic(lv)}" alt=""></div>
    <p class="center">Try ${lost + 1} of ${BOSS_MAX_TRIES}. It costs <b>${coinAmt(bossTeamCost(lost))}</b>${mate ? ` together: <b>${coinAmt(cost)} each</b> (${esc(PROFILE.name)} and ${esc(mate.name)})` : ''}. Your hearts come back full.</p>
    ${short.length ? `<p class="center bad">${esc(short.join('. '))}. Spell more words to earn coins!</p>` : ''}
    <div class="row">${short.length ? '' : `<button class="btn go big" id="baPay">Pay and fight!</button>`}<button class="btn" id="baNo">Not now</button></div>`);
  $('#baNo').addEventListener('click', () => closeModal(true));
  const pay = $('#baPay'); if (pay) pay.addEventListener('click', () => {
    closeModal(true); S.coins = Math.round((S.coins - cost) * 10) / 10; save(); renderHud();
    if (mateId) editPartner(mateId, st => { st.coins = Math.round(((st.coins || 0) - cost) * 10) / 10; }).catch(e => console.warn('boss fee', e));
    SFX.coin(); bossStart(lv, mateId);
  });
}
function bossLose() {
  const B = BOSS, L = bossLv(B.lv); BOSS = null; SFX.bad();
  const ids = B.players.map(p => p.id), n = bossLosses(B.lv, B.W, ids) + 1;
  noteLoss(S, B.W, B.lv, n); save();
  if (B.mate) editPartner(B.mate, st => noteLoss(st, B.W, B.lv, n)).catch(e => console.warn('boss loss', e));
  $('#bossBody').innerHTML = `<div class="panel results bosswin"><h2 class="rt center">${esc(L.name)} won this time!</h2>
    <div class="center"><img class="pxi bossbig ${bossCls(B.lv)}" src="${bossPic(B.lv)}" alt=""></div>
    <p class="center">You knocked off <b>${B.max - B.hp}</b> of its ${B.max} health. Remember the words it showed you!</p>
    <p class="center">${bossPriceTxt(n, ids.length)}</p>
    <div class="row">${bossOutOfTries(n) ? '' : '<button class="btn go big" id="bAgain">Try again</button>'}<button class="btn" id="bHome">Home</button></div></div>`;
  const ag = $('#bAgain'); if (ag) ag.addEventListener('click', () => bossTry(B.lv, B.mate)); $('#bHome').addEventListener('click', () => route('home'));
}
function renderBoss(strike) {
  const B = BOSS, L = bossLv(B.lv), p = bossCur(), w = BY_ID[p.q[0]], next = bossStrikeEvery(B) - (B.tries + 1) % bossStrikeEvery(B);
  $('#bossTitle').textContent = `Level ${B.lv}: ${L.name}`;
  const arena = `<div class="panel bossarena" id="bossArena">
      <div class="bosshp"><i style="width:${B.hp / B.max * 100}%"></i><span>${B.hp} / ${B.max}</span></div>
      <img class="pxi bossbig ${bossCls(B.lv)}" id="bossImg" src="${bossPic(B.lv)}" alt="${esc(L.name)}">
      <p class="strikein">${strike ? '' : `\u26a0\ufe0f It strikes back in <b>${next}</b> word${next === 1 ? '' : 's'}`}</p>
      <div class="bossteam">${B.players.map((q, i) => `<div class="bossp ${!(strike && strike.hit) && i === B.turn ? 'on' : ''} ${q.hp <= 0 || q.away ? 'ko' : ''} ${strike && (strike.hit === 'all' || strike.hit === i) ? 'hurt' : ''}">${q.pet ? `<img class="pxi" src="${petURL(q.pet)}" alt="">` : ''}<b>${esc(q.name)}</b><span class="hearts" aria-label="${heartsTxt(q.hp)}">${hearts(q)}</span><small>${q.away ? 'away' : q.hp > 0 ? `${q.q.length} left` : 'knocked out'}</small></div>`).join('')}</div>
    </div>`;
  if (strike && strike.watch) { $('#bossBody').innerHTML = arena + '<div class="fb" id="bFb" aria-live="polite"></div>'; return; }   // online: a move being shown
  if (strike) { $('#bossBody').innerHTML = arena + '<div id="bStrike" aria-live="assertive"></div>'; return; }
  if (B.net && (B.turn !== B.me || B.players[B.me].away)) { $('#bossBody').innerHTML = arena + netWatchHtml(B); netWireWatch(); return; }   // online: the other player's turn
  $('#bossBody').innerHTML = arena + `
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
  if (BOSS.net) { const typed = BOSS.typed; setTimeout(() => bossNetAttack(ok, id, typed), 350); return; }   // online: the move goes to the shared fight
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
  const owned = (st && st.owned) || {}, E = playerEvent(st, W);
  if (!E) return ['$:' + BOSS_COINS];                                         // between seasons, or all found
  const { ev, wk } = E, out = [];
  const cl = shuffle(ev.looks.filter(id => !owned[id])).map(id => 'c:' + id);
  const left = boxThings(ev.set).filter(t => !evOwns(owned, ev, t)), dc = shuffle(left.filter(t => t !== 'f:' + ev.first));
  if (left.includes('f:' + ev.first)) dc.unshift('f:' + ev.first);           // its first thing (the tree, the lantern) comes first
  const things = n => { while (n-- > 0 && dc.length) out.push(dc.shift()); };
  if (lv === 1) {
    if (cl.length) out.push(...(wk >= 5 ? cl.splice(0) : [cl.shift()]));    // a look (from weekend 5 on: any still missing)
    if (wk === 4) things(rnd(1, 2));
    if (wk === 5) things(rnd(2, 3));
    if (wk >= 6) things(dc.length - (dc.length > 3 ? rnd(2, 3) : 0));
    if (wk <= 3 && !out.length) things(rnd(1, 2));                            // a look already owned: a room thing instead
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
    else if (FURN[k]) { const n = FURN[k].set ? setCountOf(k) : 1;              // a pair (the silk lanterns) comes as two
      S.owned['f-' + k] = boughtF(k) + n; if (pet) { pet.room = pet.room || defaultRoom(); for (let i = 0; i < n; i++) placeItem(pet.room, k, true); } } });
  EVENTS.forEach(ev => {
    if (!S.owned['set-' + ev.set] && boxThings(ev.set).every(hasBoxThing)) {  // every room thing: the whole room (the pieces now come with the set)
      S.owned['set-' + ev.set] = 1; boxThings(ev.set).forEach(t => { if (t.startsWith('f:')) delete S.owned['f-' + t.slice(2)]; });
    }
    S.evDone = S.evDone || {}; if (!S.evDone[ev.k] && evComplete(S, ev)) S.evDone[ev.k] = weekOf(today());   // the next season starts next weekend
  });
}
function dropInfo(d, pet) {
  const kind = d.slice(0, 1), k = d.slice(2);
  if (kind === '$') return { name: '$' + k + ' coins', img: `<span class="bigcoin">${icon('coin', 'coin')}</span>` };
  if (kind === 'c') { const it = SHOP.find(i => i.id === k); return it ? { name: it.name, img: itemPreview(it, pet || undefined) } : { name: k, img: '' }; }
  if (kind === 'w' || d.startsWith('fl:')) return boxThingInfo(d);
  const n = FURN[k] && FURN[k].set ? setCountOf(k) : 1;
  return { name: FURN[k] ? FURN[k].name : k, img: `<img class="prev furn" src="${imgSrc('it-' + k)}" alt="">${n > 1 ? `<img class="prev furn pair" src="${imgSrc('it-' + k)}" alt="">` : ''}` };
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
  $('#bossBody').innerHTML = `<div class="panel results bosswin"><h2 class="rt center">You beat ${esc(bossLv(lv).name)}!</h2>
    <div class="center"><img class="pxi bossbig ${bossCls(lv)} down" src="${bossPic(lv)}" alt=""></div>
    <div class="lboxes">${B.players.map(p => `<div><h3 class="center">${esc(p.name)}'s lucky box</h3>${luckyBoxHtml(drops[p.id], p.pet)}</div>`).join('')}</div>
    ${B.players.length > 1 ? `<p class="muted small center">${esc(B.players[1].name)}'s prizes are already in ${esc(B.players[1].name)}'s game.</p>` : ''}
    ${B.players.map(p => { const st = p.id === PROFILE.id ? S : null, E = st && EVENTS.find(ev => !evComplete(st, ev) || ev === EVENTS[EVENTS.length - 1]);
      return E ? `<p class="center small">${E.icon} ${esc(p.name)}'s ${esc(E.name)} prizes: <b>${E.looks.filter(id => st.owned[id]).length} of ${E.looks.length}</b> looks, <b>${boxGot(E.set)} of ${boxThings(E.set).length}</b> room things${S.owned['set-' + E.set] ? ' \u2014 the whole room is theirs!' : ''}</p>` : ''; }).join('')}
    ${lv === 1 ? bossStatusHtml(next) : ''}
    <div class="row">${next.ready && next.lv === 2 ? '<button class="btn go big" id="bLv2">Fight level 2!</button>' : ''}<button class="btn" id="bHome">Home</button></div></div>`;
  const mate = B.players[1] ? B.players[1].id : null; BOSS = null;
  wireLuckyBoxes($('#bossBody')); $('#bHome').addEventListener('click', () => route('home'));
  const l2 = $('#bLv2'); if (l2) l2.addEventListener('click', () => bossTry(2, mate));
}
// The partner fought at this device, so their prizes go straight into their save: the newest copy (online or here),
// with the prizes added, saved here and online. If that fails (offline), the prizes still wait in the winner's save
// and claimBossDrops() gives them the next time the partner plays.
async function giveDropsTo(pid, drops, key) {
  try {
    let st = localSave(pid);
    if (cloudDb) { const d = await profDoc(pid).get().catch(() => null);
      if (d && d.exists && d.data().json && (d.data().savedAt || 0) > ((st && st.savedAt) || 0)) st = migrate(JSON.parse(d.data().json), pid); }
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
    if (BOSS && BOSS.net) {
      const other = BOSS.players[1 - BOSS.me];
      openModal(`<h2 class="mtitle">Leave the fight?</h2><p class="msub">${esc(other.name)} can keep fighting alone, and you can jump back in later.</p><div class="row"><button class="btn go" id="bqStay">Keep fighting</button><button class="btn" id="bqLeave">Leave</button></div>`);
      $('#bqStay').addEventListener('click', () => closeModal(true)); $('#bqLeave').addEventListener('click', () => { closeModal(true); bossNetLeave(); });
      return;
    }
    if (!BOSS && typeof NET !== 'undefined' && NET.d && NET.d.status === 'invite' && NET.d.host === (PROFILE && PROFILE.id)) { const x = NET.d; x.status = 'off'; netWrite(x); return route('home'); }
    if (!BOSS || !BOSS.hits) { BOSS = null; return route('home'); }
    openModal(`<h2 class="mtitle">Leave the fight?</h2><p class="msub">If you leave now, the boss gets all its health back.</p><div class="row"><button class="btn go" id="bqStay">Keep fighting</button><button class="btn" id="bqLeave">Leave</button></div>`);
    $('#bqStay').addEventListener('click', () => closeModal(true)); $('#bqLeave').addEventListener('click', () => { closeModal(true); BOSS = null; route('home'); });
  });
  document.addEventListener('keydown', e => {
    if (currentScreen !== 'boss' || !BOSS || !$('#modal').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') { const nb = $('#bNext'); e.preventDefault(); if (nb) nb.click(); else bossKey('enter'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); bossKey('back'); return; }
    if (e.key === ' ') { e.preventDefault(); if (BOSS.busy) return; const w = BY_ID[bossCur().q[0]]; if (w) say(hearText(w)); return; }
    if (/^[a-zA-Z']$/.test(e.key)) bossKey(e.key.toLowerCase());
  });
}
