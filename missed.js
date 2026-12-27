// Logic of the "what did I miss" calculator (missed.html): which published benefits a store has,
// split by whether the visitor could use them at checkout with what they hold.
// Pure functions, no DOM: the page and node (site/missed.test.js) both load this file.
(function (root) {
  'use strict';

  // Benefit types that work at the moment of paying on the store's own site.
  var AT_CHECKOUT = { coupon_code: true, cobrand_card: true, loaded_card: true };

  function isMine(b, owned) {
    var memberOk = !b.requires || b.requires.length === 0 || b.requires.some(function (id) { return owned[id]; });
    var networkOk = !b.requiresCardNetwork || !!owned[b.requiresCardNetwork];
    return memberOk && networkOk;
  }

  // A value the source writes as "עד X%" (discount.upTo, portal cashback) is a ceiling, not a promise: it sorts as zero.
  function value(b) {
    if (!b.discount || b.discount.upTo || typeof b.discount.value !== 'number') return 0;
    return b.discount.value;
  }

  function byConfidenceThenValue(a, b) {
    if (a.unsureOnline !== b.unsureOnline) return a.unsureOnline ? 1 : -1;
    return value(b) - value(a);
  }

  /**
   * @param o.storeId  store id from catalog.json
   * @param o.owned    membership ids the visitor picked (clubs, cards, card networks)
   * @param o.today    'YYYY-MM-DD' (Israel date); benefits whose validTo is earlier are dropped
   * @param o.benefits the `benefits` array of benefits.json
   * @returns {{yours: [], ifYouHad: [], before: []}} copies of the benefits, each with `unsureOnline`
   */
  function missedFor(o) {
    var owned = {};
    (o.owned || []).forEach(function (id) { owned[id] = true; });
    var out = { yours: [], ifYouHad: [], before: [] };
    (o.benefits || []).forEach(function (b) {
      if (b.storeId !== o.storeId) return;
      if (b.validOnline === 'no') return;
      if (b.validTo && o.today && b.validTo < o.today) return;
      var c = Object.assign({}, b, { unsureOnline: b.validOnline !== 'yes' });
      if (!AT_CHECKOUT[b.type]) out.before.push(c);
      else if (isMine(b, owned)) out.yours.push(c);
      else out.ifYouHad.push(c);
    });
    out.yours.sort(byConfidenceThenValue);
    out.ifYouHad.sort(byConfidenceThenValue);
    out.before.sort(byConfidenceThenValue);
    return out;
  }

  function norm(s) { return String(s || '').toLowerCase().replace(/[\s\-_.'"״׳]/g, ''); }

  /** Stores whose name or a domain contains the query; names that start with it come first. */
  function searchStores(query, stores) {
    var q = norm(query);
    if (!q) return [];
    var hits = [];
    (stores || []).forEach(function (s) {
      var name = norm(s.name);
      var rank = name.indexOf(q) === 0 ? 0 : name.indexOf(q) > 0 ? 1 : -1;
      if (rank < 0 && (s.domains || []).some(function (d) { return norm(d).indexOf(q) >= 0; })) rank = 2;
      if (rank >= 0) hits.push({ s: s, rank: rank });
    });
    hits.sort(function (a, b) { return a.rank - b.rank || String(a.s.name).localeCompare(String(b.s.name), 'he'); });
    return hits.map(function (h) { return h.s; });
  }

  /** A short value tag. Product deals carry their value in the title, so they get no tag. */
  function valueLabel(d) {
    if (!d || typeof d.value !== 'number') return '';
    if (d.upTo) return 'עד ' + d.value + '% קאשבק';
    if (d.kind === 'percent') return d.value + '% הנחה';
    if (d.kind === 'points_percent') return d.value + '% בנקודות';
    if (d.kind === 'fixed') return d.currency === 'USD' ? d.value + '$' : d.value + ' ₪';
    return '';
  }

  // THE SWITCH (gate G4, docs/TRACKED-LINKS.md). Empty: the button keeps the page's plain Play link. To count
  // the installs that come from this page, set it to
  // 'https://play.google.com/store/apps/details?id=il.kupop.app' and run site/deploy.sh. Nothing else changes.
  var PLAY_URL = '';

  /**
   * The Play link of one channel: `referrer` carries utm_source and utm_campaign, which is what Play Console's
   * acquisition report groups installs by. '' when there is no public listing yet, or when a word is not a plain
   * lowercase tag: nothing a visitor typed or picked (a store, a club) may ever reach the link.
   */
  function playLink(url, source, campaign) {
    var tag = /^[a-z0-9_-]{1,40}$/;
    if (!url || !tag.test(source) || !tag.test(campaign)) return '';
    return url + (url.indexOf('?') < 0 ? '?' : '&') + 'referrer=' +
      encodeURIComponent('utm_source=' + source + '&utm_campaign=' + campaign);
  }

  var api = { missedFor: missedFor, searchStores: searchStores, valueLabel: valueLabel, AT_CHECKOUT: AT_CHECKOUT,
    PLAY_URL: PLAY_URL, playLink: playLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KuPopMissed = api;
})(this);
