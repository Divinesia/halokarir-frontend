(function () {
  'use strict';

  var theme = 'light';

  try {
    var raw = localStorage.getItem('lokerbumiayu-preferences');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.state && ['dark','light'].includes(parsed.state.theme)) {
        theme = parsed.state.theme;
      }
    }
  } catch (_) {
    // Theme initialization is best-effort only.
  }

  var dark = theme === 'dark';
  var root = document.documentElement;

  root.dataset.theme = theme;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = theme;
  root.style.backgroundColor = dark ? '#0b1024' : '#f5f7fb';

  var color = document.querySelector('meta[name="theme-color"]');
  if (color) {
    color.setAttribute('content', dark ? '#0b1024' : '#f5f7fb');
  }
})();
