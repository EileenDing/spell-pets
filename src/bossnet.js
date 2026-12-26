// ================= ONLINE BOSS FIGHT (Dec 26, 2026) =================
// Two players fight the same boss, each on their own device. They still take turns, one word each; every device shows the
// same boss, health bar and hearts, and the boss shakes on both screens when either player hits it.
// The fight lives in one shared record, dev/bosslive (every family device signs in with the parent account):
//   { id, W, lv, status: 'invite' | 'on' | 'won' | 'lost' | 'off' | 'no', host, mate, cost, lossN, created, upd, seq,
//     players: [{ id, name, pet, q: [word ids], hp, max, away }], hp, max, turn, tries, strikes,
//     ev: { type: 'join' | 'hit' | 'miss' | 'away' | 'back', by, id, typed, strike } }   the last thing that happened
// Only the device whose player has the turn writes a move; the other device watches. Each device looks after its own
// player only: the fee (when the fight starts), a lost fight (S.boss.lost) and the prizes (S.boss.done, S.bossGot).
// A player who leaves (or stops answering for a while) is marked away; the other keeps going alone and gets extra words.
const NET_DOC = 'dev/bosslive', NET_INVITE_MIN = 15, NET_AWAY_SEC = 45;
const NET = { d: null, seen: 0, anim: null, unsub: null, declined: {}, asked: {} };
const netRoute = () => { NET.route = 1; try { route('boss'); } finally { NET.route = 0; } };
const netOn = () => !!(cloudDb && IS_OWNER && PROFILE && !PROFILE.test);
const netMine = d => d && PROFILE && d.players && d.players.some(p => p.id === PROFILE.id);
const netMe = d => d.players.findIndex(p => p.id === PROFILE.id);
const netFresh = d => d && d.W === weekOf(today()) && Date.now() - (d.upd || 0) < 6 * 3600e3;
const netPet = st => { const p = (st && st.pets || [])[(st && st.active) || 0]; return p ? JSON.parse(JSON.stringify(p)) : null; };
function netWrite(d) {
  d.seq = (d.seq || 0) + 1; d.upd = Date.now();
  NET.d = d; netShow(d);                                      // show it here at once; the other device gets it from the database
  return cloudDb.doc(NET_DOC).set(JSON.parse(JSON.stringify(d))).catch(e => { console.warn('boss online', e); toast('Could not reach the other device. Check the internet.'); });
}
function bossNetInit() {
  if (NET.unsub || !cloudDb || !IS_OWNER) return;
  try { NET.unsub = cloudDb.doc(NET_DOC).onSnapshot(s => { const d = s.exists ? s.data() : null; if (!d) return; if (NET.d && NET.d.id === d.id && (d.seq || 0) < (NET.d.seq || 0)) return; NET.d = d; netShow(d); }, e => console.warn('boss online', e)); }
  catch (e) { console.warn('boss online', e); }
}
// ---- starting: invite, join ----
function bossNetInvite(lv, mateId) {
  const W = weekOf(today()), L = BOSS_LV[lv], mate = PROFILES.find(p => p.id === mateId), mst = friendSave(mateId) || {};
  const ids = [PROFILE.id, mateId], n = bossLosses(lv, W, ids), cost = bossAgainCost(n, 2);
  if (bossOutOfTries(n)) { openModal(`<h2 class="mtitle">${esc(bossLv(lv).name)} has had enough for this week</h2><p class="center">You fought it ${BOSS_MAX_TRIES} times. A new boss comes next Saturday!</p><div class="row"><button class="btn" id="bnOk">OK</button></div>`); $('#bnOk').addEventListener('click', () => closeModal(true)); return; }
  const short = [];
  if (S.coins < cost) short.push(`${PROFILE.name} needs $${money(cost - S.coins)} more`);
  if ((mst.coins || 0) < cost) short.push(`${mate.name} needs $${money(cost - (mst.coins || 0))} more`);
  if (short.length) { openModal(`<h2 class="mtitle">Not enough coins</h2><p class="center">This try costs <b>${coinAmt(cost)} each</b>.</p><p class="center bad">${esc(short.join('. '))}.</p><div class="row"><button class="btn" id="bnOk">OK</button></div>`); $('#bnOk').addEventListener('click', () => closeModal(true)); return; }
  const hp = L.words, me = { id: PROFILE.id, name: PROFILE.name, pet: netPet(S), q: bossWords(S, Math.ceil(hp / 2), W), hp: bossHearts(lv) * 2, max: bossHearts(lv) * 2 };
  const them = { id: mateId, name: mate.name, pet: netPet(mst), q: [], hp: bossHearts(lv) * 2, max: bossHearts(lv) * 2 };
  const d = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), W, lv, status: 'invite', host: PROFILE.id, mate: mateId, cost, lossN: n + 1,
    created: Date.now(), seq: 0, players: [me, them], hp, max: hp, turn: 0, tries: 0, strikes: 0, ev: null };
  BOSS = null; netRoute(); netWrite(d);
}
function netAskJoin(d) {
  if (NET.asked[d.id] || NET.declined[d.id] || P || (currentScreen === 'boss' && BOSS) || !$('#modal').hidden) return;
  NET.asked[d.id] = 1;
  const host = d.players[0], short = S.coins < d.cost;
  openModal(`<h2 class="mtitle">${esc(host.name)} wants to fight with you!</h2><div class="center"><img class="pxi bossbig ${bossCls(d.lv)}" src="${bossPic(d.lv)}" alt=""></div>
    <p class="center"><b>Level ${d.lv}: ${esc(bossLv(d.lv).name)}</b>. You each fight on your own ${'device'} and take turns, one word each.</p>
    ${d.cost ? `<p class="center">Try ${d.lossN} of ${BOSS_MAX_TRIES}: it costs <b>${coinAmt(d.cost)} each</b> this time.</p>` : ''}${short ? `<p class="center bad">You need $${money(d.cost - S.coins)} more. Spell more words to earn coins!</p>` : ''}
    <div class="row">${short ? '' : '<button class="btn go big" id="bnJoin">Join the fight!</button>'}<button class="btn" id="bnNo">Not now</button></div>`);
  $('#bnNo').addEventListener('click', () => { closeModal(true); NET.declined[d.id] = 1; const x = NET.d; if (x && x.id === d.id && x.status === 'invite') { x.status = 'no'; netWrite(x); } });
  const j = $('#bnJoin'); if (j) j.addEventListener('click', () => { closeModal(true); netJoin(d.id); });
}
function netJoin(bid) {
  const d = NET.d; if (!d || d.id !== bid || d.status !== 'invite') { toast('That fight has ended.'); return; }
  const i = netMe(d); if (i < 0) return;
  const p = d.players[i]; p.name = PROFILE.name; p.pet = netPet(S); p.q = bossWords(S, d.max - d.players[0].q.length, d.W);
  d.status = 'on'; d.ev = { type: 'join', by: i };
  BOSS = null; netRoute(); netWrite(d);
}
// each device pays its own player's fee once, when the fight starts
function netPay(d) {
  if (!d.cost || S.bossFee === d.id) return;
  S.bossFee = d.id; S.coins = Math.round((S.coins - d.cost) * 10) / 10; save(); renderHud(); SFX.coin();
}
// ---- what every device does with the shared record ----
function netShow(d) {
  if (!PROFILE || !netMine(d) || !netFresh(d)) return;
  const i = netMe(d), watching = currentScreen === 'boss' && BOSS && BOSS.net === d.id;
  if (d.status === 'invite' && d.mate === PROFILE.id) { if (Date.now() - d.created < NET_INVITE_MIN * 60e3) netAskJoin(d); return; }
  if (d.status === 'won' || d.status === 'lost') {
    if (watching && d.seq > NET.seen) { NET.seen = d.seq; BOSS = netBoss(d); netAnimate(d, () => netFinish(d)); }
    else if (!watching || d.seq < NET.seen) netFinish(d);
    return;
  }
  if (currentScreen !== 'boss') return;                       // not looking at the fight (left it, or another screen)
  if (d.status === 'invite') return netWaiting(d);
  if (d.status === 'no' || d.status === 'off') { if (BOSS && BOSS.net) BOSS = null; return netEnded(d); }
  if (d.status !== 'on') return;
  netPay(d);
  if (watching && d.seq <= NET.seen) return;
  NET.seen = d.seq; BOSS = netBoss(d);
  const me = d.players[i], o = d.players[1 - i];
  if (d.turn === i && !me.away && o.away && me.q.length < d.hp && !(d.ev && ['hit', 'miss'].includes(d.ev.type) && watching)) return netTopUp();   // alone now: enough of my own words for the rest
  const ev = d.ev;
  if (!watching || !ev || !['hit', 'miss'].includes(ev.type)) { clearTimeout(NET.anim); return renderBoss(); }
  netAnimate(d, () => netAfter(d));
}
// a hit or a miss, on every screen: the boss shakes (or dodges) and everyone sees who did it
function netAnimate(d, then) {
  clearTimeout(NET.anim);
  const ev = d.ev || {}, i = netMe(d);
  if (!['hit', 'miss'].includes(ev.type)) { NET.anim = setTimeout(then, 300); return; }
  renderBoss({ watch: true });
  const img = $('#bossImg'), who = ev.by === i ? '' : esc(d.players[ev.by].name);
  if (ev.type === 'hit') {
    img.classList.remove('hit'); void img.offsetWidth; img.classList.add('hit'); SFX.shoot(); setTimeout(SFX.good, 120);
    $('#bFb').innerHTML = `<span class="good">${icon('check')} ${who ? who + ' hit it!' : 'Hit!'} ${d.hp ? '' : 'The boss is going down!'}</span>`;
    NET.anim = setTimeout(then, 1300);
  } else {
    img.classList.remove('dodge'); void img.offsetWidth; img.classList.add('dodge'); SFX.bad();
    const w = BY_ID[ev.id] || { w: '' };
    $('#bFb').innerHTML = `<div class="answer"><span class="badtxt">${icon('cross')} The boss dodged ${who ? who + "'s attack" : 'your attack'}! The right spelling is</span><div class="typed">${[...w.w].map(c => `<span class="tile ok">${esc(c)}</span>`).join('')}</div></div>`;
    if (!who) say(hearText(w));
    NET.anim = setTimeout(then, 3400);
  }
}
function netStrikeAnim(d) {
  renderBoss({ hit: 'all' });                                 // the boss strikes back on every screen
  SFX.bad(); const img = $('#bossImg'); img.classList.add('attack'); $('#bossArena').classList.add('hurt');
  const out = d.players.filter(p => !p.away).every(p => p.hp <= 0);
  $('#bStrike').innerHTML = `<p class="strikemsg">${esc(bossLv(d.lv).name)} strikes back! Everyone loses half a heart. ${out ? '' : d.players.map(p => `${esc(p.name)}: ${heartsTxt(p.hp)} left.`).join(' ')}</p>`;
}
function netAfter(d) {
  if (!BOSS || BOSS.net !== d.id || NET.d.seq !== d.seq) return;
  const i = netMe(d), me = d.players[i];
  if (d.turn === i && d.players[1 - i].away && me.q.length < d.hp && !(d.ev && d.ev.strike)) return netTopUp();
  if (!d.ev || !d.ev.strike) return renderBoss();
  netStrikeAnim(d);
  NET.anim = setTimeout(() => { if (!(BOSS && BOSS.net === d.id && NET.d.seq === d.seq)) return; const i = netMe(d); if (d.turn === i && d.players[1 - i].away && d.players[i].q.length < d.hp) netTopUp(); else renderBoss(); }, 1900);
}
function netTopUp() {
  const d = JSON.parse(JSON.stringify(NET.d)), i = netMe(d), p = d.players[i];
  p.q = p.q.concat(bossWords(S, d.hp + p.q.length + 6, d.W).filter(w => !p.q.includes(w))).slice(0, Math.max(d.hp, p.q.length));
  d.ev = { type: 'fill', by: i }; netWrite(d);
}
function netFinish(d) {
  if (d.status === 'won') return netWon(d);
  if (d.ev && d.ev.strike && currentScreen === 'boss' && BOSS && BOSS.net === d.id) { netStrikeAnim(d); NET.anim = setTimeout(() => netLost(d), 1900); return; }
  netLost(d);
}
// the shared record as the BOSS object renderBoss() draws
function netBoss(d) {
  const me = netMe(d);
  return { net: d.id, lv: d.lv, W: d.W, hp: d.hp, max: d.max, turn: d.turn, tries: d.tries, strikes: d.strikes, me, typed: '', busy: d.turn !== me,
    hits: d.max - d.hp, mate: d.mate, players: d.players.map(p => ({ ...p, st: p.id === PROFILE.id ? S : null })) };
}
function netWaiting(d) {
  BOSS = null; const mate = d.players[1];
  $('#bossTitle').textContent = `Level ${d.lv}: ${bossLv(d.lv).name}`;
  $('#bossBody').innerHTML = `<div class="panel center netwait"><img class="pxi bossbig ${bossCls(d.lv)}" src="${bossPic(d.lv)}" alt="">
    <h2>Waiting for ${esc(mate.name)}\u2026</h2><p>Ask ${esc(mate.name)} to open Spell Pets on their own ${'device'} and choose <b>${esc(mate.name)}</b>. A <b>Join the fight!</b> button pops up there.</p>
    <button class="btn" id="bnCancel">Cancel</button></div>`;
  $('#bnCancel').addEventListener('click', () => { const x = NET.d; if (x && x.id === d.id && x.status === 'invite') { x.status = 'off'; netWrite(x); } route('home'); });
}
function netEnded(d) {
  const other = d.players[1 - netMe(d)];
  $('#bossBody').innerHTML = `<div class="panel center netwait"><h2>${d.status === 'no' ? `${esc(other.name)} can't fight right now.` : 'The fight was called off.'}</h2>
    <p>You can try again later.</p><button class="btn go" id="bnHome">Home</button></div>`;
  $('#bnHome').addEventListener('click', () => route('home'));
}
// ---- a move: only the player with the turn writes it ----
function bossNetAttack(ok, id, typed) {
  const d = JSON.parse(JSON.stringify(NET.d)), i = netMe(d);
  if (d.status !== 'on' || d.turn !== i) return;
  const p = d.players[i], P = d.players;
  if (ok) { p.q.shift(); d.hp--; } else p.q.splice(Math.min(p.q.length, 2), 0, p.q.shift());
  let strike = false;
  if (d.hp <= 0) d.status = 'won';
  else {
    d.tries++;
    if ((d.tries + 1) % bossStrikeEvery() === 0) { strike = true; d.strikes++; P.forEach(x => { if (x.hp > 0 && !x.away) x.hp--; }); }
    if (P.filter(x => !x.away).every(x => x.hp <= 0)) d.status = 'lost';
    else d.turn = netNextTurn(d, i);
  }
  d.ev = { type: ok ? 'hit' : 'miss', by: i, id, typed, strike };
  netWrite(d);
}
function netNextTurn(d, cur) {
  const up = k => d.players[k] && d.players[k].hp > 0 && !d.players[k].away && d.players[k].q.length;
  const o = 1 - cur;
  if (up(o)) return o;
  if (up(cur)) return cur;
  return up(o) ? o : cur;
}
// playing alone from here on: the other player is away. This player gets enough of their own words for the rest.
function netGoAlone() {
  const d = JSON.parse(JSON.stringify(NET.d)), i = netMe(d), o = 1 - i; if (d.status !== 'on') return;
  d.players[o].away = true;
  const mine = d.players[i]; if (mine.q.length < d.hp) mine.q = mine.q.concat(bossWords(S, d.hp + mine.q.length + 4, d.W).filter(w => !mine.q.includes(w))).slice(0, d.hp);
  if (mine.hp > 0) d.turn = i;
  if (mine.hp <= 0) d.status = 'lost';
  d.ev = { type: 'away', by: o }; netWrite(d);
}
function netBack() {
  const d = JSON.parse(JSON.stringify(NET.d)), i = netMe(d); if (d.status !== 'on') return;
  const p = d.players[i]; p.away = false;
  if (p.q.length < Math.ceil(d.hp / 2)) p.q = p.q.concat(bossWords(S, Math.ceil(d.hp / 2) + p.q.length + 4, d.W).filter(w => !p.q.includes(w))).slice(0, Math.ceil(d.hp / 2));
  d.ev = { type: 'back', by: i }; netWrite(d);
}
function bossNetLeave() {
  const d = JSON.parse(JSON.stringify(NET.d || {})), i = d.players ? netMe(d) : -1;
  BOSS = null; clearTimeout(NET.anim); route('home');
  if (i >= 0 && d.status === 'on') {
    d.players[i].away = true;
    if (d.players.every(p => p.away || p.hp <= 0)) d.status = 'off';
    else if (d.turn === i) d.turn = 1 - i;
    d.ev = { type: 'away', by: i }; netWrite(d);
  }
}
// the watcher's extra line: whose turn it is, and a way on when the other player stops answering (or this one was away)
function netWatchHtml(B) {
  const d = NET.d, me = d.players[B.me], cur = d.players[d.turn];
  if (me.away) return `<div class="panel center"><p>You left the fight. ${esc(cur.name)} is still fighting!</p><button class="btn go" id="bnBack">Jump back in</button></div>`;
  const slow = Date.now() - (d.upd || 0) > NET_AWAY_SEC * 1000;
  return `<h2 class="center bossturn">${esc(cur.name)}'s turn!</h2><p class="center muted">Watch the boss and cheer ${esc(cur.name)} on. Your turn is next.</p>
    <p class="center ${slow ? '' : 'hidden'}" id="bnSlowP"><button class="btn" id="bnAlone">${esc(cur.name)} isn't answering. Keep fighting alone</button></p><div class="fb" id="bFb" aria-live="polite"></div>`;
}
function netWireWatch() {
  const a = $('#bnAlone'); if (a) a.addEventListener('click', netGoAlone);
  const b = $('#bnBack'); if (b) b.addEventListener('click', netBack);
  const s = $('#bnSlowP'); if (s && s.classList.contains('hidden')) { const d = NET.d, seq = d.seq; setTimeout(() => { if (NET.d && NET.d.seq === seq && $('#bnSlowP')) $('#bnSlowP').classList.remove('hidden'); }, NET_AWAY_SEC * 1000); }
}
// ---- the end, on each device for its own player ----
// Won: this player's own prize, once (S.bossGot). A player who had left the fight gets it too, the next time they are free.
function netWon(d) {
  const key = d.W + ':' + d.lv; S.bossGot = S.bossGot || {};
  const here = currentScreen === 'boss' && BOSS && BOSS.net === d.id;
  if (S.bossGot[key] || (P && !here)) return;
  clearTimeout(NET.anim); BOSS = null;
  const drops = bossDropsFor(PROFILE.id, S, d.lv, d.W);
  S.boss = S.boss && S.boss.w === d.W ? S.boss : { w: d.W, done: {} };
  S.boss.done[d.lv] = { at: Date.now(), with: d.players.map(p => p.id), drops: { [PROFILE.id]: drops }, net: d.id };
  giveDrops(drops); S.bossGot[key] = 1; save(); renderHud(); SFX.fanfare();
  const other = d.players[1 - netMe(d)], next = bossWeek();
  if (!here) {
    openModal(`<h2 class="mtitle">You beat ${esc(bossLv(d.lv).name)}!</h2><p class="msub">${esc(other.name)} finished the fight. Here is your lucky box:</p>${luckyBoxHtml(drops, S.pets[S.active])}<button class="btn big go" id="bpOk">Yay!</button>`);
    wireLuckyBoxes($('#modal')); $('#bpOk').addEventListener('click', () => { closeModal(true); if (currentScreen === 'home') renderHome(); });
    return;
  }
  $('#bossTitle').textContent = `Level ${d.lv}: ${bossLv(d.lv).name}`;
  $('#bossBody').innerHTML = `<div class="panel results bosswin"><h2 class="rt center">You beat ${esc(bossLv(d.lv).name)} together!</h2>
    <div class="center"><img class="pxi bossbig ${bossCls(d.lv)} down" src="${bossPic(d.lv)}" alt=""></div>
    <div class="lboxes"><div><h3 class="center">${esc(PROFILE.name)}'s lucky box</h3>${luckyBoxHtml(drops, S.pets[S.active])}</div></div>
    <p class="muted small center">${esc(other.name)} opens their own lucky box on their ${'device'}.</p>
    ${d.lv === 1 ? bossStatusHtml(next) : ''}
    <div class="row">${next.ready && next.lv === 2 ? '<button class="btn go big" id="bLv2">Fight level 2 together!</button>' : ''}<button class="btn" id="bHome">Home</button></div></div>`;
  wireLuckyBoxes($('#bossBody')); $('#bHome').addEventListener('click', () => route('home'));
  const l2 = $('#bLv2'); if (l2) l2.addEventListener('click', () => bossNetInvite(2, other.id));
}
// Lost: each player's own count of lost fights (it sets the price of the next try).
function netLost(d) {
  const b = S.boss && S.boss.w === d.W ? S.boss : null, here = currentScreen === 'boss' && BOSS && BOSS.net === d.id;
  if (!(b && b.lost && (b.lost[d.lv] || 0) >= d.lossN)) { noteLoss(S, d.W, d.lv, d.lossN); save(); }
  if (!here) return;
  clearTimeout(NET.anim); BOSS = null;
  const L = bossLv(d.lv), other = d.players[1 - netMe(d)];
  $('#bossBody').innerHTML = `<div class="panel results bosswin"><h2 class="rt center">${esc(L.name)} won this time!</h2>
    <div class="center"><img class="pxi bossbig ${bossCls(d.lv)}" src="${bossPic(d.lv)}" alt=""></div>
    <p class="center">Together you knocked off <b>${d.max - d.hp}</b> of its ${d.max} health. Remember the words it showed you!</p>
    <p class="center">${bossPriceTxt(d.lossN, 2)}</p>
    <div class="row">${bossOutOfTries(d.lossN) ? '' : '<button class="btn go big" id="bAgain">Try again together</button>'}<button class="btn" id="bHome">Home</button></div></div>`;
  const ag = $('#bAgain'); if (ag) ag.addEventListener('click', () => bossNetInvite(d.lv, other.id)); $('#bHome').addEventListener('click', () => route('home'));
}
// on the home screen: an invite that came while this player was busy
function bossNetCheck() { if (netOn() && NET.d) netShow(NET.d); }
