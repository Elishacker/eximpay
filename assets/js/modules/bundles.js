/* =========================================================================
   Exim Mobile — Transaction bundles  (Mockup/Bundle · Bundle API ICD 1.0)
   Home → Quick Links → Bundles
     no bundle in use  → list → details (account, auto-renew) → Review → mPIN → result
     bundle in use     → list with the active bundle on top (others view-only)
                         → My bundle: days left, allowances, savings, auto-renew, cancel
   While a bundle is active, its allowances cover the fee on included payments:
     TIPS (Send to Bank / Send to Mobile) · UTIL (bills) · GEPG (government payments).
   The shared payment flow asks Bundles.cover(category, account) and calls
   Bundles.use(category) after a covered payment succeeds.

   Rules kept from the specification: one bundle at a time (across channels),
   re-check on open, auto-renew off by default, no double purchase, the fee
   shown is the fee charged.
   MOCKUP ONLY: no Bundle API is called; the catalogue comes from mock-data.json.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, wait, money, Router, S, toast } = A;
  const D = () => A.DATA.bundles;
  const CAT = (c) => D().categories[c];
  const FREQ = { D: 'Daily', W: 'Weekly', M: 'Monthly' };
  const PER = { D: 'day', W: 'week', M: 'month' };
  const DAY = 864e5;
  const tzs0 = (n) => 'TZS ' + Number(n).toLocaleString('en-US');
  const days = (n) => n + ' day' + (n === 1 ? '' : 's');
  const byId = (id) => D().catalogue.find((b) => b.bund_id === Number(id));
  const dLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const chipsOf = (b) => b.benefits.map((x) => (x.unlimited ? 'Unlimited ' : x.count + ' ') + CAT(x.category).short);
  const worthOf = (b) => b.benefits.filter((x) => !x.unlimited).reduce((s, x) => s + x.count * CAT(x.category).fee, 0);

  /* ---------------------------------------------------------------- state */
  // S.bundle = { id, name, freq, price, days, accountId, start, end, auto, ben: { CAT: { unlimited, offered, used } }, uses: [CAT…] }
  const usedUp = (a) => !!a && Object.keys(a.ben).every((k) => !a.ben[k].unlimited && a.ben[k].used >= a.ben[k].offered);
  const held = () => !!S.bundle && !usedUp(S.bundle);

  /** Re-check on open: an ended bundle renews (auto-renew on, balance covers it) or ends, with a notification. */
  function refresh() {
    const a = S.bundle;
    if (!a || Date.now() < a.end.getTime()) return;
    const acc = A.accById(a.accountId);
    if (a.auto && acc && acc.balance >= a.price) {
      acc.balance = A.r2(acc.balance - a.price);
      activate(byId(a.id), a.accountId, true);
      A.addNotification('Bundle renewed', a.name + ' renewed for ' + tzs0(a.price) + '. Your allowances have been reset.');
    } else {
      S.bundle = null;
      A.addNotification(a.auto ? 'Bundle not renewed' : 'Bundle ended', a.auto ? 'We couldn’t renew ' + a.name + '; your balance was below ' + tzs0(a.price) + '. Normal fees now apply.' : 'Your ' + a.name + ' bundle has ended. Normal fees now apply.');
    }
  }

  function activate(b, accountId, auto) {
    const start = new Date();
    S.bundle = {
      id: b.bund_id, name: b.bund_name, freq: b.freq, price: b.price, days: b.validity_days, accountId: accountId,
      start: start, end: new Date(start.getTime() + b.validity_days * DAY), auto: !!auto, ben: {}, uses: []
    };
    b.benefits.forEach((x) => { S.bundle.ben[x.category] = { unlimited: x.unlimited, offered: x.unlimited ? null : x.count, used: 0 }; });
  }

  /**
   * Will the bundle cover the fee on this payment?
   * → { covered, name, unlimited, left, offered, reason: 'none' | 'used' | 'account' | 'notincl' | 'nomore' }
   */
  function cover(cat, accountId) {
    refresh();
    const a = S.bundle;
    if (!a) return { covered: false, reason: 'none' };
    if (usedUp(a)) return { covered: false, reason: 'used', name: a.name };
    if (accountId && accountId !== a.accountId) return { covered: false, reason: 'account', name: a.name };
    const b = a.ben[cat];
    if (!b) return { covered: false, reason: 'notincl', name: a.name };
    if (!b.unlimited && b.used >= b.offered) return { covered: false, reason: 'nomore', name: a.name, short: CAT(cat).short };
    return { covered: true, name: a.name, unlimited: b.unlimited, left: b.unlimited ? null : b.offered - b.used, offered: b.offered };
  }
  /** A covered payment went through: one allowance used. */
  function use(cat) {
    const a = S.bundle;
    if (!a || !a.ben[cat]) return;
    if (!a.ben[cat].unlimited) a.ben[cat].used++;
    a.uses.push(cat);
    A.log('bundle ' + a.name + ': ' + cat + ' used' + (usedUp(a) ? ' — bundle now used up' : ''));
  }

  /* ---------------------------------------------------------------- list */
  function open() {
    Router.go('bundles');
  }
  async function renderList() {
    refresh();
    const body = $('#bundlesBody');
    body.innerHTML = '<div class="bd-loading"><span class="spinner"></span></div>';
    await wait(350);                                           // GET /bundleBalance · GET /getBundleList
    const a = S.bundle, isHeld = held(), spent = usedUp(a) ? a : null;
    let top = '';
    if (isHeld) {
      const left = Math.max(1, Math.ceil((a.end - Date.now()) / DAY));
      const fin = Object.keys(a.ben).find((k) => !a.ben[k].unlimited);
      const gone = Math.min(1, Math.max(0, (Date.now() - a.start) / (a.end - a.start)));
      top = '<button class="bd-hero bd-active" data-action="myBundle">' +
        '<div class="bd-hero-top"><div><span class="bd-tag">Your active bundle</span><h3>' + esc(a.name) + '</h3></div><span class="bd-pill">ACTIVE</span></div>' +
        '<div class="bd-row3"><span>' + (fin ? (a.ben[fin].offered - a.ben[fin].used) + ' of ' + a.ben[fin].offered + ' ' + CAT(fin).short + ' left · ' : '') + days(left) + ' left</span><b>Details' + ic('chevronRight') + '</b></div>' +
        '<div class="bd-tbar"><i style="width:' + Math.round(gone * 100) + '%"></i></div></button>' +
        '<p class="bd-sec">All bundles</p>' +
        '<div class="bd-notice">' + ic('info') + '<span>You can hold one bundle at a time. Browse now and buy when <b>' + esc(a.name) + '</b> ends on ' + dLong(a.end) + ' or is used up.</span></div>';
    } else {
      top = '<div class="bd-hero bd-intro"><b>Pay once, skip the fees</b><p>Fees on included transfers and bill payments are covered until your bundle runs out or ends.</p></div>' +
        (spent ? '<div class="bd-notice">' + ic('info') + '<span>You’ve used everything in your <b>' + esc(spent.name) + '</b> bundle. Choose a new one below.</span></div>' : '');
    }
    body.innerHTML = top + D().catalogue.map((b) => {
      const cur = isHeld && a.id === b.bund_id;
      return '<button class="bd-card' + (cur ? ' cur' : '') + '" data-action="' + (cur ? 'myBundle' : 'bundleDetail') + '" data-id="' + b.bund_id + '">' +
        '<div class="bd-r1"><div><span class="bd-ptag">' + FREQ[b.freq] + '</span>' + (cur ? '<span class="bd-cur">YOUR BUNDLE</span>' : '') + '<h3>' + esc(b.bund_name) + '</h3></div>' +
        '<div class="bd-price">' + tzs0(b.price) + '<small>per ' + PER[b.freq] + '</small></div></div>' +
        '<div class="bd-chips">' + chipsOf(b).map((c) => '<span>' + esc(c) + '</span>').join('') + '</div>' +
        '<p class="bd-worth">Worth ' + tzs0(worthOf(b)) + ' in fees' + (b.benefits.some((x) => x.unlimited) ? ', plus unlimited items' : '') + '</p>' +
        '<span class="bd-go">' + ic('chevronRight') + '</span></button>';
    }).join('');
    Icons.hydrate(body);
    A.log('bundles: ' + (isHeld ? a.name + ' in use' : 'no bundle in use'));
  }

  /* ---------------------------------------------------------------- details */
  function renderDetail() {
    const b = byId(S.bundlePick.id), viewOnly = held(), a = S.bundle;
    const acc = A.accById(S.bundlePick.accountId) || A.primaryAcc();
    S.bundlePick.accountId = acc.id;
    const end = new Date(Date.now() + b.validity_days * DAY);
    $('#bundleDetailTitle').textContent = b.bund_name;
    $('#bundleDetailBody').innerHTML =
      '<div class="bd-hero"><span class="bd-tag">' + FREQ[b.freq] + ' bundle</span><h3>' + esc(b.bund_name) + '</h3>' +
      '<div class="bd-pp">' + tzs0(b.price) + ' <small>for ' + days(b.validity_days) + '</small></div>' +
      '<div class="bd-vu">' + (viewOnly ? 'Valid for ' + days(b.validity_days) + ' from purchase' : 'Valid until ' + dLong(end) + ' if bought now') + '</div></div>' +
      '<p class="bd-sec">What’s included</p>' +
      '<div class="bd-box">' + b.benefits.map((x) => '<div class="bd-inc"><span class="bd-ic">' + ic(CAT(x.category).icon) + '</span><span class="bd-inc-txt">' + esc(CAT(x.category).label) + '<small>Normal fee ' + tzs0(CAT(x.category).fee) + ' each</small></span><b>' + (x.unlimited ? 'Unlimited' : x.count) + '</b></div>').join('') + '</div>' +
      '<div class="bd-worthbar"><span>Fees covered at normal rates</span><b>' + tzs0(worthOf(b)) + '+</b></div>' +
      (viewOnly ? '' :
        '<p class="bd-sec">Pay from</p>' +
        '<section class="pm-from bd-from"><button class="from-row" data-action="bundleAcc"><span class="from-ic">' + ic('wallet') + '</span>' +
        '<span class="from-txt"><small>From</small><b>' + esc(acc.name) + ' •••• ' + A.last4(acc.number) + '</b><em>Available ' + money(acc.balance, acc.currency) + '</em></span>' + ic('chevronDown') + '</button></section>' +
        '<button class="bd-switch-row" data-action="bundleAuto" role="switch" aria-checked="' + !!S.bundlePick.auto + '"><span class="bd-sw-txt"><b>Renew automatically</b><small>' +
        (S.bundlePick.auto ? 'Renews every ' + days(b.validity_days) + ' for ' + tzs0(b.price) + ' if your balance covers it' : 'Off. The bundle ends after ' + days(b.validity_days)) + '</small></span>' +
        '<span class="cd-switch' + (S.bundlePick.auto ? ' on' : '') + '"><i></i></span></button>');
    $('#bundleDetailFoot').innerHTML = viewOnly
      ? '<div class="bd-lock">' + ic('info') + '<span>You already have <b>' + esc(a.name) + '</b>. You can buy ' + esc(b.bund_name) + ' when it ends on ' + dLong(a.end) + ' or is used up.</span></div>' +
        '<button class="btn btn-primary btn-block" disabled>Available after your current bundle</button>'
      : '<button class="btn btn-primary btn-block" data-action="bundleContinue">Continue</button>';
    Icons.hydrate($('#screen-bundle-detail'));
  }

  /* ---------------------------------------------------------------- review → mPIN → result (shared payment flow) */
  function buy() {
    const p = S.bundlePick, b = byId(p.id), acc = A.accById(p.accountId);
    if (held()) { renderDetail(); toast('You already have a bundle in use'); return; }
    const end = new Date(Date.now() + b.validity_days * DAY), auto = !!p.auto;
    const label = A.accLabel(acc);
    Pay.review({
      kicker: 'You are buying', confirmLabel: 'Confirm and Buy', noteValue: '',
      amount: b.price, currency: 'TZS', fee: 0, total: b.price,
      debit: { accountId: acc.id, amount: b.price },
      to: { name: b.bund_name + ' bundle', short: FREQ[b.freq] },
      reviewRows: [
        { k: 'From', v: esc(label) },
        { k: 'Bundle', v: esc(b.bund_name), sub: esc(chipsOf(b).join(', ')) },
        { k: 'Valid until', v: dLong(end) },
        { k: 'Auto-renew', v: auto ? 'On' : 'Off', sub: auto ? tzs0(b.price) + ' every ' + days(b.validity_days) : '' },
        { k: 'Total debit', v: money(b.price), cls: 'total' }
      ],
      refPrefix: 'BND',
      pinSub: money(b.price) + ' for ' + b.bund_name,
      processing: { title: 'Activating your bundle…', sub: b.bund_name + ' · ' + money(b.price) },
      activity: { icon: 'bundles', label: 'Bundle' },
      notify: { title: 'Bundle activated', text: b.bund_name + ' is active until ' + dLong(end) + '. Fees on included transactions are now covered.' },
      // POST /bundleSubscribe — one bundle at a time, and the account must cover the price
      submit: () => {
        if (held()) return { ok: false, title: 'Purchase not completed', text: 'You already have a bundle in use. Nothing was charged.', status: 'bundle already held', code: 'BND-409', retry: false };
        if (acc.balance < b.price) return { ok: false, title: 'Purchase not completed', text: 'Your available balance on ' + label + ' is below ' + tzs0(b.price) + '. Nothing was charged.', status: 'insufficient balance', code: 'BND-402', retry: false };
        return { ok: true };
      },
      onSuccess: () => { activate(b, acc.id, auto); S.bundlePick = null; A.log('bundle ' + b.bund_name + ' activated (auto-renew ' + (auto ? 'on' : 'off') + ')'); },
      receipt: {
        status: 'Bundle activated', lead: 'Bundle', name: b.bund_name, title: 'Bundle receipt',
        sections: [{ title: 'Bundle', rows: [['Bundle', b.bund_name + ' · ' + FREQ[b.freq]], ['Includes', chipsOf(b).join(', ')], ['Valid until', dLong(end)], ['Auto-renew', auto ? 'On' : 'Off']] }],
        paymentRows: [['From', label], ['Charged', money(b.price)], ['Total debit', money(b.price), 'total']]
      }
    });
  }

  /* ---------------------------------------------------------------- my bundle */
  function renderMine() {
    refresh();
    const a = S.bundle;
    if (!a) { Router.back(); return; }
    const left = Math.max(1, Math.ceil((a.end - Date.now()) / DAY));
    const gone = Math.min(1, Math.max(0, (Date.now() - a.start) / (a.end - a.start)));
    const calc = a.uses.reduce((s, c) => s + CAT(c).fee, 0), saved = Math.max(0, calc - a.price);
    const need = Math.max(1, Math.ceil((a.price - calc) / CAT('TIPS').fee));
    const acc = A.accById(a.accountId);
    $('#myBundleBody').innerHTML =
      '<div class="bd-hero"><div class="bd-hero-top"><div><span class="bd-tag">' + FREQ[a.freq] + ' bundle</span><h3>' + esc(a.name) + '</h3></div><span class="bd-pill">ACTIVE</span></div>' +
      '<div class="bd-dl">' + left + ' <small>' + (left === 1 ? 'day' : 'days') + ' left</small></div><div class="bd-vu">Ends ' + dLong(a.end) + ' · ' + esc(acc ? A.accLabel(acc) : '') + '</div>' +
      '<div class="bd-tbar"><i style="width:' + Math.round(gone * 100) + '%"></i></div></div>' +
      '<p class="bd-sec">What’s left</p>' +
      '<div class="bd-box">' + Object.keys(a.ben).map((k) => {
        const b = a.ben[k];
        if (b.unlimited) return '<div class="bd-al"><div class="bd-al-t"><b>' + esc(CAT(k).label) + '</b><span>∞ Unlimited</span></div></div>';
        const rem = b.offered - b.used, pc = Math.round(rem / b.offered * 100);
        return '<div class="bd-al"><div class="bd-al-t"><b>' + esc(CAT(k).label) + '</b><span>' + rem + ' of ' + b.offered + ' left</span></div>' +
          '<div class="bd-bar"><i class="' + (rem / b.offered <= 0.2 ? 'low' : '') + '" style="width:' + pc + '%"></i></div></div>';
      }).join('') + '</div>' +
      '<p class="bd-sec">Savings</p>' +
      '<div class="bd-box bd-save">' + (saved > 0
        ? '<div class="bd-amt">' + tzs0(saved) + ' saved</div><p>Normal fees on ' + a.uses.length + ' transactions would have been ' + tzs0(calc) + '. You paid ' + tzs0(a.price) + '.</p>'
        : '<div class="bd-amt zero">' + tzs0(calc) + ' <span>of ' + tzs0(a.price) + ' in fees covered</span></div><div class="bd-bar"><i class="ok" style="width:' + Math.round(calc / a.price * 100) + '%"></i></div>' +
          '<p>About ' + need + ' more transfer' + (need > 1 ? 's' : '') + ' and the bundle has paid for itself.</p>') + '</div>' +
      '<p class="bd-sec">Settings</p>' +
      '<div class="bd-box">' +
      '<button class="bd-switch-row flat" data-action="bundleMineAuto" role="switch" aria-checked="' + a.auto + '"><span class="bd-sw-txt"><b>Renew automatically</b><small>' + (a.auto ? 'Renews ' + dLong(a.end) + ' for ' + tzs0(a.price) : 'Ends ' + dLong(a.end)) + '</small></span><span class="cd-switch' + (a.auto ? ' on' : '') + '"><i></i></span></button>' +
      '<button class="bd-cancel" data-action="bundleCancel">' + ic('x') + 'Cancel bundle</button></div>' +
      '<p class="bd-note">You can buy a new bundle when this one ends or is used up. <button data-action="bundleSeeAll">See all bundles</button></p>';
    Icons.hydrate($('#myBundleBody'));
  }

  function cancelSheet() {
    const a = S.bundle, t = a.ben.TIPS, left = Math.max(1, Math.ceil((a.end - Date.now()) / DAY));
    A.openSheet({
      id: 'bundleCancel',
      html: '<div class="bd-cx"><h3>Cancel ' + esc(a.name) + '?</h3>' +
        '<p>You’ll lose ' + (t && !t.unlimited ? (t.offered - t.used) + ' transfers and ' : '') + days(left) + ' left. The ' + tzs0(a.price) + ' you paid is not refunded.' +
        (a.auto ? '<br><br>To stop it renewing instead, turn off auto-renew.' : '') + '</p>' +
        '<button class="btn btn-primary btn-block" data-action="closeSheet" data-id="bundleCancel">Keep bundle</button>' +
        '<button class="btn btn-soft btn-block bd-cx-go" data-action="bundleCancelGo">Cancel bundle</button></div>'
    });
  }
  function cancelGo() {
    const a = S.bundle;
    A.closeSheet('bundleCancel', true);
    Pay.verify({
      title: 'Cancel ' + a.name, sub: 'Enter your mPIN to cancel the bundle', bioText: 'Use your fingerprint to cancel ' + esc(a.name),
      onSuccess: async () => {
        A.showLoader('Cancelling your bundle…', '');
        await wait(700);                                       // POST /bundleUnsubscribe (Immediate: Y)
        A.hideLoader();
        S.bundle = null;
        const ref = A.makeRef('BND');
        A.addNotification('Bundle cancelled', a.name + ' was cancelled. Normal fees apply from now on. · ' + ref);
        A.log('bundle ' + a.name + ' cancelled');
        $('#bundleDoneBody').innerHTML = A.ringBadge('ok', 'check') +
          '<p class="res-kicker">Bundle cancelled</p><p class="res-amt">' + esc(a.name) + '</p>' +
          '<p class="res-text">Normal fees apply to your transactions from now on. You can buy a new bundle anytime.</p>' +
          '<div class="res-card"><div class="res-row"><span>Reference</span><b>' + ref + '</b></div><div class="res-row"><span>Date</span><b>' + A.fmtDate(new Date()) + '</b></div></div>';
        $('#bundleDoneFoot').innerHTML = '<div class="two"><button class="btn btn-soft" data-action="bundleSeeAll">See bundles</button><button class="btn btn-primary" data-action="home">Done</button></div>';
        Icons.hydrate($('#screen-bundle-done'));
        Router.set([Router.root(), 'bundle-done'], 'fade');
      }
    });
  }

  /* ---------------------------------------------------------------- register */
  A.module({
    screens: {
      bundles: { enter: () => { renderList(); } },
      'bundle-detail': { enter: renderDetail },
      'my-bundle': { enter: renderMine }
    },
    actions: {
      bundleDetail: (el) => { S.bundlePick = { id: Number(el.dataset.id), accountId: (A.primaryAcc() || {}).id, auto: false }; Router.go('bundle-detail'); },
      myBundle: () => Router.go('my-bundle'),
      bundleAcc: () => A.pickSheet({
        id: 'bundleAcc', title: 'Pay from', sub: 'Bundles are per account: the fee cover applies to payments from this account.',
        items: A.tzsAccounts().map((a) => ({ id: a.id, icon: 'wallet', title: a.name, sub: '•••• ' + A.last4(a.number), right: money(a.balance, a.currency), sel: a.id === S.bundlePick.accountId })),
        onPick: (it) => { S.bundlePick.accountId = it.id; renderDetail(); }
      }),
      bundleAuto: () => { S.bundlePick.auto = !S.bundlePick.auto; renderDetail(); },
      bundleContinue: () => buy(),
      bundleMineAuto: async () => {
        A.showLoader('Updating auto-renew…', '');
        await wait(400);
        A.hideLoader();
        S.bundle.auto = !S.bundle.auto;
        renderMine();
        toast('Auto-renew turned ' + (S.bundle.auto ? 'on' : 'off'));
      },
      bundleCancel: () => cancelSheet(),
      bundleCancelGo: () => cancelGo(),
      bundleSeeAll: () => Router.set([Router.root(), 'bundles'], 'back'),
      openBundles: () => { A.closeAllSheets(); open(); }
    }
  });
  A.openers.bundles = open;
  window.Bundles = { open: open, cover: cover, use: use, held: held, refresh: refresh };
})();
