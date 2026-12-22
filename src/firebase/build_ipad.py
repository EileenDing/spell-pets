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
        '</style>\n')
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
s = s + STAGE_JS                                                      # at the very end: #stage exists by then
open(dst, 'w', encoding='utf8').write(s)
print('ipad page', len(s) // 1024, 'KB;', n[0], 'pictures and fonts moved out,', n[1] // 1024, 'KB of new files')
