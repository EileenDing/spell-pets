// ================= FISHING at Riverside Park, and the AQUARIUM (Dec 2026) =================
// Cast the line, a fish bites, spell words to reel it in. Easy fish need 1 word, bigger ones 2, precious ones 3,
// very rare ones 5. Every catch joins your aquarium. The aquarium buys the precious ones (the price in the guide, up
// to $5) every time you catch one. Finishing an album pays once: $5 to $15 (in the guide).
// The words: first the Mistake notebook; when that is empty, the next new words of the daily lessons (a word got
// right here counts as learned there, a word missed goes into the notebook), then words already learned.
// A notebook word spelled right here stays in the notebook (it is cleared only by the daily lesson's three rounds) but
// fishing skips it until it is missed again: S.fishFix[id] = 1. New words got right here are spot-checked later in
// the daily lesson (up to 2 a day, through the normal three rounds): S.fishNew[id] = day.
// A fish gets away after 3 misses.
//   S.fish = { caught: { <fish>: count }, albums: { <album>: 1 }, earned: coins from the aquarium, v2: 1 (moved to the guide) }
// The fish are the user's fish guide (Dec 20, 2026): 10 albums of 10, in fishdata.js (FISH_ALBUMS, FISH_ROWS), pictures
// in fish/<album>.webp. Each fish has its own chance to bite (all 100 add up to 100%): common 1-word fish 48% in all,
// 2-word 25%, 3-word 17%, 5-word 10%; within each, the old and strange ones (the dinosaur age and older) are rarer.
// The same fish can bite again and again: it is all luck.
const FISH = FISH_ROWS.map(([id, name, zh, album, cell, words, price, bite, size, cm, era, about, zhabout]) => ({ id, name, zh, album, cell, words, price, bite, size, cm, era, about, zhabout }));
const FISH_BY = Object.fromEntries(FISH.map(f => [f.id, f]));
const FISH_RARITY = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 5: 'Legendary' };
const FISH_LINE = 3;
// the fish of the first fishing days (Dec 2026, drawn by the game) that are in the guide too
const FISH_OLD = { goldfish: 'pond-1', carp: 'carps-7', catfish: 'bottom-9', trout: 'rivers-9', pike: 'rivers-10', clownfish: 'reef-1',
  bluetang: 'reef-2', butterfly: 'reef-3', angelfish: 'pond-10', parrotfish: 'reef-10', tuna: 'ocean-8', swordfish: 'ocean-7', sunfish: 'ocean-9',
  oarfish: 'ocean-10', sturgeon: 'bottom-10', dunkle: 'paleozoic-4' };   // (koi, puffer, hammerhead, manta, whale shark and a few others are not in the guide)
function fishState() {
  const F = S.fish = S.fish || { caught: {}, albums: {}, earned: 0 };
  if (!F.v2) {                                   // catches from before the guide: kept where the guide has the same fish
    const caught = {};
    for (const [k, n] of Object.entries(F.caught || {})) { const id = FISH_BY[k] ? k : FISH_OLD[k]; if (id) caught[id] = (caught[id] || 0) + n; }
    F.caught = caught; F.albums = {}; F.v2 = 1;     // the albums are new: each pays once when it is finished
  }
  return F;
}
// ---- a fish picture: its cell of the album's sheet (5 x 2 cells); a dark shape until it is caught ----
function fishImg(f, cls = '', shadow = false) {
  const c = f.cell % 5, r = Math.floor(f.cell / 5);
  return `<span class="fishimg fsp ${cls} ${shadow ? 'shadow' : ''}" role="img" aria-label="${shadow ? 'unknown fish' : esc(f.name)}" style="background-image:url(fish/${f.album}.webp);background-position:${c * 25}% ${r * 100}%"></span>`;
}
// ---- which fish bites: each by its own chance ----
function pickFish() {
  let r = Math.random() * FISH.reduce((a, f) => a + f.bite, 0);
  for (const f of FISH) { r -= f.bite; if (r < 0) return f; }
  return FISH[0];
}
// ---- the words: Mistake notebook first, then the daily lessons' next new words, then learned ones ----
function fishNextWord(used) {
  const ok = id => okWord(BY_ID[id]) && !BY_ID[id].lab && !used.has(id);
  const fix = S.fishFix || {};
  const mis = Object.keys(S.mistakes).filter(id => ok(id) && !fix[id]).sort((a, b) => (S.mistakes[a] < S.mistakes[b] ? -1 : 1));
  if (mis.length) return { id: mis[0], kind: 'mistake' };
  const start = (S.place && S.place.pos) || 0;
  for (const id of [...ORDER.slice(start), ...ORDER.slice(0, start)]) if (ok(id) && !S.seen[id]) return { id, kind: 'new' };
  const old = ORDER.filter(id => ok(id) && S.seen[id]); return { id: old[Math.floor(Math.random() * old.length)], kind: 'practice' };
}

// ---- the fishing screen ----
let FISHING = null;
function renderFishing() {
  const F = fishState(), n = Object.keys(F.caught).length, mis = Object.keys(S.mistakes).filter(id => okWord(BY_ID[id]) && !BY_ID[id].lab && !(S.fishFix || {})[id]).length;
  FISHING = null;
  $('#fishBody').innerHTML = `<div class="panel fishwater idle"><div class="bobber" aria-hidden="true"></div><p class="fishmsg">The river is calm. Cast your line!</p></div>
    <div class="row center"><button class="btn go big" id="fishCast">Cast your line</button><button class="btn" id="fishAqua">Aquarium (${n}/${FISH.length} kinds)</button></div>
    <p class="muted small center">${mis ? `The words come from your Mistake notebook first (${mis} to fix).` : 'Your Mistake notebook is empty, so the words are the next new ones from your lessons.'}
      Easy fish need 1 word, bigger ones 2, precious ones 3 and very rare ones 5. Three misses and the fish gets away!</p>
    ${isTester() ? `<div class="panel testtools"><label>Test: the next fish to bite <select id="fishPick"><option value="">By luck (normal)</option>${FISH_ALBUMS.map(a => `<optgroup label="${esc(a.name)}">${FISH.filter(x => x.album === a.id).map(x => `<option value="${x.id}" ${FISH_TEST === x.id ? 'selected' : ''}>${esc(x.name)} \u00b7 ${x.words} word${x.words > 1 ? 's' : ''}</option>`).join('')}</optgroup>`).join('')}</select></label></div>` : ''}`;
  const fp = $('#fishPick'); if (fp) fp.addEventListener('change', () => { FISH_TEST = fp.value; });
  $('#fishCast').addEventListener('click', fishCast); $('#fishAqua').addEventListener('click', () => route('aqua'));
}
let FISH_TEST = '';                                              // Test profile only: the fish picked to bite next
function fishCast() {
  const f = (isTester() && FISH_BY[FISH_TEST]) || pickFish();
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
    if (S.mistakes[id]) (S.fishFix = S.fishFix || {})[id] = 1;     // stays in the notebook for the daily lesson
    else if (Fi.word.kind === 'new') (S.fishNew = S.fishNew || {})[id] = t;   // spot-check it in a daily lesson
    S.seen[id] = 1; noteWeekWords(1);
    const W = weekOf(t); S.wkSp = S.wkSp || {}; (S.wkSp[W] = S.wkSp[W] || {})[id] = 1;
    Fi.got++; save(); SFX.good();
    if (Fi.got >= Fi.need) return setTimeout(fishLanded, 700);
    $('#fFb').innerHTML = `<span class="good">${icon('check')} Got it! Reel in more\u2026</span>`;
    setTimeout(() => { Fi.word = fishNextWord(Fi.used); Fi.used.add(Fi.word.id); Fi.typed = ''; Fi.busy = false; renderFishTurn(false); }, 900);
  } else {
    S.mistakes[id] = t; S.seen[id] = 1; if (S.fishFix) delete S.fishFix[id]; if (S.fishNew) delete S.fishNew[id];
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
      <h2 class="center">You caught a ${esc(f.name)}! <span class="muted">${esc(f.zh)}</span></h2>
      <p class="center">${stars(f.words)} ${FISH_RARITY[f.words]} \u00b7 ${esc(al.name)} album</p>
      <p class="center small">${esc(f.size)} \u00b7 ${esc(f.cm)} cm${f.era ? ` \u00b7 ${esc(f.era)} period` : ''}</p>
      <p class="center fishabout">${esc(f.about)}<br><span class="muted">${esc(f.zhabout)}</span></p>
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
      <p class="muted small">The aquarium buys rare fish for $2\u20135 each time you catch one. Finish an album for a prize. Any fish can bite again, so keep fishing at Riverside Park!</p>
      <button class="btn go" id="aquaFish">Go fishing</button></div>`
    + FISH_ALBUMS.map(a => { const list = FISH.filter(x => x.album === a.id), got = list.filter(x => F.caught[x.id]).length;
      return `<div class="panel aquatank"><h2 class="shophead">${esc(a.name)} <small class="muted">${got} / ${list.length}</small> ${F.albums[a.id] ? `<span class="good small">\u2713 prize ${coinAmt(a.prize)} collected</span>` : `<span class="small muted">Finish it: ${coinAmt(a.prize)}</span>`}</h2>
        <p class="muted small">${esc(a.zh)} \u00b7 ${esc(a.note)}</p>
        <div class="fishgrid">${list.map(x => { const n = F.caught[x.id] || 0;
          return `<div class="fishcard ${n ? 'got' : 'no'}">${fishImg(x, '', !n)}<b>${n ? esc(x.name) : '???'}</b>${n ? `<small>${esc(x.zh)}</small>` : ''}<small>${stars(x.words)}${n > 1 ? ` \u00b7 \u00d7${n}` : ''}${x.price ? ` \u00b7 ${coinAmt(x.price)}` : ''}</small></div>`; }).join('')}</div></div>`; }).join('');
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
