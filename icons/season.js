// Match Pet Town's solar terms; Christmas icon runs December 20 through January 1.
(() => {
  function seasonForDate(date) {
    const y = date.getFullYear(), Y = y % 100;
    if ((date.getMonth() === 11 && date.getDate() >= 20) || (date.getMonth() === 0 && date.getDate() === 1)) return 'xmas';
    const d = c => Math.floor(Y * 0.2422 + c), L = Math.floor(Y / 4);
    const starts = [
      [new Date(y, 1, d(3.87) - Math.floor((Y - 1) / 4)), 'spring'],
      [new Date(y, 4, d(5.52) - L), 'summer'],
      [new Date(y, 7, d(7.5) - L), 'autumn'],
      [new Date(y, 10, d(7.438) - L), 'winter']
    ];
    let season = 'winter';
    for (const [start, name] of starts) if (date >= start) season = name;
    return season;
  }
  let timer;
  function update() {
    const now = new Date();
    const preview = new URLSearchParams(location.search).get('season');
    const season = ['spring', 'summer', 'autumn', 'winter', 'xmas'].includes(preview)
      ? preview : seasonForDate(now);
    const files = ['favicon.ico', 'favicon-32.png', 'apple-touch-icon.png'];
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(link => {
      const file = new URL(link.href).pathname.split('/').pop();
      if (files.includes(file)) link.href = new URL(`./icons/seasons/${season}/${file}`, document.baseURI).href;
    });
    clearTimeout(timer);
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(update, midnight - now + 1000);
  }
  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
})();
