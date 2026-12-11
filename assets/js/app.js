/* =========================================================================
   Exim Mobile — boot
   Loads data/mock-data.json (or its offline copy), builds the shared session
   state every module works on, wires the global click / keyboard handlers and
   opens the first screen:
     new device  → Welcome          known device → Unlock
     #home in the URL → straight to the dashboard (testing shortcut)
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, clone, store, S, Router } = A;

  function initState() {
    const D = A.DATA;
    S.user = clone(D.user);
    S.user.mpin = store.get('mpin', D.user.mpin);                       // mockup only: PIN chosen at set-up
    S.user.biometricEnabled = store.get('bio', D.user.biometricEnabled);
    S.user.photo = store.get('photo', null);                             // More → Settings / profile → Change Picture
    S.accounts = clone(D.accounts);
    S.loans = clone(D.loans || []);                                    // shown on the account cards only (never a payment source)
    S.cards = clone(D.cards || []);                                    // debit cards, each linked to one of the accounts
    S.cardIdx = 0;
    S.notifications = clone(D.notifications || []);
    S.transactions = clone(D.transactions || []);
    S.bankRecipients = clone(D.sendBank.recipients);
    S.walletRecipients = clone(D.sendWallet.recipients);
    // Send to Mobile: the signed-in customer's own number always comes first among the favourites
    const myPhone = '0' + A.digits(S.user.phone).slice(-9);
    const myWallet = D.sendWallet.providers.find((pr) => pr.prefixes.some((x) => myPhone.indexOf(x) === 0));
    S.walletRecipients = [{ id: 'w_self', name: S.user.fullName, phone: myPhone, providerId: myWallet ? myWallet.id : D.sendWallet.providers[0].id, favourite: true, self: true }]
      .concat(S.walletRecipients.filter((r) => A.digits(r.phone) !== myPhone));
    S.merchantFavs = [];        // Lipa Namba numbers saved from Review
    S.billFavs = (D.bills.favourites || []).map((f) => f.biller + ':' + f.ref);   // biller + reference numbers saved from Review
    S.billFavNames = {};
    S.billRecent = clone(D.bills.recent || []);   // recent payments, shown per biller
    (D.bills.favourites || []).forEach((f) => { S.billFavNames[f.biller + ':' + f.ref] = f.nickname; });
    S.balancesHidden = true;
    S.cardVis = {};
    S.pinAttempts = 0;
    S.pinBlocked = false;
    S.pin = '';
    S.pinBusy = false;
    S.lipaBusy = false;
    S.camera = null;
    S.flash = false;
    S.scanState = 'idle';
    S.lang = store.get('lang', 'en');
    S.knownDevice = !!store.get('knownUser', false);
    S.session = false;
    S.oa = null;
    document.documentElement.lang = S.lang;
    SendBank.reset();
    SendWallet.reset();
    OwnAccount.reset();
  }

  /** More → Reset demo: forget the device and start again with the original mock data. */
  A.resetDemo = function () {
    A.closeAllSheets();
    A.hideLoader();
    ScanPay.stop();
    store.clear();
    initState();
    $('#screen-scan').classList.remove('flash-on');
    $('#flashBtn').innerHTML = A.ic('zap');
    Router.set([Router.root()], 'fade');
    A.toast('Demo reset');
    A.log('demo reset');
  };

  async function boot() {
    A.fitPhone();
    window.addEventListener('resize', () => { A.fitPhone(); Pay.fitReceipt(); });
    Icons.hydrate(document);
    // Served over http(s): read the JSON directly. Opened from disk (file://):
    // browsers block fetch(), so use data/mock-data.js (a copy of the JSON).
    let source = 'data/mock-data.json';
    try {
      if (location.protocol === 'file:') throw new Error('file:// page');
      const res = await fetch('data/mock-data.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      A.DATA = await res.json();
    } catch (err) {
      if (window.MOCK_DATA) {
        A.DATA = window.MOCK_DATA;
        source = 'data/mock-data.js (offline copy)';
      } else {
        $('#boot').innerHTML =
          '<h3>Couldn\'t load mock data</h3>' +
          '<p><b>data/mock-data.js</b> is missing. Run <b>node tools/sync-data.js</b> in the project folder, then reload.</p>' +
          '<small>' + A.esc(err.message) + '</small>';
        return;
      }
    }

    ScanPay.init();
    initState();
    Home.renderStatic();
    Bills.init();
    Recipients.init();
    A.log('data source: ' + source);

    document.addEventListener('click', A.onClick);
    document.addEventListener('keydown', A.onKeyDown);

    if (location.hash === '#home') { S.session = true; S.knownDevice = true; window.Home.markLogin(); }
    // Every fresh load (new tab, refresh, hard refresh, cleared cache) opens on the Welcome landing page.
    // A device that remembers the customer goes from there to Unlock instead of Sign in.
    Router.set([S.session ? 'home' : 'welcome'], 'none');
    $('#boot').remove();
  }

  boot();
})();
