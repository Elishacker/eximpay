/* =========================================================================
   Exim Mobile — Send to Wallet / Send to Mobile  (from SendWallet)
   Phone number (typed, from contacts, favourites or recents) → wallet detected
   from the number → registered name confirmed via TIPS → amount (fee) →
   Review (note, save to favourites) → mPIN → receipt.
   A number with no detectable wallet lets the customer choose the wallet.
   Mock rules (mock-data.json → sendWallet):
     number ending 9 → not registered at that wallet · ending 7 → first name check fails (retry)
     amount ending 4 → provider timeout after the PIN · amount ending 99 → fee service unavailable
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, wait, money, Router, S, shake, vibrate, toast } = A;
  const D = () => A.DATA.sendWallet;
  const log = (m) => A.log('[SendWallet] ' + m);

  const provById = (id) => D().providers.find((p) => p.id === id);
  const PHONE_RE = /^0[67]\d{8}$/;
  const READY = (d) => d.length >= 10;     // the arrow turns on from 10 digits; the format is checked on tap
  let token = 0;

  /** Favourite switch for the amount screen: a note if already saved, otherwise "Save … to favourites". */
  const favOption = (known, fn) => (known && known.favourite
    ? { disabled: true, disabledLabel: fn + ' is in your favourites' }
    : { label: 'Save ' + fn + ' to favourites' });
  const nameAttempts = {};     // number → name checks done (the "ends in 7" rule fails the first one)

  function reset() {
    S.sw = { phone: '', providerId: '', manual: false, status: '', name: '', handoff: false };
  }
  const normal = (raw) => { let d = A.digits(raw); if (d.indexOf('255') === 0) d = '0' + d.slice(3); return d.slice(0, 10); };

  /* ---------------------------------------------------------------- home */
  function render() {
    const st = S.sw, prov = provById(st.providerId);
    const favs = S.walletRecipients.filter((r) => r.favourite);
    const recent = S.walletRecipients.filter((r) => r.last);
    const resolved = ['named', 'notreg', 'nowallet', 'error'].indexOf(st.status) >= 0;
    const fieldCls = st.status === 'named' ? 'ok' : (st.status === 'notreg' || st.status === 'invalid') ? 'error' : (st.status === 'detecting' || st.status === 'naming') ? 'busy' : 'idle';
    const busy = st.status === 'detecting' || st.status === 'naming';

    $('#sendWalletBody').innerHTML =
      '<div><label class="ls-label" for="swPhone">Phone number</label>' +
      '<div class="ls-field ' + fieldCls + '" id="swField">' +
      '<input class="ls-input" id="swPhone" type="tel" inputmode="tel" autocomplete="off" enterkeyhint="go" maxlength="13" placeholder="e.g. 0754 123 678" value="' + esc(A.fmtPhone(st.phone)) + '">' +
      '<button class="tf-btn" data-action="swContacts" aria-label="Choose from contacts">' + ic('contacts') + '</button>' +
      '<button class="ls-go" id="swGo" data-action="swCheck" aria-label="Find wallet"' + (READY(st.phone) && !busy && st.status !== 'named' ? '' : ' disabled') + '>' +
      (busy ? '<span class="spinner xs"></span>' : ic(st.status === 'named' ? 'check' : 'arrowRight')) + '</button></div>' +
      (st.status === 'invalid' ? '<p class="ls-status error">' + ic('alert') + 'Enter a Tanzanian mobile number like 0754 123 678</p>' : '') + '</div>' +
      walletPanel() +
      (resolved ? '' :
        (favs.length ? '<p class="sec-cap">Favourites<button data-action="swAll" data-tab="favourites">All</button></p>' +
          '<div class="fav-strip">' + favs.map((r) => '<button class="fav' + (r.self ? ' fav-me' : '') + '" data-action="swPick" data-id="' + r.id + '"><span class="av">' + A.initials(r.name) + (r.self ? '<i class="me-tag">Me</i>' : '') + '</span><span>' + esc(r.self ? 'My number' : A.firstName(r.name)) + '</span></button>').join('') + '</div>' : '') +
        (recent.length ? '<p class="sec-cap">Recent transfers<button data-action="swAll" data-tab="recent">All</button></p>' +
          '<div class="rec-list">' + recent.map((r) =>
            '<button class="rec-row" data-action="swPick" data-id="' + r.id + '"><span class="av">' + A.initials(r.name) + '</span>' +
            '<span class="rr-txt"><b>' + esc(r.name) + '</b><small>' + esc(provById(r.providerId).name) + ' · ' + A.maskPhone(r.phone) + '</small></span>' +
            '<span class="rr-when">' + (r.favourite ? ic('starFill') : '') + esc(r.last) + '</span></button>').join('') + '</div>' : ''));

    $('#sendWalletFoot').hidden = true;     // no Continue button: a confirmed name moves on by itself

    const input = $('#swPhone');
    input.addEventListener('input', () => {
      const d = normal(input.value);
      st.phone = d;
      if (st.status) { token++; Object.assign(st, { providerId: '', manual: false, status: '', name: '' }); render(); const i = $('#swPhone'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); return; }
      $('#swGo').disabled = !READY(d);
    });
    input.addEventListener('blur', () => { if (st.phone && !st.status) input.value = A.fmtPhone(st.phone); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  }

  function walletPanel() {
    const st = S.sw, prov = provById(st.providerId);
    const provTag = prov ? '<span class="prov" style="background:' + prov.color + '14;color:' + prov.color + '">' + esc(prov.short) + '</span>' : '';
    switch (st.status) {
      case 'detecting': return '<div class="vcard load"><span class="vc-ic"><span class="spinner xs" style="margin:0"></span></span><span class="vc-txt"><b>Finding wallet…</b><span>Checking ' + A.fmtPhone(st.phone) + '</span></span></div>';
      case 'nowallet': return '<div class="vcard err"><span class="vc-ic">' + ic('wallet') + '</span><span class="vc-txt"><b>No wallet found</b><span>We couldn\'t tell which wallet ' + A.fmtPhone(st.phone) + ' uses. Choose it to continue.</span></span>' +
        '<button class="btn btn-primary btn-sm" data-action="swChoose">Choose wallet</button></div>';
      case 'naming': return '<div class="vcard load">' + provTag + '<span class="vc-txt"><b>Checking registered name…</b><span>Asking ' + esc(prov.name) + ' via TIPS</span></span><span class="spinner xs" style="margin:0"></span></div>';
      case 'named': return '<div class="vcard ok"><span class="vc-ic">' + ic('check') + '</span><span class="vc-txt"><b>' + esc(st.name.toUpperCase()) + '</b><span>Registered name (TIPS) · ' + esc(prov.name) + (st.manual ? ' · chosen by you' : '') + '</span></span>' +
        '<button class="btn btn-ghost btn-sm" data-action="swChoose">Change</button></div>';
      case 'notreg': return '<div class="vcard err">' + provTag + '<span class="vc-txt"><b>Not registered on ' + esc(prov.name) + '</b><span>' + A.fmtPhone(st.phone) + ' has no ' + esc(prov.name) + ' wallet. Check the number or choose another wallet.</span></span>' +
        '<button class="btn btn-outline btn-sm" data-action="swChoose">Change</button></div>';
      case 'error': return '<div class="vcard err"><span class="vc-ic">' + ic('alert') + '</span><span class="vc-txt"><b>Couldn\'t check the name</b><span>' + esc(prov.name) + ' did not answer. Please try again.</span></span>' +
        '<button class="btn btn-primary btn-sm" data-action="swRetryName">Try again</button></div>';
    }
    return '';
  }

  /* ---------------------------------------------------------------- detection + TIPS name check (simulated) */
  async function check() {
    const st = S.sw;
    if (!PHONE_RE.test(st.phone)) { st.status = 'invalid'; render(); shake($('#swField')); return; }
    const my = ++token;
    st.status = 'detecting'; st.manual = false; st.providerId = '';
    render();
    await wait(A.DATA.config.lookupDelayMs * 0.6);
    if (my !== token || Router.current() !== 'send-wallet') return;
    const known = S.walletRecipients.find((r) => r.phone === st.phone);
    const prov = known ? provById(known.providerId) : D().providers.find((p) => p.prefixes.indexOf(st.phone.slice(0, 3)) >= 0);
    if (!prov) { st.status = 'nowallet'; log('detect ' + st.phone + ' → no wallet'); vibrate([60, 40, 60]); render(); return; }
    st.providerId = prov.id;
    log('detect ' + st.phone + ' → ' + prov.name);
    nameCheck(my, true);
  }

  async function nameCheck(my, auto) {
    const st = S.sw;
    st.status = 'naming';
    render();
    await wait(A.DATA.config.nameCheckDelayMs);
    if (my !== token || Router.current() !== 'send-wallet') return;
    const last = st.phone.slice(-1);
    nameAttempts[st.phone] = (nameAttempts[st.phone] || 0) + 1;
    if (last === D().notRegisteredEndsWith) { st.status = 'notreg'; vibrate([60, 40, 60]); log('name ' + st.phone + ' → not registered'); render(); return; }
    if (last === D().lookupErrorEndsWith && nameAttempts[st.phone] === 1) { st.status = 'error'; log('name ' + st.phone + ' → lookup failed'); render(); return; }
    const known = S.walletRecipients.find((r) => r.phone === st.phone) || D().contacts.find((c) => c.phone === st.phone);
    const names = D().generatedNames;
    st.name = known ? known.name : names[Number(st.phone.slice(-4)) % names.length];
    st.status = 'named';
    log('name ' + st.phone + ' → ' + st.name);
    vibrate(20);
    render();
    // registered name confirmed (detected or chosen wallet) → straight on to the amount
    if (D().autoAdvance && st.handoff !== 'back') {
      await wait(650);
      if (my !== token || Router.current() !== 'send-wallet' || S.sheets.length) return;
      toAmount();
    }
  }

  /* ---------------------------------------------------------------- amount → review */
  function feeFor(amount) {
    if (String(Math.floor(amount)).slice(-D().feeErrorEndsWith.length) === D().feeErrorEndsWith) return { error: 'The fee service is temporarily unavailable. Try another amount or try again later.' };
    // simulated charge by amount band (from TZS 1,000), like the wallet tariffs customers see every day
    const tiers = D().feeTiers;
    return (tiers.find((t) => amount <= t.upTo) || tiers[tiers.length - 1]).fee;
  }

  function toAmount() {
    const st = S.sw, prov = provById(st.providerId);
    st.handoff = 'back';      // Back from the amount screen must not auto-advance again
    Pay.amount({
      bundleCat: 'TIPS',                                            // fee covered by a transaction bundle (bundles.js)
      title: 'Send to wallet', fromLabel: 'From', fee: feeFor, min: D().minAmount,
      favourite: favOption(S.walletRecipients.find((x) => x.phone === st.phone), A.firstName(st.name)),
      hideFee: true,                          // the fee is shown on Review
      topHtml: () =>
        '<section class="pm-merchant"><span class="pm-avatar" style="background:' + prov.color + '14;color:' + prov.color + '">' + A.initials(st.name) + '</span>' +
        '<div class="pm-txt"><small class="pm-to">To</small><div class="pm-name">' + esc(st.name) + '<span class="vbadge">' + ic('check') + '</span></div>' +
        '<div class="pm-sub">' + esc(prov.name) + ' · ' + A.fmtPhone(st.phone) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="back">Change</button></section>',
      onContinue: (r) => review(r)
    });
  }

  function review(r) {
    const st = S.sw, prov = provById(st.providerId), name = st.name, fn = A.firstName(name), phone = st.phone;
    const known = S.walletRecipients.find((x) => x.phone === phone);
    Pay.review({
      bundleCat: 'TIPS',
      amount: r.amount, currency: 'TZS', fee: r.fee, total: r.total,
      debit: { accountId: r.account.id, amount: r.total },
      to: { name: name, short: prov.name },
      reviewRows: [
        { k: 'To', v: esc(name), sub: esc(prov.name) + ' · ' + A.fmtPhone(phone) },
        { k: 'From', v: esc(A.accLabel(r.account)) },
        { k: 'Speed', v: 'Instant' },
        { k: 'Fee', v: money(r.fee), sub: esc(D().feeNote) },
        { k: 'Total debit', v: money(r.total), cls: 'total' }
      ],
      note: { max: 100 },
      favourite: known && known.favourite
        ? { disabled: true, disabledLabel: fn + ' is in your favourites' }
        : { label: 'Save ' + fn + ' to favourites' },
      pinSub: money(r.total) + ' to ' + name,
      processing: { title: 'Sending…', sub: money(r.amount) + ' to ' + name + ' · ' + prov.name },
      activity: { icon: 'sendMobile', label: 'Send to wallet' },
      notify: { title: 'Money sent', text: money(r.amount) + ' to ' + name + ' (' + prov.name + ')' },
      submit: (t) => String(Math.floor(t.amount)).slice(-D().failAmountEndsWith.length) === D().failAmountEndsWith
        ? { ok: false, title: 'Transfer not completed', text: 'The wallet provider did not respond in time. Your money has not left your account.', status: 'provider timeout', code: 'PROVIDER_TIMEOUT' }
        : { ok: true },
      onSuccess: (t) => {
        let rec = S.walletRecipients.find((x) => x.phone === phone);
        if (!rec) { rec = { id: 'w_' + Date.now(), name: name, phone: phone, providerId: prov.id, favourite: false, last: '' }; S.walletRecipients.unshift(rec); }
        rec.last = 'Today';
        rec.providerId = prov.id;
        if (t.favourite.checked && !rec.favourite) { rec.favourite = true; t.extra.favouriteSaved = name; }
        reset();
      },
      receipt: {
        status: 'Money sent', lead: 'Sent to', title: 'Transfer receipt',
        sections: [{ title: 'Recipient', rows: [['Name', name], ['Wallet', prov.name], ['Phone', A.maskPhone(phone)]] }]
      }
    });
  }

  /* ---------------------------------------------------------------- register */
  function open() {
    reset();
    render();
    Router.open('send-wallet');
  }

  function startWith(phone, providerId) {
    const st = S.sw;
    token++;
    Object.assign(st, { phone: normal(phone), providerId: '', manual: false, status: '', name: '', handoff: false });
    if (Router.current() !== 'send-wallet') Router.set(Router.stack.slice(0, Router.stack.lastIndexOf('send-wallet') + 1), 'none');
    render();
    check();
  }

  A.module({
    screens: {
      'send-wallet': {
        enter: () => {
          // back from the amount ("Change"): keep the number, clear the check so it can be edited and checked again
          if (S.sw.handoff === 'back' && !Router.has('amount')) Object.assign(S.sw, { providerId: '', manual: false, status: '', name: '', handoff: false });
          render();
        }
      }
    },
    actions: {
      swCheck: () => { S.sw.handoff = false; check(); },
      swRetryName: () => nameCheck(++token, false),
      swChoose: () => A.pickSheet({
        id: 'wallets', title: 'Choose wallet', sub: 'Which wallet does ' + A.fmtPhone(S.sw.phone) + ' use?',
        items: D().providers.map((p) => ({ id: p.id, badge: p.short, color: p.color, title: p.name, sub: p.network ? p.network + ' · ' + p.prefixes.join(', ') : 'Any network', sel: p.id === S.sw.providerId })),
        onPick: (it) => { S.sw.providerId = it.id; S.sw.manual = true; log('wallet chosen: ' + it.title); nameCheck(++token, false); }
      }),
      swContacts: () => A.pickSheet({
        id: 'contacts', title: 'Contacts', note: 'Contacts from your phone. People without a number can\'t be selected.',
        search: { placeholder: 'Search name or number', match: (it, q) => it.title.toLowerCase().indexOf(q) > -1 || A.digits(it.sub).indexOf(A.digits(q) || '¤') > -1 },
        items: D().contacts.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c, i) => ({
          id: 'c' + i, avatar: A.initials(c.name), title: c.name, sub: c.phone ? A.fmtPhone(c.phone) : 'No phone number', disabled: !c.phone, phone: c.phone
        })),
        onPick: (it) => { log('contact picked: ' + it.title); startWith(it.phone); }
      }),
      swPick: (el) => { const r = S.walletRecipients.find((x) => x.id === el.dataset.id); startWith(r.phone); },
      swAll: (el) => Recipients.open({
        title: 'Recipients', tab: el.dataset.tab, what: 'wallet', placeholder: 'Search name, wallet or number',
        items: () => S.walletRecipients,
        sub: (r) => (r.self ? 'My number · ' : '') + provById(r.providerId).name + ' · ' + A.maskPhone(r.phone),
        onPick: (r) => startWith(r.phone)
      })
    }
  });
  A.openers.sendWallet = open;
  window.SendWallet = { reset: reset };
})();
