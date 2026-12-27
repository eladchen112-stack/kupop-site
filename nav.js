// Top menu on narrow screens: opens and closes the panel. Loaded in <head> so the
// "js" class is set before the first paint and the header never jumps.
(function () {
  if (typeof module !== 'undefined' && module.exports) { module.exports = { taggedPlayLink: taggedPlayLink }; return; }

  document.documentElement.classList.add('js');

  function init() {
    var button = document.getElementById('nav-btn');
    var menu = document.getElementById('nav-menu');
    if (!button || !menu) return;

    function isOpen() { return button.getAttribute('aria-expanded') === 'true'; }
    function set(open) {
      button.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('open', open);
    }
    function closeIfOutside(event) {
      if (isOpen() && !button.contains(event.target) && !menu.contains(event.target)) set(false);
    }

    button.addEventListener('click', function () { set(!isOpen()); });
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) set(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !isOpen()) return;
      set(false);
      button.focus();
    });
    document.addEventListener('click', closeIfOutside);
    // Tabbing past the last link (or back past the button) closes the panel.
    document.addEventListener('focusin', closeIfOutside);
    var wide = matchMedia('(min-width:720px)');
    if (wide.addEventListener) wide.addEventListener('change', function () { set(false); });
    // Back to a page the browser kept in memory: start closed.
    addEventListener('pageshow', function () { set(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // A visit from a tagged link (utm_source, utm_campaign) keeps the tag on the way to Google Play, so Play Console
  // counts the install under its channel. The tag is read from the address of this page only: nothing is stored.
  function tagPlayLink(event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (link) link.setAttribute('href', taggedPlayLink(link.getAttribute('href'), location.search));
  }
  ['pointerdown', 'click', 'auxclick'].forEach(function (type) { document.addEventListener(type, tagPlayLink, true); });

  function taggedPlayLink(href, search) {
    if (href.indexOf('https://play.google.com/store/apps/details?id=il.kupop.app') !== 0) return href;
    var params = new URLSearchParams(search);
    var tags = ['utm_source', 'utm_campaign'].filter(function (name) { return /^[\w.-]{1,40}$/.test(params.get(name) || ''); });
    if (tags[0] !== 'utm_source') return href;
    var referrer = tags.map(function (name) { return name + '=' + params.get(name); }).join('&');
    return href.replace(/&referrer=[^&]*/, '') + '&referrer=' + encodeURIComponent(referrer);
  }
})();
