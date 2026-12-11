/* =========================================================================
   Exim Mobile — Dashboard  (from DashboardBill home, drawn as in Scan & Pay)
   Accounts carousel, Quick Links into every module, Transfers screen, Pay (scan),
   More menu, profile (photo, last login, Change Picture), notifications and log out. Balances are live: every payment updates them.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, fmt2, last4, money, Router, S, toast, showDialog, openSheet, closeSheet } = A;

  /* ---------------------------------------------------------------- header: photo + greeting (Home, account, Cards, Transfers) */
  /** The customer's picture (chosen with Change Picture) or the person icon, inside the gold ring. */
  const avatarInner = () => (S.user.photo ? '<img src="' + S.user.photo + '" alt="">' : ic('userFill'));
  function paintHeads() {
    document.querySelectorAll('.home-head').forEach((h) => {
      const av = h.querySelector('.avatar');
      if (av) { av.innerHTML = avatarInner(); av.classList.toggle('photo', !!S.user.photo); }
      const g = h.querySelector('.greet'), n = h.querySelector('.greet-name');
      if (g) g.textContent = A.greeting();
      if (n) n.textContent = S.user.firstName;
    });
  }

  /** Session start: remember this login; the profile shows the one before it ("Your Last Login"). */
  function markLogin() {
    const prev = A.store.get('lastLogin', null);
    S.lastLogin = new Date(prev || Date.now());
    A.store.set('lastLogin', Date.now());
  }
  const pad = (n) => String(n).padStart(2, '0');
  function loginText(d) {
    const h = d.getHours() % 12 || 12;
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + h + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' ' + (d.getHours() < 12 ? 'AM' : 'PM');
  }

  /** Profile card (tap the photo): name, username, customer number, last login; Change Picture, Logout, Close. */
  function profile() {
    if (!S.lastLogin) markLogin();
    openSheet({
      id: 'profile', kind: 'dialog',
      html: '<div class="pf">' +
        '<span class="pf-av' + (S.user.photo ? ' photo' : '') + '">' + avatarInner() + '</span>' +
        '<h3>' + esc(S.user.fullName) + '</h3>' +
        '<p>Username: <b>' + esc(S.user.username.toUpperCase()) + '</b></p>' +
        '<p>Customer No: <b>' + esc(S.user.customerNumber) + '</b></p>' +
        '<p class="pf-login">Your Last Login: ' + loginText(S.lastLogin) + '</p>' +
        '<div class="pf-rows">' +
        '<button class="pf-row" data-action="changePicture"><span class="pf-ic">' + ic('camera') + '</span><span>Change Picture</span>' + ic('chevronRight') + '</button>' +
        '<button class="pf-row bad" data-action="profileLogout"><span class="pf-ic">' + ic('power') + '</span><span>Logout</span>' + ic('chevronRight') + '</button>' +
        '</div>' +
        '<button class="btn btn-primary btn-block pf-close" data-action="closeSheet" data-id="profile">Close</button></div>'
    });
  }

  /** Change Picture: pick a photo, crop it square to 240 px and keep it on this device. */
  function changePicture() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => {
        const s = Math.min(img.width, img.height), c = document.createElement('canvas');
        c.width = c.height = 240;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 240, 240);
        S.user.photo = c.toDataURL('image/jpeg', 0.85);
        A.store.set('photo', S.user.photo);
        URL.revokeObjectURL(img.src);
        paintHeads();
        profile();
        toast('Profile picture updated');
      };
      img.onerror = () => toast('That file is not a picture');
      img.src = URL.createObjectURL(f);
    };
    input.click();
  }

  function renderHome() {
    paintHeads();
    $('#badgeBell').textContent = S.notifications.filter((n) => !n.read).length;

    // every account (dormant ones with Reactivate) and loans; tapping a card opens its workspace (accounts.js)
    const shown = window.Accounts.cards();
    $('#accTrack').innerHTML = shown.map((a, i) => window.Accounts.cardHtml(a, i, 'home')).join('');
    syncDots($('#accTrack'), $('#accDots'), shown.length);
    $('#recentTx').innerHTML = S.transactions.slice(0, 3).map(txRow).join('') ||
      '<p class="tx-empty">No transactions yet</p>';
  }

  /** One transaction line: what it was, where, and the amount (money in shown with +). */
  function txRow(t) {
    const inbound = t.direction === 'in';
    return '<div class="tx-row"><span class="tx-ic' + (inbound ? ' in' : '') + '">' + ic(t.icon || 'send') + '</span>' +
      '<span class="tx-txt"><b>' + esc(t.title) + '</b><small>' + esc(t.sub) + '</small></span>' +
      '<span class="tx-amt' + (inbound ? ' in' : '') + '"><b>' + (inbound ? '+' : '−') + ' ' + money(t.amount, t.currency) + '</b><small>' + esc(t.when) + '</small></span></div>';
  }

  function renderHomeStatic() {
    $('#quickLinks').innerHTML = A.DATA.quickLinks.map((q) =>
      '<button class="ql" data-action="quick" data-id="' + q.id + '">' +
      '<span class="ql-ic">' + ic(q.icon) + '</span>' +
      '<span class="ql-txt"><b>' + esc(q.label) + '</b></span></button>').join('');
    const acc = $('#accTrack');
    acc.addEventListener('scroll', () => syncDots(acc, $('#accDots'), acc.children.length), { passive: true });
  }

  function syncDots(track, dotsEl, n) {
    const card = track.firstElementChild;
    const step = card ? card.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 12) : 1;
    const i = Math.min(n - 1, Math.max(0, Math.round(track.scrollLeft / step)));
    if (dotsEl.children.length !== n) dotsEl.innerHTML = '<span></span>'.repeat(n);
    Array.from(dotsEl.children).forEach((d, k) => d.classList.toggle('on', k === i));
  }

  /** Opens a business module by name: sendBank | sendWallet | ownAccount | bills | scanPay */
  function openModule(name, opts) {
    A.closeAllSheets();
    const fn = A.openers[name];
    if (fn) fn(opts || {});
    else toast('Coming soon');
  }

  const hubRow = (action, icon, title, sub, mod) =>
    '<button class="hub-item" data-action="' + action + '"><span class="prov">' + ic(icon) + '</span><span class="li-txt">' + title + '<small>' + sub + '</small></span>' + ic('chevronRight') + '</button>';

  /**
   * Dashboard → More: Accounts · Deposits · Loans · Settings · Tools · Other Services · Mailbox.
   * Items with go() open a screen; the others are listed as coming soon. items may be a function (Accounts: live list).
   */
  const MORE = [
    { id: 'accounts', icon: 'bank', title: 'Accounts', sub: 'Your accounts and loans', items: () => window.Accounts.cards().map((a) => ({
      icon: a.kind === 'loan' ? 'coins' : 'wallet', title: window.Accounts.title(a),
      sub: '•••• ' + last4(a.number) + (a.status === 'DORMANT' ? ' · Dormant' : a.primary ? ' · Primary' : ''),
      go: () => window.Accounts.open(a.id) })) },
    { id: 'deposit', icon: 'vault', title: 'Deposits', sub: 'Fixed deposits and savings', items: [
      { icon: 'chart', title: 'Fixed Deposit Calculator', sub: 'See what a fixed deposit could earn', go: () => Router.go('depcalc') },
      { icon: 'savings', title: 'Open a Fixed Deposit', sub: 'Lock in a rate for 3 to 24 months' },
      { icon: 'wallet', title: 'My Deposits', sub: 'Balances, rates and maturity dates' }] },
    { id: 'loans', icon: 'cash', title: 'Loans', sub: 'Borrow, repay and track your loans', items: [
      { icon: 'zap', title: 'Insta Loan', sub: 'Instant credit to your account' },
      { icon: 'coins', title: 'Apply for a Loan', sub: 'Personal, salary and asset loans' },
      { icon: 'wallet', title: 'My Loans', sub: 'Balances, instalments and repayments',
        go: () => { const l = (S.loans || [])[0]; if (l) window.Accounts.open(l.id); else toast('You have no loans'); } }] },
    { id: 'settings', icon: 'gear', title: 'Settings', sub: 'Security, PIN and app preferences', items: [
      { icon: 'camera', title: 'Change Picture', sub: 'Your photo on the Dashboard', go: () => changePicture() },
      { icon: 'key', title: 'Change mPIN', sub: 'Choose a new 4-digit mPIN' },
      { icon: 'fingerprint', title: 'Fingerprint Login', sub: 'Sign in and confirm payments with one touch' },
      { icon: 'globe', title: 'Language', sub: 'English · Kiswahili' },
      { icon: 'lock', title: 'Lock App', sub: 'Back to the PIN screen', go: () => lock() },
      { icon: 'refresh', title: 'Reset Demo', sub: 'Forget this device and restore the mock data', go: () => A.actions.resetDemo() }] },
    { id: 'tools', icon: 'calc', title: 'Tools', sub: 'Calculators, rates and locations', items: [
      { icon: 'chart', title: 'Deposit Calculator', sub: 'Interest and maturity amount', go: () => Router.go('depcalc') },
      { icon: 'globe', title: 'Exchange Rates', sub: 'Buying and selling rates for today' },
      { icon: 'pin', title: 'Branches & ATMs', sub: 'Find Exim Bank near you' }] },
    { id: 'services', icon: 'briefcase', title: 'Other Services', sub: 'Cards, statements and requests', items: [
      { icon: 'cards', title: 'Manage Cards', sub: 'Block, activate or reset your card PIN', go: () => window.Cards.open() },
      { icon: 'download', title: 'Account Statement', sub: 'Request a statement by email' },
      { icon: 'certificate', title: 'Cheque Book Request', sub: 'Order a new cheque book' },
      { icon: 'headset', title: 'Contact Us', sub: 'Call, email or visit us, 24/7', go: () => window.Info.contact() },
      { icon: 'shieldCheck', title: 'Privacy Policy', sub: 'How we protect your data', go: () => Router.go('privacy') }] },
    { id: 'mailbox', icon: 'mail', title: 'Mailbox', sub: 'Messages from Exim Bank', items: () => [
      { icon: 'mail', title: 'Inbox', sub: A.plural(S.notifications.filter((n) => !n.read).length, 'unread message'), go: () => A.actions.notifications() },
      { icon: 'edit', title: 'Write to Us', sub: 'Send a secure message to Exim Bank' }] }
  ];
  const groupItems = (g) => (typeof g.items === 'function' ? g.items() : g.items);

  /* ---------------------------------------------------------------- Transfers (tab bar) */
  const TR_OPTIONS = [
    { icon: 'userCheck', label: 'Pay Saved Beneficiary', go: () => { openModule('sendBank'); A.actions.sbAll({ dataset: { tab: 'favourites' } }); } },
    { icon: 'userPlus', label: 'Add Beneficiary', go: () => openModule('sendBank') },
    { icon: 'cashSwap', label: 'Manage Standing Instructions' },
    { icon: 'calendarClock', label: 'Scheduled Transaction' },
    { icon: 'cashClock', label: 'Standing Instruction History' }
  ];
  /** Favourites saved in Send to Bank and Send to Mobile; tap one to pay it. */
  function favourites() {
    const banks = A.DATA.sendBank.banks, wallets = A.DATA.sendWallet.providers;
    return S.bankRecipients.filter((r) => r.favourite).map((r) => ({ kind: 'bank', id: r.id, name: r.name,
      sub: ((banks.find((b) => b.id === r.bankId) || {}).name || 'Bank') + ' · •••• ' + last4(r.account) }))
      .concat(S.walletRecipients.filter((r) => r.favourite && !r.self).map((r) => ({ kind: 'wallet', id: r.id, name: r.name,
        sub: ((wallets.find((p) => p.id === r.providerId) || {}).name || 'Mobile money') + ' · ' + r.phone })));
  }
  function renderTransfers() {
    paintHeads();
    $('#trOptions').innerHTML = TR_OPTIONS.map((o, i) =>
      '<button class="ql tr-opt" data-action="trOption" data-i="' + i + '"><span class="ql-ic">' + ic(o.icon) + '</span>' +
      '<span class="ql-txt"><b>' + esc(o.label) + '</b></span></button>' + (i === 3 ? '<i class="tr-line"></i>' : '')).join('');
    const favs = favourites();
    $('#trFavs').innerHTML = favs.length
      ? '<div class="tr-favs">' + favs.map((f) => '<button class="tr-fav-row" data-action="trFav" data-kind="' + f.kind + '" data-id="' + f.id + '">' +
        '<span class="av">' + esc(A.initials(f.name)) + '</span><span class="rr-txt"><b>' + esc(f.name) + '</b><small>' + esc(f.sub) + '</small></span>' + ic('chevronRight') + '</button>').join('') + '</div>'
      : '<p class="tr-empty">No transfer is saved as your favourite</p>';
  }

  A.module({
    screens: { home: { enter: renderHome }, transfers: { enter: renderTransfers } },
    actions: {
      copyAcc: (el) => {
        const a = window.Accounts.find(el.dataset.id);
        try { navigator.clipboard.writeText(a.number).catch(() => {}); } catch (e) { /* ignore */ }
        toast('Account number copied');
      },
      quick: (el) => {
        const q = A.DATA.quickLinks.find((x) => x.id === el.dataset.id);
        openModule(q.open, { biller: q.biller, category: q.category });
      },
      openModule: (el) => openModule(el.dataset.module),
      soon: (el) => toast(el.dataset.label + ' – coming soon'),
      profile: () => profile(),
      changePicture: () => changePicture(),
      profileLogout: () => { closeSheet('profile', true); A.actions.logout(); },
      notifications: () => {
        const list = S.notifications;
        openSheet({
          id: 'notif',
          html: '<div class="sheet-head"><h3>Notifications</h3><button data-action="closeSheet" data-id="notif">Close</button></div>' +
            '<div class="sheet-list">' + (list.length ? list.map((n) =>
              '<div class="list-item"><span class="prov">' + ic('bell') + '</span><span class="li-txt">' + esc(n.title) + '<small>' + esc(n.text) + '</small></span><span class="li-right">' + esc(n.time) + '</span></div>').join('')
              : '<p class="sheet-sub">No notifications</p>') + '</div>'
        });
        list.forEach((n) => { n.read = true; });
        renderHome();
      },
      // tab bar → Transfers screen (more options + pay a favourite)
      transfersHub: () => { A.closeAllSheets(); Router.open('transfers'); },
      trOption: (el) => { const o = TR_OPTIONS[Number(el.dataset.i)]; if (o.go) o.go(); else toast(o.label + ' – coming soon'); },
      trFav: (el) => {
        if (el.dataset.kind === 'bank') { openModule('sendBank'); A.actions.sbPick({ dataset: { id: el.dataset.id } }); }
        else { openModule('sendWallet'); A.actions.swPick({ dataset: { id: el.dataset.id } }); }
      },
      allTransactions: () => openSheet({
        id: 'tx',
        html: '<div class="sheet-head"><h3>Transactions</h3><button data-action="closeSheet" data-id="tx">Close</button></div>' +
          '<div class="sheet-list tx-sheet">' + (S.transactions.length ? S.transactions.map(txRow).join('') : '<p class="sheet-sub">No transactions yet</p>') + '</div>'
      }),
      // Dashboard → More: seven groups (no title, round close), each opening its own list
      moreMenu: () => openSheet({
        id: 'more',
        html: '<div class="more-head"><button class="mg-x" data-action="closeSheet" data-id="more" aria-label="Close">' + ic('x') + '</button></div><div class="more-list">' +
          MORE.map((g) => '<button class="more-row" data-action="moreGroup" data-g="' + g.id + '"><span class="more-ic">' + ic(g.icon) + '</span><span>' + esc(g.title) + '</span>' + ic('chevronRight') + '</button>').join('') + '</div>'
      }),
      moreGroup: (el) => {
        const g = MORE.find((x) => x.id === el.dataset.g), items = groupItems(g);
        openSheet({
          id: 'more',
          html: '<div class="sheet-head"><button class="sheet-back" data-action="moreMenu" aria-label="Back to More">' + ic('chevronLeft') + '<h3>' + g.title + '</h3></button>' +
            '<button class="mg-x" data-action="closeSheet" data-id="more" aria-label="Close">' + ic('x') + '</button></div><div class="hub-grid sheet-list">' +
            items.map((it, i) => hubRow(it.go ? 'moreGo" data-g="' + g.id + '" data-i="' + i : 'soon" data-label="' + esc(it.title), it.icon, esc(it.title), esc(it.sub))).join('') + '</div>'
        });
      },
      moreGo: (el) => {
        const it = groupItems(MORE.find((x) => x.id === el.dataset.g))[Number(el.dataset.i)];
        closeSheet('more', true);
        it.go();
      },
      lockApp: () => { closeSheet('more', true); lock(); },
      logout: () => showDialog({
        tone: 'info', icon: 'power', title: 'Log out?', html: 'You will need your mPIN or fingerprint to log in again.',
        actions: [{ label: 'Log out', kind: 'primary', onClick: () => { lock(); toast('Logged out'); } }, { label: 'Cancel', kind: 'ghost' }]
      }),
      resetDemo: () => showDialog({
        tone: 'warn', icon: 'refresh', title: 'Reset demo?', html: 'Forgets this device, restores the mock balances and recipients, and starts again at Welcome.',
        actions: [{ label: 'Reset demo', kind: 'primary', onClick: () => A.resetDemo() }, { label: 'Cancel', kind: 'ghost' }]
      })
    }
  });

  /** End the session: balances stay as they are, the app goes back to the lock screen. */
  function lock() {
    A.closeAllSheets();
    S.session = false;
    A.log('session ended');
    Router.set([Router.root()], 'fade');
  }

  window.Home = { render: renderHome, renderStatic: renderHomeStatic, openModule: openModule, paintHeads: paintHeads, markLogin: markLogin };
})();
