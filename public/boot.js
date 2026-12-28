// Runs before the first paint. Kept as a file, not inline, so the CSP can forbid inline scripts.
(function () {
  var root = document.documentElement;
  var stored = null;
  var lang = null;
  try {
    stored = localStorage.getItem('theme');
    lang = localStorage.getItem('lang');
  } catch (e) { /* storage can be blocked: the site then follows the system */ }

  var dark = matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    var choice = root.dataset.choice;
    root.dataset.theme = choice === 'light' || choice === 'dark' ? choice : dark.matches ? 'dark' : 'light';
  }
  root.dataset.choice = stored === 'light' || stored === 'dark' ? stored : 'system';
  root.dataset.js = '';
  apply();
  dark.addEventListener('change', apply);
  addEventListener('themechoice', apply);

  // A returning visitor who picked English lands on the English home page. Only on
  // the bare root address, so shared links always open in the language they name.
  if (lang === 'en' && location.pathname === '/' && !document.referrer.startsWith(location.origin)) {
    location.replace('/en/');
  }
})();
