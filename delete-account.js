// Logic of the account deletion page (delete-account.html), docs/SUBSCRIPTION-DESIGN.md section 8.
// Pure functions, no DOM and no Firebase: the page injects sign-in and the callable; node runs the test.
(function (root) {
  'use strict';

  // Must match the Android app (GoogleAccountService.REGION) and firebase/functions.
  var REGION = 'europe-west1';

  var INTRO_TEXT = 'כאן מוחקים את חשבון KuPop: המייל, השם והקישור למנוי נמחקים מהשרת שלנו. ' +
    'המועדונים והכרטיסים שסימנתם נשמרים רק בטלפון, ונמחקים כשמסירים את האפליקציה.';
  var DONE_TEXT = 'החשבון נמחק. המחיקה לא מבטלת מנוי ב-Google Play: כדי שלא תחויבו שוב, בטלו אותו גם שם.';
  var PLAY_LINK = 'https://play.google.com/store/account/subscriptions';

  function configured(cfg) {
    if (!cfg) return false;
    return ['apiKey', 'authDomain', 'projectId', 'appId'].every(function (k) {
      return typeof cfg[k] === 'string' && cfg[k].length > 0 && cfg[k] !== 'TODO';
    });
  }

  function messageFor(code) {
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
    if (code === 'auth/network-request-failed' || code === 'functions/unavailable') return 'אין חיבור לאינטרנט. נסו שוב בעוד רגע.';
    if (code === 'auth/popup-blocked') return 'הדפדפן חסם את חלון הכניסה. אפשרו חלונות קופצים לאתר ונסו שוב.';
    if (code === 'functions/unauthenticated') return 'הכניסה פגה. היכנסו שוב ונסו שוב.';
    return 'המחיקה לא הצליחה. נסו שוב, או כתבו לנו מעמוד יצירת הקשר.';
  }

  // deps: signIn() -> {email}, confirm(email) -> bool, callDelete() -> any, signOut().
  async function deleteFlow(deps) {
    var user;
    try {
      user = await deps.signIn();
    } catch (e) {
      var m = messageFor(e && e.code);
      return { state: m ? 'error' : 'cancelled', message: m };
    }
    try {
      if (!(await deps.confirm(user && user.email))) return { state: 'kept', message: null };
      await deps.callDelete();
      return { state: 'deleted', message: DONE_TEXT };
    } catch (e) {
      return { state: 'error', message: messageFor(e && e.code) };
    } finally {
      try { await deps.signOut(); } catch (e) { /* already signed out */ }
    }
  }

  var api = { REGION: REGION, INTRO_TEXT: INTRO_TEXT, DONE_TEXT: DONE_TEXT, PLAY_LINK: PLAY_LINK,
    configured: configured, messageFor: messageFor, deleteFlow: deleteFlow };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KuPopDelete = api;
})(this);
