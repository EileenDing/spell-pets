// ================= SPRITES from the asset sheet =================
// Pets, homes, food and clothes are bitmaps (SPR_SRC). Pets render into a fixed 200x240 canvas,
// standing on the bottom edge, so every view can scale them the same way.
const SPR = {};
let PET_CW = 200; const PET_CH = 240, PET_CW0 = 200;   // the dragon gets a wider picture (PET_WIDE) so its wings don't shrink its body
function loadSprites() {
  return Promise.all(Object.entries(SPR_SRC).map(([k, src]) => new Promise(res => {
    const im = new Image(); im.onload = () => { SPR[k] = im; res(); }; im.onerror = () => res(); im.src = src;
  })));
}
const hasImg = k => !!SPR[k];
const IMG_HOMES = { cottage: 'home-cabin', house: 'home-house', treehouse: 'home-treehouse', castle: 'home-castle' };
const homeImg = key => SPR[IMG_HOMES[key]] || null;

// ---- colour helpers ----
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHSL(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// Where the body colour is: not outline, not cream/white, not the pink cheeks.
let BODY_LMAX = 0;
function isBodyPx(r, g, b, kind) {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b; if (lum < 62) return false;
  const [h, s, l] = rgbHSL(r, g, b);
  const cream = kind === 'rabbit';                            // the rabbit's fur IS the cream colour
  if (!cream && s < 0.2 && l > 0.8) return false;             // cream belly, white highlights
  if (l > (cream ? 0.97 : BODY_LMAX || 0.86)) return false;   // (a few pale-furred pictures lift the line: FIT_META.lmax)
  if (kind !== 'pig' && s > 0.3 && l > (kind === 'parrot' ? 0.72 : 0.62) && (h > 325 || h < (kind === 'octopus' ? 0 : 12))) return false; // cheeks (the octopus itself is salmon pink, so only the rosier pinks are its cheeks)
  return true;
}
// Recolour the body with a 3-stop gradient (dark, base, light) chosen by the original brightness.
function recolor(ctx, w, h, kind, pal, pat) {
  const id = ctx.getImageData(0, 0, w, h), d = id.data, lums = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 120 && isBodyPx(d[i], d[i + 1], d[i + 2], kind)) lums.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
  if (!lums.length) return;
  lums.sort((a, b) => a - b);
  const lo = lums[Math.floor(lums.length * .04)], hi = lums[Math.floor(lums.length * .96)] + 1;
  const D = hexRGB(pal.d || pal.b), B = hexRGB(pal.b), L = hexRGB(pal.l || pal.b);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (d[i + 3] < 30 || !isBodyPx(d[i], d[i + 1], d[i + 2], kind)) continue;
    const t = Math.max(0, Math.min(1, ((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) - lo) / (hi - lo)));
    let c = t < .5 ? lerp3(D, B, t * 2) : lerp3(B, L, (t - .5) * 2);
    if (pat) { const x = p % w, y = (p / w) | 0, pc = pat((x / 6) | 0, (y / 6) | 0); if (pc) c = hexRGB(pc); }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  ctx.putImageData(id, 0, 0);
}

// ---- pet anchors in canvas coordinates ----
function petGeom(kind) {
  const im = SPR['pet-' + kind], A = PET_ANCHOR[kind] || {};
  const w = im ? im.width : 150, h = im ? im.height : 180;
  const ox = Math.round((PET_CW - w) / 2), oy = PET_CH - 2 - h;
  const es = A.es || 46, ex = ox + (A.ex != null ? A.ex : w / 2), ey = oy + (A.ey != null ? A.ey : h * .3);
  return { kind, ox, oy, w, h, ex, ey, es, er: A.er || 5, neckY: ey + es * 0.8 };
}
// widest run of pet pixels on one row, near the face centre
function rowSpan(ctx, y, cx) {
  const d = ctx.getImageData(0, Math.round(y), PET_CW, 1).data; let a = Math.round(cx), b = a;
  if (d[a * 4 + 3] < 100) return null;
  while (a > 0 && d[(a - 1) * 4 + 3] > 100) a--; while (b < PET_CW - 1 && d[(b + 1) * 4 + 3] > 100) b++;
  return [a, b];
}
// glasses with dark lenses for "Cool Shades"
let SHADES = null;
function shadesImg() {
  if (SHADES || !SPR['wear-glasses']) return SHADES;
  const g = SPR['wear-glasses'], c = document.createElement('canvas'); c.width = g.width; c.height = g.height;
  const x = c.getContext('2d'); x.drawImage(g, 0, 0); const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const [h, s, l] = rgbHSL(d[i], d[i + 1], d[i + 2]); if (d[i + 3] > 0 && l > .55 && h > 170 && h < 230) { d[i] = 34; d[i + 1] = 30; d[i + 2] = 48; } else if (d[i + 3] > 0 && l > .9) { d[i] = 60; d[i + 1] = 56; d[i + 2] = 80; } }
  x.putImageData(id, 0, 0); return SHADES = c;
}
// old pixel hats (party, crown, wizard) drawn big and crisp
function pixelHat(key) {
  const h = HATS[key]; if (!h) return null;
  const w = Math.max(...h.rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w; c.height = h.rows.length;
  drawSprite(c.getContext('2d'), h.rows, BASEPAL, 0, 0); return c;
}
function drawFit(ctx, img, cx, top, width, smooth = true) {
  const hgt = img.height * width / img.width; ctx.imageSmoothingEnabled = smooth; ctx.drawImage(img, Math.round(cx - width / 2), Math.round(top), Math.round(width), Math.round(hgt)); return hgt;
}
const WEAR = { strawhat: 'wear-strawhat', cap: 'wear-cap', round: 'wear-glasses', bowtie: 'wear-bow', scarf: 'wear-scarf', backpack: 'wear-backpack', overalls: 'wear-overalls', raincoat: 'wear-raincoat' };

// garments trimmed to their own pixels; the raincoat loses its empty hood so it reads as a coat on any pet
const GARM = {};
function garment(key) {
  if (GARM[key] !== undefined) return GARM[key];
  const im = SPR[WEAR[key]]; if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
  let top = 0;
  if (key === 'raincoat') {                                   // first row below the dark hood opening
    let last = 0;                                             // rows with a wide run of dark brown = the hood opening (buttons are small)
    for (let y = 0; y < H * 0.6; y++) { let n = 0; for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (d[k + 3] > 200) { const [h, s, l] = rgbHSL(d[k], d[k + 1], d[k + 2]); if (h > 15 && h < 45 && s > 0.3 && l < 0.42) n++; } } if (n >= W * 0.12) last = y; }
    top = last + 1;
  }
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = top; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 40) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 <= x0) return GARM[key] = null;
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return GARM[key] = o;
}
// per-pet nudges for body clothes: dx, dy (in eye-spacings), width factor
const BODY_FIT = { dinosaur: { raincoat: [0.35, 1.5, 0.95] }, parrot: { raincoat: [0, 0.4, 0.95] }, trex: { raincoat: [0.15, 0.35, 1] }, dog: { raincoat: [0, 0.15, 1] } };
function tailor(lx, img, G, key) {
  const feet = G.oy + G.h - 3, chest = G.neckY + G.es * 0.1;
  const by = Math.round(chest + (feet - chest) * 0.45), bs = rowSpan(lx, by, G.ex) || rowSpan(lx, by, G.ox + G.w / 2) || [G.ex - G.es, G.ex + G.es];
  const f = (BODY_FIT[G.kind] || {})[key] || [0, 0, 1];
  let w = (bs[1] - bs[0]) * (key === 'raincoat' ? 1.12 : 1.04) * f[2], h = img.height * w / img.width;
  if (key === 'overalls' && h > (feet - chest) * 1.05) { h = (feet - chest) * 1.05; w = img.width * h / img.height; }
  const cx = (bs[0] + bs[1]) / 2 + f[0] * G.es;
  const top = (key === 'raincoat' ? G.neckY + G.es * 0.02 : feet - h + 2) + f[1] * G.es;
  lx.save(); lx.globalCompositeOperation = 'source-atop'; lx.imageSmoothingEnabled = true;
  lx.drawImage(img, Math.round(cx - w / 2), Math.round(top), Math.round(w), Math.round(h)); lx.restore();
}

// ---- costume sets: every piece is placed on the pet's own head, face and body ----
const COS_HAT = {   // width in eye-spacings, where the brim sits (fraction of the picture's height), sideways nudge
  'cos-ming-0': [2.7, 0.86, 0], 'cos-wuxia-0': [2.6, 0.5, 0], 'cos-donut-2': [1.45, 0.92, 0], 'cos-hunter-1': [2.0, 0.8, -0.1], 'cos-army-0': [2.15, 0.7, 0],
  'cos-gentleman-0': [2.3, 0.82, 0.15], 'cos-lady-0': [1.7, 0.84, 0.1], 'cos-peterpan-0': [2.2, 0.82, 0.1] };
function costumeLayers(ctx, lx, G, c, when) {
  const feet = G.oy + G.h - 3, chest = G.neckY + G.es * 0.1, by = Math.round(chest + (feet - chest) * 0.45);
  let bs = rowSpan(lx, by, G.ex) || rowSpan(lx, by, G.ox + G.w / 2) || [G.ex - G.es, G.ex + G.es];
  const cap = Math.min(G.es, 56) * 2.5; if (bs[1] - bs[0] > cap) { const m = Math.max(bs[0] + cap / 2, Math.min(bs[1] - cap / 2, G.ex)); bs = [m - cap / 2, m + cap / 2]; }   // tails and fins are not belly
  const bw = bs[1] - bs[0], bc = (bs[0] + bs[1]) / 2, hes = Math.min(G.es, 56);   // hats follow the head, not a frog's wide-set eyes
  const CW = { 'cos-gentleman-2': 0.68, 'cos-pharaoh-1': 0.8 };
  const fitBox = (img, w, top, maxH) => { let h = img.height * w / img.width; if (maxH && h > maxH) { h = maxH; w = img.width * h / img.height; } return [w, h]; };
  const put = (img, cx, top, w, h) => { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, Math.round(cx - w / 2), Math.round(top), Math.round(w), Math.round(h)); };
  for (const p of c.parts) {
    const img = SPR[p.k]; if (!img) continue; const L = p.layer;
    if (when === 'behind') {
      if (L === 'back') { const sp = rowSpan(lx, G.neckY + G.es * 0.5, G.ex) || bs, w = G.es * 1.45; drawFit(ctx, img, sp[1] - w * 0.12, G.neckY - G.es * 0.15, w); }
      if (L === 'backcape') { const [w, h] = fitBox(img, bw * 1.55, 0, (feet - G.neckY) * 1.0); put(img, bc, G.neckY - G.es * 0.15, w, h); }
      continue;
    }
    if (when === 'clip') {                                  // garments that follow the body's outline
      if (L === 'robe') { const w = bw * 1.18, h = img.height * w / img.width; lx.save(); lx.globalCompositeOperation = 'source-atop'; lx.imageSmoothingEnabled = true; lx.drawImage(img, Math.round(bc - w / 2), Math.round(G.neckY - G.es * 0.08), Math.round(w), Math.round(h)); lx.restore(); }
      continue;
    }
    if (L === 'dress') { let [w, h] = fitBox(img, bw * 1.4, 0, feet + 2 - (G.neckY - G.es * 0.1)); put(img, bc, feet + 2 - h, w, h); }
    else if (L === 'skirt') { const [w, h] = fitBox(img, bw * 1.5, 0, (feet - by) * 1.6); put(img, bc, feet + 3 - h, w, h); }
    else if (L === 'tail') { const [w, h] = fitBox(img, bw * 1.05, 0, (feet - by) * 1.75); put(img, bc + bw * 0.06, feet + 4 - h, w, h); }
    else if (L === 'ring') { const [w, h] = fitBox(img, bw * 1.2); put(img, bc, feet - h * 0.62, w, h); }
    else if (L === 'chest') { const [w, h] = fitBox(img, bw * 0.62); put(img, bc, G.neckY + G.es * 0.02, w, h); }
    else if (L === 'collar') { const [w, h] = fitBox(img, bw * (CW[p.k] || 0.9)); put(img, bc, G.neckY - G.es * 0.2, w, h); }
    else if (L === 'capefront') { const [w, h] = fitBox(img, bw * 1.35, 0, (feet - G.neckY) * 0.95); put(img, bc, G.neckY - G.es * 0.28, w, h); }
    else if (L === 'held') { const h = hes * 2.0, w = img.width * h / img.height; put(img, Math.min(PET_CW - w / 2 - 1, bs[1]), by - h * 0.55, w, h); }
  }
  if (when !== 'top') return;
  for (const p of c.parts) {                                // head things last
    const img = SPR[p.k]; if (!img) continue; const L = p.layer;
    if (L === 'hood') {                                      // the face shows through the hood's opening
      const hs = rowSpan(lx, G.ey, G.ex) || [G.ex - G.es, G.ex + G.es], fw = Math.min(hs[1] - hs[0], hes * 2.6) * 0.86, o = p.open;
      const w = fw / (o[2] - o[0]), h = img.height * w / img.width, ox = (o[0] + o[2]) / 2, oy = (o[1] + o[3]) / 2;
      put(img, G.ex - (ox - 0.5) * w, G.ey + G.es * 0.22 - oy * h, w, h);
    } else if (L === 'hat') {
      const f = COS_HAT[p.k] || [2, 0.85, 0], w = hes * f[0], h = img.height * w / img.width;
      put(img, G.ex + f[2] * hes, G.ey - hes * 0.42 - f[1] * h, w, h);
    } else if (L === 'tiara') { const w = hes * 1.75, h = img.height * w / img.width; put(img, G.ex, G.ey - hes * 0.55 - h * 0.8, w, h); }
    else if (L === 'clip') { const w = hes * 0.9, h = img.height * w / img.width; put(img, G.ex + hes * 0.78, G.ey - hes * 0.95, w, h); }
  }
}

// ---- fitted pictures: the artist drew every pet in every outfit; used when a pet wears one thing ----
const FIT_KEY = { crown: 'crown', shades: 'sunglasses', wizard: 'wizard', party: 'party', strawhat: 'strawhat', cap: 'bluecap', round: 'roundglasses', bowtie: 'bowtie', scarf: 'redscarf', backpack: 'backpack', overalls: 'overalls', raincoat: 'raincoat' };
const FITIMG = {}; let fitTimer = 0;
function fitImg(kind, key) {
  if (typeof FIT_META === 'undefined' || !FIT_META.img[kind + '-' + key]) return null;
  let f = FITIMG[kind];                                       // one picture per pet holds all its outfits
  if (!f) {
    const im = new Image(); f = FITIMG[kind] = { im, ok: false };
    im.onload = () => { f.ok = true; clearTimeout(fitTimer); fitTimer = setTimeout(() => window.onFitLoaded && window.onFitLoaded(), 120); };
    im.src = 'fit/' + kind + '.webp';
  }
  return f;
}
const preloadFits = (kind, keys) => keys.forEach(k => fitImg(kind, FIT_KEY[k] || k));
function bodyHue(kind, key) {                                // the pet's own fur colour, so a skin only recolours the pet and not its clothes
  const own = key && typeof FIT_META !== 'undefined' && FIT_META.hue && FIT_META.hue[kind + '-' + key]; if (own != null) return own;   // a picture drawn in its own shade (the new mermaid set)
  if (bodyHue[kind] != null) return bodyHue[kind];
  const f = FITIMG[kind], m = typeof FIT_META !== 'undefined' && FIT_META.img[kind + '-bowtie'];   // the drawn pictures' own fur colour
  let im = SPR['pet-' + kind], sx = 0, sy = 0, w = im && im.width, h = im && im.height;
  if (f && f.ok && m) { im = f.im; [w, h, , sx, sy] = m; }
  if (!im) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, sx, sy, w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, c.width, c.height).data, hs = [];
  for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200 && isBodyPx(d[i], d[i + 1], d[i + 2], kind)) { const [h, s] = rgbHSL(d[i], d[i + 1], d[i + 2]); if (s > 0.15) hs.push(h); }
  if (!hs.length) return null;                                // most common hue (10-degree bins), not the median: bellies and clothes pull a median
  const bins = new Array(36).fill(0); hs.forEach(v => bins[Math.floor(v / 10) % 36]++); const top = bins.indexOf(Math.max(...bins));
  const near = hs.filter(v => Math.abs(v - (top * 10 + 5)) <= 15); return bodyHue[kind] = near.reduce((a, b) => a + b, 0) / near.length;
}
function recolorFur(ctx, kind, pal, pat, fitKey) {
  let hue = bodyHue(kind, fitKey), tol = 22; if (hue == null) return; if (Array.isArray(hue)) [hue, tol] = hue;
  const id = ctx.getImageData(0, 0, PET_CW, PET_CH), d = id.data, keep = new Uint8Array(d.length / 4);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) { if (d[i + 3] < 30) continue; const [h, s] = rgbHSL(d[i], d[i + 1], d[i + 2]); const dh = Math.min(Math.abs(h - hue), 360 - Math.abs(h - hue)); if (dh > tol || s < 0.12) keep[p] = 1; }
  const hold = fitKey && fitKeep(kind, fitKey); if (hold) for (let p = 0; p < keep.length; p++) if (hold[p * 4 + 3] > 127) keep[p] = 1;   // marked clothes (the straw hat) never change colour
  BODY_LMAX = (fitKey && FIT_META.lmax && FIT_META.lmax[kind + '-' + fitKey]) || 0;
  const save = new Uint8ClampedArray(d); recolor(ctx, PET_CW, PET_CH, kind, pal, pat); BODY_LMAX = 0;
  const n = ctx.getImageData(0, 0, PET_CW, PET_CH); for (let p = 0; p < keep.length; p++) if (keep[p]) { const i = p * 4; n.data[i] = save[i]; n.data[i + 1] = save[i + 1]; n.data[i + 2] = save[i + 2]; }
  ctx.putImageData(n, 0, 0);
}
function fitRect(kind, key) {                               // where a drawn picture goes on the pet's canvas
  const [w, h, cx] = FIT_META.img[kind + '-' + key], bw = (SPR['pet-' + kind] || {}).width || w, bcx = FIT_META.base[kind] != null ? FIT_META.base[kind] : bw / 2;
  const k = Math.min(1, (PET_CH - 2) / h), dw = w * k, dh = h * k;
  let left = PET_CW / 2 + (bcx - bw / 2) - cx * k; left = Math.max(0, Math.min(PET_CW - dw, left));
  return [Math.round(left), Math.round(PET_CH - 2 - dh), Math.round(dw), Math.round(dh)];
}
// the plain pet as drawn in the wardrobe set (fit '<kind>-bare'): where it sits on the canvas and where its eyes are
const hasBare = kind => typeof FIT_META !== 'undefined' && !!FIT_META.img[kind + '-bare'] && !!(FIT_META.eyes || {})[kind];
function bareGeom(kind) {
  const [left, top, dw, dh] = fitRect(kind, 'bare'), k = dw / FIT_META.img[kind + '-bare'][0], [ex, ey, es, er, pts] = FIT_META.eyes[kind];
  const G = { kind, ox: left, oy: top, w: dw, h: dh, ex: left + ex * k, ey: top + ey * k, es: es * k, er: er * k, pts: pts.map(([x, y]) => [left + x * k, top + y * k]) };
  G.neckY = G.ey + G.es * 0.8; return G;
}
function blinkAt(lx, G) {                                   // eyes closed for a moment: cover each eye with the fur below it, then a little smile line
  G.pts.forEach(([x, y]) => {
    const r = G.er + 1.5, smp = lx.getImageData(Math.round(x), Math.round(y + r + 3), 1, 1).data;
    lx.fillStyle = `rgb(${smp[0]},${smp[1]},${smp[2]})`; lx.beginPath(); lx.ellipse(x, y, r + 1, r + 1.5, 0, 0, Math.PI * 2); lx.fill();
    lx.strokeStyle = '#1d1426'; lx.lineWidth = 3; lx.lineCap = 'round'; lx.beginPath(); lx.moveTo(x - r, y); lx.quadraticCurveTo(x, y + r * .9, x + r, y); lx.stroke();
  });
}
function fitWidth(kind, key) {                             // canvas width a drawn picture needs so nothing at its sides is cut off
  const [w, h, cx] = FIT_META.img[kind + '-' + key], bw = (SPR['pet-' + kind] || {}).width || w, bcx = FIT_META.base[kind] != null ? FIT_META.base[kind] : bw / 2;
  const k = Math.min(1, (PET_CH - 2) / h), L = (bcx - bw / 2) - cx * k, R = L + w * k;
  return Math.ceil(2 * Math.max(-L, R)) + 4;
}
function drawFitted(lx, f, kind, key) {
  const [w, h, , sx, sy] = FIT_META.img[kind + '-' + key];
  lx.imageSmoothingEnabled = true; lx.drawImage(f.im, sx, sy, w, h, ...fitRect(kind, key));
}
// pixels of a drawn picture that are clothes in a fur-like colour (FIT_META.keep, made by assets/v20/hatmask.py), placed like the picture
function fitKeep(kind, key) {
  const rows = FIT_META.keep && FIT_META.keep[kind + '-' + key]; if (!rows) return null;
  const ck = kind + '-' + key + '@' + PET_CW; if (fitKeep[ck]) return fitKeep[ck];
  const [w, h] = FIT_META.img[kind + '-' + key], m = document.createElement('canvas'); m.width = w; m.height = h; const mx = m.getContext('2d');
  mx.fillStyle = '#000'; rows.split(';').forEach(r => { const [y, runs] = r.split(':'); runs.split(',').forEach(u => { const [x0, n] = u.split('+'); mx.fillRect(+x0, +y, +n, 1); }); });
  const c = document.createElement('canvas'); c.width = PET_CW; c.height = PET_CH; const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = true; x.drawImage(m, 0, 0, w, h, ...fitRect(kind, key));
  return (fitKeep[ck] = x.getImageData(0, 0, PET_CW, PET_CH).data);
}

function petImage(kind, skin) {                             // colour skins drawn for this kind of pet
  const a = skin && skin.startsWith('a-') && SPR['pet-' + kind + '-' + skin.slice(2)];
  return a || SPR['pet-' + kind];
}
// every pet is drawn near the hamster's size (snake and long-neck dinosaur keep theirs); feet stay on the same line.
// The dragon's wings are extra: its picture is wider, so its body is as big as the others'.
const PET_SCALE = { dragon: 1.04, dog: 0.95, cat: 0.94, turtle: 1.04, rabbit: 0.95, pig: 1.01, monkey: 0.93, trex: 0.94, parrot: 0.99, owl: 0.97, frog: 0.9, octopus: 0.93, capybara: 0.91 };
const PET_WIDE = { dragon: 264 };
function renderPet(pet, o = {}) {
  const W = PET_WIDE[pet.kind] || PET_CW0;
  PET_CW = W; let raw; try { raw = renderPetRaw(pet, o); } finally { PET_CW = PET_CW0; }
  let k = PET_SCALE[pet.kind] || 1; const RW = raw.width;
  if (k === 1) return raw;
  if (k > 1) {                                                // a tall outfit (wizard hat, crown) would be cut at the top: grow it only as far as there is room
    const d = raw.getContext('2d').getImageData(0, 0, RW, PET_CH).data; let top = 0;
    find: for (; top < PET_CH; top++) for (let i = 0; i < RW; i++) if (d[(top * RW + i) * 4 + 3] > 30) break find;
    const by0 = PET_CH - 2; k = Math.min(k, by0 / Math.max(1, by0 - top));
  }
  const CW = Math.ceil(RW * Math.max(1, k)), c = document.createElement('canvas'); c.width = CW; c.height = PET_CH;   // grown pets get a wider canvas, so their sides aren't cut off
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  const w = RW * k, h = PET_CH * k, by = PET_CH - 2;
  x.drawImage(raw, (CW - w) / 2, by - (by * k), w, h);
  return c;
}
// A legendary dragon or dog wearing an outfit: its own drawn picture (LG_FIT, fit/lg-<kind>-<n>.webp, assets/v31), if
// that skin has one. The outfit is the costume, the look, or the one wardrobe item worn (with several, the hat's).
function legendWorn(kind, skin, get, cos) {
  if (typeof LG_FIT === 'undefined' || !skin || !skin.startsWith('lg:')) return null;
  const id = skin.slice(3), L = LG_FIT[id]; if (!L) return null;
  let key = cos ? get('costume') : get('look');
  if (!key) { const one = ['hat', 'eyes', 'neck', 'back', 'body'].map(get).filter(Boolean); key = one.length === 1 ? FIT_KEY[one[0]] : one.length ? FIT_KEY[get('hat')] || FIT_KEY[one[0]] : null; }
  const m = key && L.img[key]; if (!m) return null;
  let f = FITIMG['lg-' + id];
  if (!f) {
    const im = new Image(); f = FITIMG['lg-' + id] = { im, ok: false };
    im.onload = () => { f.ok = true; clearTimeout(fitTimer); fitTimer = setTimeout(() => window.onFitLoaded && window.onFitLoaded(), 120); };
    im.src = 'fit/lg-' + id + '.webp';
  }
  return f.ok ? { f, m, base: L.base } : null;               // still loading: the plain legendary picture for a moment
}
function legendSparkle(ctx, kind, x, y, w, h) {
  ctx.fillStyle = '#fff6b0';
  for (let k = 0; k < 6; k++) {
    const sx = x + 12 + hash(k * 31 + kind.length) * (w - 24), sy = y + 12 + hash(k * 17 + 3) * (h - 36);
    if (ctx.getImageData(Math.round(sx), Math.round(sy), 1, 1).data[3] < 100) continue;
    ctx.fillRect(sx - 1, sy - 5, 3, 11); ctx.fillRect(sx - 5, sy - 1, 11, 3);
  }
}
function renderPetRaw(pet, o = {}) {
  const kind = pet.kind, im0 = SPR['pet-' + kind];
  const c = document.createElement('canvas'); c.width = PET_CW; c.height = PET_CH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!im0) return c;
  let G = petGeom(kind);
  const get = k => (o[k] !== undefined ? o[k] : pet[k]);
  const skin = get('skin'), look = get('look'), cos = get('costume') && typeof COSTUMES !== 'undefined' && COSTUMES[get('costume')];
  const legend = legendSprite(kind, skin);
  if (legend) {                                              // a legendary skin is a whole finished look; the legendary dragons and dogs also have every outfit drawn on them
    let x = Math.max(0, Math.min(PET_CW - legend.width, G.ox + Math.round((im0.width - legend.width) / 2))), y = Math.max(0, G.oy + im0.height - legend.height);
    const lw = legendWorn(kind, skin, get, cos);
    if (lw) {
      const [w, h, cx, sx, sy] = lw.m, by = y + legend.height, k = Math.min(1, (by - 1) / h), dw = w * k, dh = h * k;
      let xc = x + lw.base; const over = Math.max(cx * k - xc, xc - cx * k + dw - PET_CW, 0);   // a wide cape: grow the canvas evenly
      if (over > 0) { const grow = Math.ceil(over * 2) + 4; PET_CW += grow; c.width = PET_CW; xc += grow / 2; }
      ctx.imageSmoothingEnabled = true; ctx.drawImage(lw.f.im, sx, sy, w, h, xc - cx * k, by - dh, dw, dh);
      legendSparkle(ctx, kind, xc - cx * k, by - dh, dw, dh);
      return c;
    }
    ctx.drawImage(legend, x, y);
    ctx.fillStyle = '#fff6b0';
    for (let k = 0; k < 6; k++) {
      const sx = x + 12 + hash(k * 31 + kind.length) * (legend.width - 24), sy = y + 12 + hash(k * 17 + 3) * (legend.height - 36);
      if (ctx.getImageData(Math.round(sx), Math.round(sy), 1, 1).data[3] < 100) continue;
      ctx.fillRect(sx - 1, sy - 5, 3, 11); ctx.fillRect(sx - 5, sy - 1, 11, 3);
    }
    return c;
  }
  // one thing worn and a drawn picture of it -> use the picture (for a legendary skin: legendWorn)
  const singles = ['hat', 'eyes', 'neck', 'back', 'body'].map(get).filter(Boolean);
  // a hat with its own drawn outfit (wizard robe, crown cape, party outfit) is worn as that whole picture, even with other things on
  const hatFit = ['wizard', 'crown', 'party'].includes(get('hat')) && singles.length > 1 ? FIT_KEY[get('hat')] : null;
  const artSkin = skin && skin.startsWith('a-'), procedural = !!cos || (!look && singles.length > 0);
  const fitKey = get('costume') && cos ? get('costume') : look ? look : singles.length === 1 ? FIT_KEY[singles[0]] : hatFit || (!cos && !singles.length && !artSkin && hasBare(kind) ? 'bare' : null);
  const bigHat = ['wizard', 'crown', 'party'].includes(get('hat')) && !cos && !look && fitKey === FIT_KEY[get('hat')];   // never the old pixel wizard/crown/party hat
  if (fitKey && (look || !artSkin || !procedural || bigHat)) {           // drawn pictures for everything; colour skins recolour only the fur
    const f = fitImg(kind, fitKey);
    if (f && f.ok) {
      const need = fitWidth(kind, fitKey); if (need > PET_CW) { PET_CW = need; c.width = need; }
      const L = document.createElement('canvas'); L.width = PET_CW; L.height = PET_CH; const lx = L.getContext('2d', { willReadFrequently: true });
      drawFitted(lx, f, kind, fitKey);
      const prizeLook = look && fitKey === look && typeof SHOP !== 'undefined' && SHOP.some(i => i.slot === 'look' && i.key === look && i.drop);   // boss-prize outfits (Christmas, New Year) keep their own colours
      if (prizeLook) {} else if (skin === 'ltd' && LTD[kind]) recolorFur(lx, kind, LTD[kind].pal, LTD[kind].pat, fitKey); else if (skin && SKINS[skin]) recolorFur(lx, kind, SKINS[skin].pal, undefined, fitKey);
      if (fitKey === 'bare' && o.blink) blinkAt(lx, bareGeom(kind));
      ctx.drawImage(L, 0, 0); return c;
    }
    if (look) o = { ...o, look: null };                       // still loading: the plain pet for a moment
  }
  const hat = cos ? null : get('hat'), eyes = cos ? null : get('eyes'), neck = cos ? null : get('neck'), back = cos ? null : get('back'), body = cos ? null : get('body');
  const im = petImage(kind, skin);
  // the pet itself (own layer so skins only touch the pet): the wardrobe set's plain picture when it's ready, so several clothes together match the drawn outfits
  const L = document.createElement('canvas'); L.width = PET_CW; L.height = PET_CH;
  const lx = L.getContext('2d', { willReadFrequently: true });
  // with glasses on, start from the drawn picture of this pet wearing them, so the glasses are the wardrobe's own, then add the rest on top
  const gk = eyes === 'shades' ? 'sunglasses' : eyes === 'round' ? 'roundglasses' : null, gf = gk && !artSkin && hasBare(kind) && FIT_META.img[kind + '-' + gk] && fitImg(kind, gk);
  const baseKey = gf && gf.ok ? gk : 'bare';
  const fb = !artSkin && hasBare(kind) && fitImg(kind, baseKey), onBare = !!(fb && fb.ok);
  if (onBare) { const need = fitWidth(kind, baseKey); if (need > PET_CW) { PET_CW = need; c.width = need; L.width = need; } G = bareGeom(kind); drawFitted(lx, fb, kind, baseKey); }
  else lx.drawImage(im, G.ox + Math.round((im0.width - im.width) / 2), G.oy + im0.height - im.height);
  const glassesDrawn = onBare && baseKey !== 'bare';
  if (cos) costumeLayers(ctx, lx, G, cos, 'behind');
  // backpack sits behind the pet, peeking out beside its back
  if (back && SPR[WEAR[back]]) {
    const sp = rowSpan(lx, G.neckY + G.es * 0.5, G.ex) || [G.ex - G.es, G.ex + G.es], bw = G.es * 1.45;
    drawFit(ctx, SPR[WEAR[back]], sp[1] - bw * 0.12, G.neckY - G.es * 0.15, bw);
  }
  const ltd = skin === 'ltd' ? LTD[kind] : null;
  if (onBare) { if (ltd) recolorFur(lx, kind, ltd.pal, ltd.pat, baseKey); else if (skin && SKINS[skin]) recolorFur(lx, kind, SKINS[skin].pal, undefined, baseKey); if (o.blink && !glassesDrawn && !(cos && cos.parts.some(p => p.layer === 'hood'))) blinkAt(lx, G); }
  else if (ltd) recolor(lx, PET_CW, PET_CH, kind, ltd.pal, ltd.pat);
  else if (skin && SKINS[skin]) recolor(lx, PET_CW, PET_CH, kind, SKINS[skin].pal);
  if (!onBare && o.blink && PET_ANCHOR[kind] && PET_ANCHOR[kind].ex != null && !PET_ANCHOR[kind].noblink && !(cos && cos.parts.some(p => p.layer === 'hood'))) {
    const half = kind === 'parrot' ? [0] : [-G.es / 2, G.es / 2];
    half.forEach(dx => {
      const x = G.ex + dx, r = G.er + 1.5, smp = lx.getImageData(Math.round(x), Math.round(G.ey + r + 3), 1, 1).data;
      lx.fillStyle = `rgb(${smp[0]},${smp[1]},${smp[2]})`; lx.beginPath(); lx.ellipse(x, G.ey, r + 1, r + 1.5, 0, 0, Math.PI * 2); lx.fill();
      lx.strokeStyle = '#1d1426'; lx.lineWidth = 3; lx.lineCap = 'round'; lx.beginPath(); lx.moveTo(x - r, G.ey); lx.quadraticCurveTo(x, G.ey + r * .9, x + r, G.ey); lx.stroke();
    });
  }
  // body clothes are tailored: each row is stretched to the pet's own width there, then clipped to its outline
  if (body && garment(body)) tailor(lx, garment(body), G, body);
  if (cos) costumeLayers(ctx, lx, G, cos, 'clip');
  ctx.drawImage(L, 0, 0);
  if (cos) costumeLayers(ctx, lx, G, cos, 'top');
  // neck, glasses, hat on top
  if (neck === 'scarf' && SPR['wear-scarf']) drawFit(ctx, SPR['wear-scarf'], G.ex + G.es * 0.08, G.neckY - G.es * 0.42, G.es * 1.75);
  if (neck === 'bowtie' && SPR['wear-bow']) drawFit(ctx, SPR['wear-bow'], G.ex, G.neckY - G.es * 0.3, G.es * 0.95);
  if (eyes === 'round' && !glassesDrawn && SPR['wear-glasses']) { const gw = G.es * 1.8; drawFit(ctx, SPR['wear-glasses'], G.ex, G.ey - gw * 56 / 139 / 2, gw); }
  if (eyes === 'shades' && !glassesDrawn && shadesImg()) { const gw = G.es * 1.8; drawFit(ctx, shadesImg(), G.ex, G.ey - gw * 56 / 139 / 2, gw); }
  if (hat) {                                                  // sized by the head (wide-set eyes like a frog's would make it huge) and never above the picture
    const hes = Math.min(G.es, 56), bottom = G.ey - hes * 0.42, room = Math.max(24, bottom - 3);
    if (WEAR[hat] && SPR[WEAR[hat]]) { const img = SPR[WEAR[hat]]; let wd = hes * (hat === 'strawhat' ? 2.35 : 1.95); if (img.height * wd / img.width > room) wd = room * img.width / img.height; drawFit(ctx, img, G.ex + (hat === 'cap' ? -hes * .12 : 0), Math.max(3, bottom - img.height * wd / img.width), wd); }
    else { const ph = pixelHat(hat); if (ph) { let wd = hes * 1.7; if (ph.height * wd / ph.width - hes * .12 > room) wd = (room + hes * .12) * ph.width / ph.height; drawFit(ctx, ph, G.ex, Math.max(3, bottom - ph.height * wd / ph.width + hes * .12), wd, false); } }
  }
  // limited editions sparkle
  if (ltd) {
    ctx.fillStyle = '#fff6b0';
    for (let k = 0; k < 6; k++) {
      const x = G.ox + 10 + hash(k * 31 + kind.length) * (G.w - 20), y = G.oy + 10 + hash(k * 17 + 3) * (G.h - 30);
      if (lx.getImageData(Math.round(x), Math.round(y), 1, 1).data[3] < 100) continue;
      ctx.fillRect(x - 1, y - 5, 3, 11); ctx.fillRect(x - 5, y - 1, 11, 3);
    }
  }
  return c;
}

// ---- food & homes as images ----
function foodImgURL(k) {
  const im = SPR['food-' + k]; if (!im) return null;
  return im.src;
}
