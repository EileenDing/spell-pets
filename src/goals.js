// ================= TEAM WEEK GOAL and COLLECTION BOOK (Dec 2026) =================
// Team goal: everyone in the family who has played lately works toward one shared number of words a week.
//   S.wk   { '<Monday>': n }  words (and Chinese characters) got right in every round, counted after each session
//   S.wk0  the week counting started (that week is only part counted, so it never sets a goal)
//   S.wkg  { w, g, by: { id: usual week }, at }  the goal for week w, fixed the first time anyone opens the game that week
//   S.wkc  the last week this player opened their lucky box;  S.wkWins  how many weeks the team reached the goal
// Reaching the goal gives every player one lucky box: 4 Christmas things they don't have yet (the tree comes in the first one).
// 16 things (14 pieces + wallpaper + floor) = 4 boxes; with the last one the whole Christmas Room is theirs.
// When there is nothing left to find, a box holds coins instead.
// The goal is the team's usual week: each player's average over their last (up to) 4 full counted weeks, added up.
// Before a player has a full counted week, their usual week is worked out from everything they have learned so far
// (spelling words right + Brainpower words right + Chinese characters learned) over the weeks since they started.
const TEAM_PRIZE = 30, WK_KEEP = 16, BOX_N = 4, BOX_SET = 'xmas', BOX_FIRST = 'xmastree';
// everything in a box set: its pieces (f:key), its wallpaper (w:key) and floor (fl:key)
function boxThings(sk) { const st = ROOM_SETS.find(x => x.k === sk); if (!st) return [];
  return [...new Set(st.items.map(i => 'f:' + i.k))].concat(['w:' + st.wall, 'fl:' + st.floor]); }
function hasBoxThing(t) { const [kind, k] = t.split(':'); return kind === 'f' ? ownsF(k) : kind === 'w' ? ownsW(k) : ownsFl(k); }
const boxGot = sk => boxThings(sk).filter(hasBoxThing).length;
function boxThingInfo(t) { const [kind, k] = t.split(':');
  if (kind === 'f') return { name: FURN[k].name, img: `<img class="prev furn" src="${imgSrc('it-' + k)}" alt="">` };
  const x = (kind === 'w' ? WALLPAPERS : FLOORS).find(v => v.k === k);
  return { name: x.name + (kind === 'w' ? ' wallpaper' : ' floor'), img: `<span class="swatch" style="background-image:url(${imgSrc((kind === 'w' ? 'wall-' : 'floor-') + k)})"></span>` }; }
function openLuckyBox() {
  const left = boxThings(BOX_SET).filter(t => !hasBoxThing(t));
  if (!left.length) { S.coins += TEAM_PRIZE; S.earned += TEAM_PRIZE; return { coins: TEAM_PRIZE, got: [] }; }
  const pick = shuffle(left.filter(t => t !== 'f:' + BOX_FIRST)); if (left.includes('f:' + BOX_FIRST)) pick.unshift('f:' + BOX_FIRST);
  const got = pick.slice(0, BOX_N), pet = S.pets[S.active];
  got.forEach(t => { const [kind, k] = t.split(':'); S.owned[kind + '-' + k] = 1;
    if (kind === 'f' && pet) { pet.room = pet.room || defaultRoom(); placeItem(pet.room, k, true); } });
  if (boxThings(BOX_SET).every(hasBoxThing)) {                // all found: the whole room is theirs (the pieces now come with the set)
    S.owned['set-' + BOX_SET] = 1; boxThings(BOX_SET).forEach(t => { if (t.startsWith('f:')) delete S.owned['f-' + t.slice(2)]; });
  }
  return { coins: 0, got };
}
function noteWeekWords(n) {
  const w = weekOf(today()); S.wk = S.wk || {}; if (!S.wk0) S.wk0 = w;
  if (!n) return; S.wk[w] = (S.wk[w] || 0) + n;
  const ks = Object.keys(S.wk).sort(); while (ks.length > WK_KEEP) delete S.wk[ks.shift()];
}
function learnedSoFar(st) {
  const seen = st.seen || {}, mis = st.mistakes || {}, lab = st.lab || {}, lx = st.labx || {}, z = st.zh || {};
  const zhDone = Object.values(z.done || {}).filter(v => v === 1).length;
  return Object.keys(seen).filter(k => !mis[k]).length + Object.keys(lab.ok || {}).length + Object.keys(lx.ok || {}).length
    + Math.max(0, zhDone * ZH_PER - Object.keys(z.mistakes || {}).length);
}
function usualWeek(st, W) {
  const wk = st.wk || {}, full = [];
  if (st.wk0) for (let w = shiftDay(st.wk0, 7); w < W; w = shiftDay(w, 7)) full.push(wk[w] || 0);
  if (full.length) { const last = full.slice(-4); return last.reduce((a, b) => a + b, 0) / last.length; }
  const days = (st.days || []).slice().sort(); if (!days.length) return 0;
  const weeks = Math.max(1, (daysBetween(days[0], today()) + 1) / 7);
  return learnedSoFar(st) / weeks;
}
function teamMembers() {
  if (typeof PROFILES === 'undefined' || !PROFILE) return [];
  const cut = shiftDay(today(), -28);
  return PROFILES.filter(p => !p.test).map(p => ({ p, st: p.id === PROFILE.id ? S : friendSave(p.id) }))
    .filter(m => m.st && (m.p.id === PROFILE.id || (m.st.days || []).some(d => d >= cut)));
}
function teamGoal() {
  const W = weekOf(today()), mem = teamMembers();
  const fixed = mem.map(m => m.st.wkg).filter(g => g && g.w === W).sort((a, b) => (a.at || 0) - (b.at || 0))[0];
  let goal = fixed;
  if (!goal) {
    const by = {}; let sum = 0; mem.forEach(m => { const a = usualWeek(m.st, W); by[m.p.id] = Math.round(a); sum += a; });
    // counting began part-way through this week (the first week after the update): only the days left are asked for
    const first = mem.every(m => !m.st.wk0 || m.st.wk0 === W), left = 7 - daysBetween(W, today());
    if (first && left < 7) sum = sum * left / 7;
    goal = { w: W, g: Math.max(30, Math.ceil(sum / 10) * 10), by, at: Date.now(), ...(first && left < 7 ? { part: left } : {}) };
    // fix it for the week only once every player's save is on this device (otherwise someone would be left out)
    const allHere = PROFILES.filter(p => !p.test).every(p => p.id === PROFILE.id || friendSave(p.id));
    if (allHere && !PROFILE.test && mem.length) { S.wkg = goal; save(); }
  }
  const got = mem.map(m => ({ id: m.p.id, name: m.p.name, n: (m.st.wk || {})[W] || 0 }));
  return { ...goal, W, got, total: got.reduce((s, x) => s + x.n, 0) };
}
function renderTeamGoal() {
  const box = $('#teamPanel'); if (!box) return;
  let T; try { T = teamGoal(); } catch (e) { console.warn('team goal', e); box.hidden = true; return; }
  if (!T.got.length) { box.hidden = true; return; }
  box.hidden = false;
  const pct = Math.min(100, Math.round(T.total / T.g * 100)), done = T.total >= T.g, opened = S.wkc === T.W;
  const daysLeft = 6 - daysBetween(T.W, today());
  const usual = Object.entries(T.by || {}).map(([id, n]) => { const p = PROFILES.find(x => x.id === id); return p ? `${esc(p.name)} about ${n}` : ''; }).filter(Boolean);
  box.innerHTML = `<h2>${T.got.length > 1 ? 'Team goal this week' : 'My goal this week'}</h2>
    <div class="tgbar ${done ? 'done' : ''}"><i style="width:${pct}%"></i><span><b>${T.total}</b> of <b>${T.g}</b> words</span></div>
    <div class="tgwho">${T.got.map(x => `<span class="tgchip ${x.id === PROFILE.id ? 'me' : ''}"><b>${esc(x.name)}</b> ${x.n}</span>`).join('')}</div>
    ${done ? (opened ? `<p class="good">Goal reached! You opened this week's lucky box. A new goal starts on Monday.</p>`
        : `<p class="good">You did it together! Everyone on the team gets a lucky box.</p><button class="btn go big luckybtn" id="teamChest"><img src="${imgSrc('it-wrappedgifts')}" alt=""> Open my lucky box</button>`)
      : `<p class="note">${T.g - T.total} more word${T.g - T.total === 1 ? '' : 's'} to go${T.got.length > 1 ? ', all together' : ''}. ${daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left.` : 'Last day!'} Reach it and everyone gets a lucky box${boxGot(BOX_SET) < boxThings(BOX_SET).length ? ` with ${BOX_N} Christmas surprises` : ''}!</p>`}
    ${boxThings(BOX_SET).length ? `<p class="small">\ud83c\udf84 Christmas collection: <b>${boxGot(BOX_SET)} of ${boxThings(BOX_SET).length}</b>${S.owned['set-' + BOX_SET] ? ' \u2014 the whole Christmas Room is yours!' : ''}</p>` : ''}
    <p class="muted small">Every word or Chinese character you get right in all rounds counts. The goal is your team's usual week${usual.length ? ` (${usual.join(', ')})` : ''}${T.part ? `, cut down to the last ${T.part} days because counting started this week` : ''}.</p>`;
  const b = $('#teamChest'); if (b) b.addEventListener('click', () => {
    if (S.wkc === T.W) return; S.wkc = T.W; S.wkWins = (S.wkWins || 0) + 1;
    const r = openLuckyBox(); save(); renderHud(); SFX.coin(); setTimeout(SFX.fanfare, 200);
    const n = boxGot(BOX_SET), all = boxThings(BOX_SET).length, whole = !!S.owned['set-' + BOX_SET];
    openModal(`<h2 class="mtitle">Lucky box!</h2>${r.got.length ? `<p class="msub">You and your team reached ${T.g} words this week. Look what was inside:</p>
      <div class="boxgot">${r.got.map((t, i) => { const x = boxThingInfo(t); return `<figure style="animation-delay:${0.25 + i * 0.45}s">${x.img}<figcaption>${esc(x.name)}</figcaption></figure>`; }).join('')}</div>
      <p class="center">\ud83c\udf84 Christmas collection: <b>${n} of ${all}</b></p>
      <p class="center muted small">${whole ? 'You found everything! The whole Christmas Room is yours: put it on in Decorate.' : 'The new furniture is in your home now. Wallpaper and floors wait in Decorate.'}</p>`
      : `<p class="msub">You and your team reached ${T.g} words this week. Here is ${coinAmt(r.coins)} for you!</p>`}<button class="btn big go" id="tcOk">Yay!</button>`);
    $('#tcOk').addEventListener('click', () => closeModal(true)); renderTeamGoal();
  });
}

// ---- Collection book: everything there is to collect; what you don't have yet is a shadow ----
let collTab = 'pets';
function collGroups() {
  const pet = S.pets[S.active] || { kind: 'cat' };
  const wearPrev = it => { try { return itemPreview(it, pet); } catch (e) { return ''; } };
  const furnOwned = k => ownsF(k);
  const furn = FURN_LIST.filter(f => f[3] > 0 || f[8]);
  const sets = ROOM_SETS, walls = WALLPAPERS.filter(x => x.price > 0), floors = FLOORS.filter(x => x.price > 0);
  return [
    { k: 'pets', name: 'Pets', parts: [{ name: 'Pets', items: PET_ORDER.map(kind => { const own = S.pets.some(p => p.kind === kind);
        return { own, name: own ? PETS[kind].name : '???', img: `<img class="pxi prev pet" src="${petURL({ kind })}" alt="">`, wide: 0 }; }) },
      { name: 'Legendary looks', items: PET_ORDER.filter(kind => S.pets.some(p => p.kind === kind) && LEGENDS[kind]).flatMap(kind => [1, 2, 3, 4].map(n => { const own = lgOwn(kind).includes(n);
        return { own, name: own ? LEGENDS[kind][n - 1] : '???', img: `<img class="pxi prev pet" src="${petURL({ kind }, { skin: 'lg:' + kind + '-' + (kind === 'turtle' && n === 1 ? '1a' : n) })}" alt="">` }; })), note: 'Only for pets you have. Fill a pet\u2019s bond to find them.' }] },
    { k: 'clothes', name: 'Clothes', parts: [
      { ghost: 1, name: 'Clothes', items: SHOP.filter(i => i.cat === 'clothes' && !i.legacy).map(it => ({ own: !!S.owned[it.id], name: it.name, img: wearPrev(it) })) },
      { ghost: 1, name: 'Costumes', items: SHOP.filter(i => i.cat === 'costumes' && !i.legacy).map(it => ({ own: !!S.owned[it.id], name: it.name, img: wearPrev(it) })) },
      { ghost: 1, name: 'Skins', items: SHOP.filter(i => i.cat === 'skins' && !i.legacy && (!i.petKind || i.petKind === pet.kind)).map(it => ({ own: !!S.owned[it.id], name: it.name, img: wearPrev(it) })) }] },
    { k: 'furn', name: 'Furniture', parts: FURN_GROUPS.map(([g, label]) => ({ name: label, items: furn.filter(f => f[2] === g).map(([k, name]) => ({ own: furnOwned(k), name, img: `<img class="prev furn" src="${imgSrc('it-' + k)}" alt="" loading="lazy">` })) })) },
    { k: 'rooms', name: 'Rooms', parts: [
      { ghost: 1, name: 'Room sets', wide: 1, items: sets.map(st => ({ own: !!S.owned['set-' + st.k], name: st.name, img: `<img class="prev theme" src="${imgSrc('setprev-' + st.k)}" alt="" loading="lazy">` })) },
      { name: 'Houses', wide: 1, items: HOUSE_LIST.map(([k, , name]) => ({ own: ownsH(k), name, img: `<img class="prev house" src="${imgSrc('house-' + k)}" alt="" loading="lazy">` })) },
      { ghost: 1, name: 'Wallpaper', items: walls.map(x => ({ own: ownsW(x.k), name: x.name, img: `<span class="swatch" style="background-image:url(${imgSrc('wall-' + x.k)})"></span>` })) },
      { ghost: 1, name: 'Floors', items: floors.map(x => ({ own: ownsFl(x.k), name: x.name, img: `<span class="swatch" style="background-image:url(${imgSrc('floor-' + x.k)})"></span>` })) }] },
  ];
}
// counting without drawing anything (the home button shows the total)
function collCount() {
  let own = 0, all = 0; const add = (o) => { all++; if (o) own++; };
  PET_ORDER.forEach(kind => add(S.pets.some(p => p.kind === kind)));
  PET_ORDER.filter(kind => S.pets.some(p => p.kind === kind) && LEGENDS[kind]).forEach(kind => [1, 2, 3, 4].forEach(n => add(lgOwn(kind).includes(n))));
  const kind = (S.pets[S.active] || { kind: 'cat' }).kind;
  SHOP.filter(i => (i.cat === 'clothes' || i.cat === 'costumes' || (i.cat === 'skins' && (!i.petKind || i.petKind === kind))) && !i.legacy).forEach(i => add(!!S.owned[i.id]));
  FURN_LIST.filter(f => f[3] > 0 || f[8]).forEach(f => add(ownsF(f[0])));
  ROOM_SETS.forEach(st => add(!!S.owned['set-' + st.k])); HOUSE_LIST.forEach(h => add(ownsH(h[0])));
  WALLPAPERS.filter(x => x.price > 0).forEach(x => add(ownsW(x.k))); FLOORS.filter(x => x.price > 0).forEach(x => add(ownsFl(x.k)));
  return { own, all };
}
function renderColl() {
  const G = collGroups(), cnt = g => g.parts.reduce((s, p) => [s[0] + p.items.filter(i => i.own).length, s[1] + p.items.length], [0, 0]);
  const tot = G.reduce((s, g) => { const c = cnt(g); return [s[0] + c[0], s[1] + c[1]]; }, [0, 0]);
  const g = G.find(x => x.k === collTab) || G[0];
  $('#collTabs').innerHTML = G.map(x => { const c = cnt(x); return `<button class="tab ${x.k === g.k ? 'sel' : ''}" data-ct="${x.k}" aria-pressed="${x.k === g.k}">${x.name} <small>${c[0]}/${c[1]}</small>${c[0] === c[1] ? ' \u2b50' : ''}</button>`; }).join('');
  $('#collBody').innerHTML = `<div class="panel colltop"><div class="tgbar"><i style="width:${Math.round(tot[0] / tot[1] * 100)}%"></i><span>You have collected <b>${tot[0]}</b> of <b>${tot[1]}</b> things</span></div>
      <p class="muted small">Grey and shadowy things are still waiting to be found. Win coins with your words and fill up the book!</p></div>`
    + g.parts.filter(p => p.items.length).map(p => { const n = p.items.filter(i => i.own).length;
      return `<div class="panel"><h2 class="shophead">${p.name} <small class="muted">${n} / ${p.items.length}</small>${n === p.items.length ? ' \u2b50' : ''}</h2>${p.note ? `<p class="muted small">${p.note}</p>` : ''}
        <div class="collgrid ${p.wide ? 'wide' : ''} ${p.ghost ? 'ghost' : ''}">${p.items.map(i => `<div class="collcard ${i.own ? 'got' : 'no'}"><div class="prevbox ${p.wide ? 'tall' : ''}">${i.img}</div><b>${esc(i.name)}</b></div>`).join('')}</div></div>`; }).join('');
}
function initColl() {
  $('#goColl').addEventListener('click', () => route('coll'));
  $('#collTabs').addEventListener('click', e => { const b = e.target.closest('[data-ct]'); if (!b) return; collTab = b.dataset.ct; renderColl(); });
}
function renderCollButton() { const b = $('#collCount'); if (!b) return; try { const c = collCount(); b.textContent = `${c.own}/${c.all}`; } catch (e) { b.textContent = ''; } }
