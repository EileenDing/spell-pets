// ================= EDDIE'S BRAINPOWER LAB (only in a profile named Eddie) =================
const LAB_PARTS = [{ k: 'A', name: 'Mission A', units: [1, 2, 3, 4] }, { k: 'B', name: 'Mission B', units: [5, 6, 7, 8] }, { k: 'C', name: 'Mission C', units: [9, 10, 11, 12] }];
const LAB_SESS = 12;
const POS_FULL = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', prep: 'preposition', conj: 'conjunction' };
const LAB = LAB_RAW.trim().split('\n').filter(l => l.trim() && !l.startsWith('#')).map((line, i) => {
  const [u, w, d, sn, us] = line.split('|');
  const sp = w.split('/');
  const senses = sn.split(' ~ ').map(x => { const [pd, ex] = x.split('=>'), k = pd.indexOf('='); return { pos: pd.slice(0, k).trim(), def: pd.slice(k + 1).trim(), ex: (ex || '').trim() }; });
  const uses = us.split(' ~ ').map(x => { const [s, o] = x.split('::'); return { s: s.trim(), o: o.split(',').map(t => t.trim()) }; });
  return { id: 'lab:' + sp[0].toLowerCase(), lab: true, unit: +u, i, w: sp[0], alt: sp.map(x => x.toLowerCase()), d: d.split(','), senses, uses, s: uses[0].s, o: uses[0].o, ex: '', cue: '', mean: senses.map(x => x.pos + '. ' + x.def).join(' / ') };
});
LAB.forEach(w => { BY_ID[w.id] = w; });
const labUnit = u => LAB.filter(w => w.unit === u);
function labState() { if (!S.lab) S.lab = { seen: {}, ok: {}, miss: {} }; return S.lab; }
function labBuild(u) {
  const L = labState(), ws = labUnit(u);
  const miss = ws.filter(w => L.miss[w.id]), fresh = ws.filter(w => !L.miss[w.id] && !L.ok[w.id]), old = shuffle(ws.filter(w => L.ok[w.id] && !L.miss[w.id]));
  return shuffle([...miss.map(w => ({ id: w.id, review: true })), ...fresh.map(w => ({ id: w.id, review: false })), ...old.map(w => ({ id: w.id, review: false, practice: true }))].slice(0, LAB_SESS));
}
function startLab(u) {
  if (!S.pets.length) { maybeFirstPet(); return; }
  const items = labBuild(u);
  if (!items.length) { toast('No words in this unit yet.'); return; }
  items.forEach(it => { const w = BY_ID[it.id], k = w.uses.length > 1 ? (w.useNext = ((w.useNext ?? Math.floor(Math.random() * w.uses.length)) + 1) % w.uses.length) : 0; w.s = w.uses[k].s; w.o = w.uses[k].o; });
  P = { mode: 'lab', unit: u, items, round: 1, idx: 0, order: { 1: shuffle(items), 2: shuffle(items), 3: shuffle(items) }, res: Object.fromEntries(items.map(i => [i.id, [null, null, null]])), busy: false, typed: '' };
  route('play'); roundIntro();
}
const posTag = (p, n) => `<span class="pos">${esc(p)}.${n ? ' ' + n : ''}<small>${esc(POS_FULL[p] || '')}</small></span>`;
function labHub() {
  const L = labState();
  return `<div class="panel secretlab"><p class="eyebrow">Top secret · Eddie only</p><h2>Eddie's Brainpower Lab</h2>
    <p>Your class vocabulary, in three rounds: hear it, spell it, use it. Master every word to finish a mission, Agent Eddie!</p>
    ${LAB_PARTS.map(p => {
      const ws = p.units.flatMap(labUnit), done = ws.filter(w => L.ok[w.id]).length;
      return `<div class="labpart"><h3>${p.name} <small>Units ${p.units[0]}–${p.units[p.units.length - 1]}</small></h3>
        <p class="small labsum">${ws.length ? `${done} of ${ws.length} words mastered` : 'Words coming soon'}</p>
        <div class="labunits">${p.units.map(u => {
          const uw = labUnit(u), ud = uw.filter(w => L.ok[w.id]).length, um = uw.filter(w => L.miss[w.id]).length;
          return `<button class="labunit" data-lab="${u}" ${uw.length ? '' : 'disabled'}><b>Unit ${u}</b><span>${uw.length ? `${ud} / ${uw.length}` : 'soon'}</span>${um ? `<em>${um} to fix</em>` : ''}</button>`;
        }).join('')}</div>
        ${ws.length ? `<details class="labstudy"><summary>Study the words</summary>${p.units.filter(u => labUnit(u).length).map(u => `<h4>Unit ${u}</h4><ul>${labUnit(u).map(w => `<li><button class="btn speak tiny" data-say="${esc(w.w)}" aria-label="Hear ${esc(w.w)}">${icon('speaker', 'spk')}</button><div><b>${esc(w.w)}</b>${w.alt.length > 1 ? `<span class="muted small"> (also ${esc(w.alt.slice(1).join(', '))})</span>` : ''}${L.ok[w.id] ? ` <span class="labok">${icon('check')}</span>` : ''}${w.senses.map(s => `<p class="labdef">${posTag(s.pos)} ${esc(s.def)}</p><p class="labex">${exHtml(s.ex, true)}</p>`).join('')}</div></li>`).join('')}</ul>`).join('')}</details>` : ''}
      </div>`;
    }).join('')}
    ${labxHub()}
  </div>`;
}
function labClick(e) {
  const x = e.target.closest('[data-labx]'); if (x) { startLabX(+x.dataset.labx); return true; }
  const u = e.target.closest('[data-lab]'); if (u) { startLab(+u.dataset.lab); return true; }
  const s = e.target.closest('[data-say]'); if (s) { say(s.dataset.say); return true; }
  return false;
}

// ================= EXTRA CHALLENGE: the derived words, meaning and use only, unit by unit in the book's order =================
const LABX = LABX_RAW.trim().split('\n').filter(l => l.trim() && !l.startsWith('#')).map((line, i) => {
  const [u, w, h, sn, us] = line.split('|');
  const sp = w.split('/');
  const senses = sn.split(' ~ ').map(x => { const [pd, ex] = x.split('=>'), k = pd.indexOf('='); return { pos: pd.slice(0, k).trim(), def: pd.slice(k + 1).trim(), ex: (ex || '').trim() }; });
  const uses = us.split(' ~ ').map(x => { const [s, o] = x.split('::'); return { s: s.trim(), o: o.split(',').map(t => t.trim()) }; });
  return { id: 'labx:' + sp[0].toLowerCase(), labx: true, unit: +u, i, w: sp[0], alt: sp.map(x => x.toLowerCase()), head: h.trim(), senses, uses, s: uses[0].s, o: uses[0].o, ex: '', cue: '', mean: senses.map(x => x.pos + '. ' + x.def).join(' / ') };
});
LABX.forEach(w => { BY_ID[w.id] = w; });
const labxUnit = u => LABX.filter(w => w.unit === u);
const LABX_UNITS = [...new Set(LABX.map(w => w.unit))].sort((a, b) => a - b);
const LABX_ROUND = { 1: { name: 'Meaning' }, 2: { name: 'Use it' } };
// words from different units whose meanings are too close to share one question
const LABX_CLOSE = { condescending: ['hubristic'] };
function labxState() { if (!S.labx) S.labx = { ok: {}, miss: {} }; return S.labx; }
// a meaning question: one of the word's meanings, against meanings of other words from the same unit (same part of speech first)
function labxMeaningQ(w) {
  const k = w.senses.length > 1 ? (w.defNext = ((w.defNext ?? Math.floor(Math.random() * w.senses.length)) + 1) % w.senses.length) : 0;
  const sense = w.senses[k], own = new Set(w.senses.map(x => x.def));
  // same unit and same part of speech first, then the same part of speech from the nearest units, then anything from the unit
  const avoid = LABX_CLOSE[w.w] || [];
  const near = shuffle(LABX.filter(x => x !== w && x.unit !== w.unit && !avoid.includes(x.w) && !(LABX_CLOSE[x.w] || []).includes(w.w))).sort((a, b) => Math.abs(a.unit - w.unit) - Math.abs(b.unit - w.unit));
  const sameDef = x => (x.senses.find(y => y.pos === sense.pos) || {}).def;
  const mine = shuffle(labxUnit(w.unit).filter(x => x !== w));
  const pool = [...mine.map(sameDef), ...near.map(sameDef), ...mine.map(x => x.senses[0].def)];
  const pick = []; for (const d of pool) { if (pick.length >= 3) break; if (d && !own.has(d) && !pick.includes(d)) pick.push(d); }
  return { pos: sense.pos, ans: sense.def, opts: [sense.def, ...pick] };
}
function startLabX(u) {
  if (!S.pets.length) { maybeFirstPet(); return; }
  const ws = labxUnit(u); if (!ws.length) { toast('No words in this unit yet.'); return; }
  const L = labxState();
  const items = ws.map(w => ({ id: w.id, review: !!L.miss[w.id], practice: true }));
  ws.forEach(w => { const k = w.uses.length > 1 ? (w.useNext = ((w.useNext ?? Math.floor(Math.random() * w.uses.length)) + 1) % w.uses.length) : 0; w.s = w.uses[k].s; w.o = w.uses[k].o; w.mq = labxMeaningQ(w); });
  P = { mode: 'labx', unit: u, items, round: 1, idx: 0, order: { 1: items, 2: items }, res: Object.fromEntries(items.map(i => [i.id, [null, null]])), busy: false, typed: '' };
  route('play'); roundIntro();
}
function labxIntro(n, reviews) {
  $('#stage').innerHTML = `<div class="panel intro">
    <p class="eyebrow">Extra Challenge · Unit ${P.unit} · Round ${n} of 2</p>
    <h2 class="rt">${LABX_ROUND[n].name}</h2>
    <p>${n === 1 ? 'Read each word and pick what it means.' : 'Read each sentence and pick the word that fits.'}</p>
    ${n === 1 ? `<p class="muted">${P.items.length} words from Unit ${P.unit}, in the same order as your book. No spelling this time! A word earns a coin when you get both rounds right${reviews ? `, and the ${reviews} marked to fix are worth $2 each` : ''}.</p>` : ''}
    <button class="btn big go" id="goRound">Go!</button></div>`;
  $('#goRound').addEventListener('click', () => { P.idx = 0; showQuestion(); });
  $('#goRound').focus();
}
function qMeaning() {
  stopArena();
  const w = BY_ID[cur().id], q = w.mq, opts = shuffle(q.opts);
  $('#stage').innerHTML = `<div class="ask"><button class="btn speak" id="hear">${icon('speaker', 'spk')} Hear it</button></div>
   <div class="panel sentence mqword"><p class="eyebrow">What does this word mean?</p><p class="mqw">${esc(w.w)}</p><p class="muted small">${posTag(q.pos)} · from <b>${esc(w.head)}</b>${w.alt.length > 1 ? ` · also spelled ${esc(w.alt.slice(1).join(', '))}` : ''}</p></div>
   <div class="opts defs">${opts.map((o, i) => `<button class="btn opt" data-o="${esc(o)}"><b>${i + 1}</b><span>${esc(o)}</span></button>`).join('')}</div>
   ${confirmRow('Check')}
   <div class="fb" id="fb" aria-live="polite"><span class="muted">Pick the meaning that fits, then press Check.</span></div><div id="mqMore"></div>`;
  wireConfirm();
  $('#hear').addEventListener('click', () => say(w.w));
  document.querySelectorAll('.opt').forEach(btn => btn.addEventListener('click', () => setPick(btn, () => pickDef(btn))));
}
function pickDef(btn) {
  if (P.busy) return; P.busy = true;
  const w = BY_ID[cur().id], q = w.mq, choice = btn.dataset.o, ok = choice === q.ans;
  document.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.dataset.o === q.ans) x.classList.add('right'); else if (x === btn) x.classList.add('wrong'); });
  $('#mqMore').innerHTML = meaningCard(w);
  mark(ok);
  if (ok) { $('#fb').innerHTML = `<span class="good">${icon('check')} Yes! That's what <b>${esc(w.w)}</b> means.</span> <button class="btn go" id="nextBtn">Next</button>`; }
  else { $('#fb').innerHTML = `<span class="badtxt">${icon('cross')} Not quite. Here's what <b>${esc(w.w)}</b> means.</span> <button class="btn go" id="nextBtn">Next</button>`; }
  $('#nextBtn').addEventListener('click', next); $('#nextBtn').focus();
}
function labxHub() {
  const L = labxState(), all = LABX.length, done = LABX.filter(w => L.ok[w.id]).length;
  const nextUp = LABX_UNITS.find(u => labxUnit(u).some(w => !L.ok[w.id]));
  return `<div class="labpart labx"><h3>Extra Challenge <small>Word families</small></h3>
    <p class="small labsum">The words that grow out of each unit's words, like <b>insight</b> from insightful. No spelling: pick the meaning, then use it in a sentence. ${done} of ${all} words mastered.</p>
    <div class="labunits">${LABX_UNITS.map(u => {
      const uw = labxUnit(u), ud = uw.filter(w => L.ok[w.id]).length, um = uw.filter(w => L.miss[w.id]).length;
      return `<button class="labunit${u === nextUp ? ' nextup' : ''}${ud === uw.length ? ' alldone' : ''}" data-labx="${u}"><b>Unit ${u}</b><span>${ud} / ${uw.length}</span>${um ? `<em>${um} to fix</em>` : u === nextUp ? '<em class="nx">Next up</em>' : ''}</button>`;
    }).join('')}</div>
    <details class="labstudy"><summary>Study the word families</summary>${LABX_UNITS.map(u => `<h4>Unit ${u}</h4><ul>${labxUnit(u).map(w => `<li><button class="btn speak tiny" data-say="${esc(w.w)}" aria-label="Hear ${esc(w.w)}">${icon('speaker', 'spk')}</button><div><b>${esc(w.w)}</b><span class="muted small"> from ${esc(w.head)}${w.alt.length > 1 ? `, also ${esc(w.alt.slice(1).join(', '))}` : ''}</span>${L.ok[w.id] ? ` <span class="labok">${icon('check')}</span>` : ''}${w.senses.map(s => `<p class="labdef">${posTag(s.pos)} ${esc(s.def)}</p><p class="labex">${exHtml(s.ex, true)}</p>`).join('')}</div></li>`).join('')}</ul>`).join('')}</details>
  </div>`;
}
