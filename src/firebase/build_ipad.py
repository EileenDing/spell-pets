# The iPad version (Dec 21, 2026): the same game, lighter. index.html carries ~15 MB of pictures and fonts inside it
# (data: URIs), which iPad Safari keeps in memory all at once and can crash on. Here every one becomes its own small
# file in a/ (named by its content), loaded only when it is shown. Also: a real iPad viewport, no double-tap zoom,
# bigger keys on a touch screen. Same save, same family account as the main page (same site, so same storage).
#   python3 build_ipad.py <in.html> <out.html>   (assets go to a/ beside out.html)
import re, sys, os, hashlib, base64
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf8').read()
adir = os.path.join(os.path.dirname(os.path.abspath(dst)), 'a'); os.makedirs(adir, exist_ok=True)
EXT = {'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'font/woff2': 'woff2'}
n = [0, 0]
def put(m):
    mime, b64 = m.group(1), m.group(2)
    if mime not in EXT or len(b64) < 400: return m.group(0)          # tiny ones stay inline
    data = base64.b64decode(b64); name = hashlib.sha1(data).hexdigest()[:16] + '.' + EXT[mime]
    p = os.path.join(adir, name)
    if not os.path.exists(p): open(p, 'wb').write(data); n[1] += len(data)
    n[0] += 1; return 'a/' + name
s = re.sub(r'data:([a-z]+/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=]+)', put, s)
head = ('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<meta name="apple-mobile-web-app-title" content="Spell Pets">\n'
        '<style>html{-webkit-text-size-adjust:100%}button,.key,.btn,a,[role=button],canvas{touch-action:manipulation}'
        'body{-webkit-tap-highlight-color:transparent}'
        '@media (min-width:700px) and (pointer:coarse){.kb .key{min-width:62px;height:60px;font-size:24px}.kb .key.wide{min-width:96px}}'
        # the play screen on one page (Dec 21): tighter gaps; turned sideways, what the word means sits beside the game
        'body{box-sizing:border-box;margin:0}@media (min-width:700px){#stage{gap:10px}#stage .fb:empty{min-height:0}#scr-play{gap:10px}}'
        # turned sideways: the game on the left; listening, feedback and what it means (常用词组 in Chinese) on the right
        '@media (min-width:1000px) and (orientation:landscape){.wrap:has(>#scr-play:not([hidden])),#scr-play{max-width:1140px}'
        '#stage.split{grid-template-columns:minmax(0,1.75fr) minmax(300px,1fr);column-gap:20px;align-items:stretch}'
        '#stage.split>.pmain,#stage.split>.pside{display:flex;flex-direction:column;gap:12px;min-width:0}'
        '#stage.split>.pmain{justify-content:center}#stage.split>.pmain>*{margin-top:0;margin-bottom:0}'
        '#stage.split>.pside>.meaning,#stage.split>.pside>.zhans{flex:1;margin:0;align-content:start;justify-content:flex-start}'
        '#stage.split .kb .key{min-width:54px;height:56px;font-size:22px}#stage.split .kb .key.wide{min-width:84px}#stage.split .kb .kbrow{gap:6px}'
        '#stage.split .arena{height:clamp(280px,calc(100vh - 250px),460px)}'
        '#stage.split>.pside>.fb:empty{display:none}#stage.split>.pside>.fb{min-height:0}}'
        # the home screen on one page (Dec 22): the home picture, and the panels below it as small tiles; tap a tile to see it
        # all (the grown-ups' settings are a tile too)
        '@media (min-width:700px){'
        '.wrap:has(>#scr-home.tiled:not([hidden])),#scr-home.tiled{max-width:1180px}'
        '#scr-home.tiled{display:grid;gap:10px;align-content:start;width:100%;margin:0 auto}'
        '#scr-home.tiled>.grownups{background:var(--panel,#fff8e6);border:3px solid var(--ink,#2b2340)}'
        '#scr-home.tiled>.panel,#scr-home.tiled>.grownups{box-sizing:border-box;margin:0;padding:10px 12px;min-width:0;overflow:hidden;cursor:pointer;position:relative}'
        '#scr-home.tiled>.panel h2,#scr-home.tiled>.grownups summary{font-size:16px;margin:0 0 6px}'
        '#scr-home.tiled .clampable{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;margin:4px 0 0}'
        '#scr-home.tiled .weekrow{gap:2px}#scr-home.tiled .weekrow>*{padding:2px 0;font-size:11px}'
        '#scr-home.tiled .eggrow{gap:8px;margin:0}#scr-home.tiled .eggrow .egg{width:38px;height:auto}#scr-home.tiled .zhegg-row{margin-top:4px;padding-top:4px}'
        '#scr-home.tiled .bosspanel img{max-width:64px;height:auto}'
        '#scr-home.tiled #bossGo{font-size:16px;padding:6px 12px;min-height:0}#scr-home.tiled .bossmeter{margin-top:4px;font-size:12px}#scr-home.tiled .bossmeter i{display:none}'
        '#scr-home.tiled .chals{display:grid;grid-template-columns:1fr;gap:6px}#scr-home.tiled .chal{display:flex;align-items:center;gap:8px;padding:6px 8px;min-height:0}'
        '#scr-home.tiled .chal>div{flex:1;min-width:0}#scr-home.tiled .chal>div .small,#scr-home.tiled .chal>p{display:none}#scr-home.tiled .chal .btn{margin:0;width:auto}'
        '#scr-home.tiled .petstrip .petline{gap:6px;flex-wrap:wrap}#scr-home.tiled .petstrip .row{gap:6px;margin-top:6px}#scr-home.tiled .petstrip .btn{font-size:13px;padding:6px 8px}'
        '#scr-home.tiled .tilemore{position:absolute;right:8px;top:8px;font-size:12px;opacity:.55}'
        # a tile opened: the whole panel in front, everything else dimmed
        '#scr-home.tiled>.tileopen{height:auto!important;position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,92vw);max-height:86vh;overflow:auto;cursor:default;padding:16px}'
        '.tilebg{position:fixed;inset:0;z-index:59;background:rgba(20,20,40,.5)}'
        '#scr-home.tiled>.tileopen .clampable{display:block;font-size:15px}#scr-home.tiled>.tileopen .chal>div .small,#scr-home.tiled>.tileopen .chal>p{display:block}'
        '#scr-home.tiled>.tileopen .eggrow .egg{width:64px}#scr-home.tiled>.tileopen .tilemore{display:none}'
        '#scr-home.tiled>.grownups[open]>.panel{margin-top:8px}'
        '}'
        # upright: the home picture on top, the tiles below in three columns
        '@media (min-width:700px) and (orientation:portrait){#scr-home.tiled{grid-template-columns:repeat(3,minmax(0,1fr))}'
        '#scr-home.tiled>.homeframe{grid-column:1/-1;width:min(100%,calc((100vh - 700px) * 1.5 + 30px));justify-self:center;margin:0}'
        '#scr-home.tiled>.panel,#scr-home.tiled>.grownups{height:170px}}'
        # sideways: the home picture on the left, the tiles in two columns on the right
        '@media (min-width:1000px) and (orientation:landscape){#scr-home.tiled{grid-template-columns:minmax(0,1.3fr) repeat(2,minmax(0,.62fr));align-items:start}'
        '#scr-home.tiled>.homeframe{grid-column:1;grid-row:1/span 3;margin:0;width:min(100%,calc((100vh - 230px) * 1.5 + 40px));justify-self:center}'
        '#scr-home.tiled>.panel,#scr-home.tiled>.grownups{height:calc((100vh - 172px) / 3)}#scr-home.tiled .hf-nav span{font-size:12px}#scr-home.tiled .hf-nav img{width:26px;height:26px}}'
        '</style>\n')
HOME_JS = '''<script>
// iPad home on one page: the panels under the home picture become tiles; tap one to open it, tap outside to close
(function () {
  var home = document.getElementById('scr-home'); if (!home || !matchMedia('(min-width:700px)').matches) return;
  home.classList.add('tiled');
  ['playNote', 'streakNote', 'eggNote'].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.add('clampable'); });
  function mark() {
    [].forEach.call(home.querySelectorAll(':scope>.panel,:scope>.grownups'), function (p) {
      if (!p.querySelector(':scope>.tilemore')) { var m = document.createElement('span'); m.className = 'tilemore'; m.textContent = 'more \u203a'; p.appendChild(m); }
    });
    [].forEach.call(home.querySelectorAll('.bosspanel p, #zhEggNote'), function (e) { e.classList.add('clampable'); });
  }
  mark(); new MutationObserver(mark).observe(home, { childList: true, subtree: true });
  new MutationObserver(function () { if (home.hidden) { var o = home.querySelector(':scope>.tileopen'); if (o) { o.classList.remove('tileopen'); if (o.tagName === 'DETAILS') o.open = false; } var bg = document.querySelector('.tilebg'); if (bg) bg.remove(); } })
    .observe(home, { attributes: true, attributeFilter: ['hidden'] });   // leaving home: close the open tile
  document.addEventListener('click', function (e) {
    var open = home.querySelector(':scope>.tileopen'), tile = e.target.closest && e.target.closest('#scr-home.tiled>.panel,#scr-home.tiled>.grownups');
    if (open && tile !== open) { open.classList.remove('tileopen'); if (open.tagName === 'DETAILS') open.open = false; var bg = document.querySelector('.tilebg'); if (bg) bg.remove(); e.stopPropagation(); e.preventDefault(); return; }
    if (!tile || open) return;
    if (e.target.closest('button,a,select,input,label,.weekrow')) return;     // its buttons still work right in the tile
    tile.classList.add('tileopen'); if (tile.tagName === 'DETAILS') { tile.open = true; e.preventDefault(); }
    var d = document.createElement('div'); d.className = 'tilebg'; document.body.appendChild(d);
  }, true);
})();
</script>
'''
STAGE_JS = '''<script>
// iPad, turned sideways: each play screen is split into the game (left) and the side (right). The game's own code
// fills #stage as before; right after, its parts are moved into two columns (and back when the iPad is turned upright).
(function () {
  var st = document.getElementById('stage'); if (!st) return;
  var mq = matchMedia('(min-width:1000px) and (orientation:landscape)');
  var SIDE = '.ask,.cue,.zhhint,.fb,.meaning,.zhans', GAME = '.arena,.kb,.opts,.zhopts';
  var d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  function arrange() {
    if (st.firstElementChild && st.firstElementChild.classList.contains('pmain')) {
      var kids = [].slice.call(st.querySelectorAll(':scope>.pmain>*,:scope>.pside>*')).sort(function (a, b) { return a._o - b._o; });
      st.replaceChildren.apply(st, kids);
    }
    st.classList.remove('split');
    if (!mq.matches || !st.querySelector(GAME)) return;
    var main = document.createElement('div'), side = document.createElement('div'); main.className = 'pmain'; side.className = 'pside';
    [].slice.call(st.children).forEach(function (k, i) { k._o = i; (k.matches(SIDE) ? side : main).appendChild(k); });
    st.replaceChildren(main, side); st.classList.add('split');
  }
  Object.defineProperty(st, 'innerHTML', { get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, v); arrange(); } });
  (mq.addEventListener ? mq.addEventListener('change', arrange) : mq.addListener(arrange)); arrange();
})();
</script>
'''
i = s.index('<meta charset="utf-8">') + len('<meta charset="utf-8">')
s = s[:i] + '\n' + head + s[i:]
s = s + STAGE_JS + HOME_JS                                                      # at the very end: #stage exists by then
open(dst, 'w', encoding='utf8').write(s)
print('ipad page', len(s) // 1024, 'KB;', n[0], 'pictures and fonts moved out,', n[1] // 1024, 'KB of new files')
