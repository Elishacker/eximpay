/* =========================================================================
   Exim Mobile — shared payment flow
   Every money movement (Scan & Pay, Bills, Send to Bank, Send to Wallet,
   Own Account) ends the same way:
      amount → (review) → mPIN / fingerprint → processing → receipt | failure
   This file owns those screens so they look and behave identically.
   The amount screen is the Scan & Pay "Pay merchant" screen made reusable.

   A module describes a payment with a `txn` object:
     amount, currency, fee, total          numbers in the transaction currency
     debit: { accountId, amount }          what leaves the account (its currency)
     credit: { accountId, amount }         optional (own-account transfers)
     to: { name, sub }                     who receives it
     reviewRows: [{ k, v, sub, cls }]      rows on the Review screen
     note: { max, placeholder }            optional note on Review
     favourite: { label, checked, disabled, disabledLabel }
     confirmLabel, pinSub, processing: { title, sub }
     submit(txn) → { ok:true, extra } | { ok:false, code, title, text }
     receipt: { status, lead, name, sections, paymentRows, token }
     onSuccess(txn)                        side effects (favourites, recents…)
     onDone()                              optional: where Done goes (default: Dashboard)
   Exposes window.Pay.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, wait, money, fmt0, fmt2, last4, ringBadge, shake, dRow, Router, S, openSheet, closeSheet, showDialog, toast, keypad, vibrate } = A;
  const cfg = () => A.DATA.config;

  /* =====================================================================
     AMOUNT  (Scan & Pay "Pay merchant" screen, generalised)
     ===================================================================== */
  /**
   * opts: {
   *   title, topHtml(st), belowHtml(st), accounts() → eligible accounts, accountId,
   *   fee(amount, account) → number | { error }, feeLabel, hideFee (fee only on Review), chips, min, minMsg,
   *   max: { value, title, text(tried) }, validate(amount, st) → message | null,
   *   button(amountText) → label, digits, onContinue({ amount, fee, total, account })
   * }
   */
  function amount(opts) {
    const accounts = (opts.accounts || A.tzsAccounts)();
    S.amt = {
      opts: opts,
      digits: opts.digits || '',
      accountId: opts.accountId && accounts.some((a) => a.id === opts.accountId) ? opts.accountId : (accounts.find((a) => a.primary) || accounts[0]).id,
      err: null,
      limitTried: 0,
      note: '',                       // optional description, typed under the amount and shown on Review
      fav: false                      // "save to favourites" switch (off until the customer turns it on)
    };
    $('#amountTitle').textContent = opts.title || 'Enter amount';
    $('#screen-amount').classList.toggle('roomy', opts.roomy !== false);   // Own Account spacing; Bills opts out (taller details card)
    renderAmountBody();
    renderAmountFoot();
    if (Router.current() === 'amount') Router.set(Router.stack, 'none');
    else Router.go('amount');
  }

  const amtValue = () => Number(S.amt.digits || 0);
  const amtAccount = () => A.accById(S.amt.accountId);
  function amtFee() {
    const o = S.amt.opts, v = amtValue();
    if (!o.fee || v <= 0) return { fee: o.fee && typeof o.fee === 'number' ? o.fee : 0 };
    const f = typeof o.fee === 'function' ? o.fee(v, amtAccount()) : o.fee;
    return typeof f === 'object' ? { fee: 0, error: f.error } : { fee: f };
  }
  const amtTotal = () => amtValue() + amtFee().fee;
  const amtShort = () => amtValue() > 0 && amtTotal() > amtAccount().balance;

  /** Formats the typed amount (keeps a trailing "." and the decimals the customer typed). */
  function amountText(d) {
    if (!d) return '0.00';
    const parts = d.split('.');
    return fmt0(Number(parts[0] || 0)) + (parts.length > 1 ? '.' + parts[1] : '');
  }

  function limitNote(tried) {
    const m = S.amt.opts.max;
    return '<div class="amt-limit" role="alert">' + ic('alert') +
      '<div><b>' + esc(m.title || 'Amount above your limit') + '</b>' +
      '<p>' + (m.text ? m.text(tried) : 'TZS ' + fmt0(tried) + ' is more than the TZS ' + fmt0(m.value) + ' allowed.') + '</p></div></div>';
  }

  function renderAmountBody() {
    const st = S.amt, o = st.opts, acc = amtAccount(), v = amtValue(), fee = amtFee();
    let note = '';
    if (st.limitTried) note = limitNote(st.limitTried);
    else if (st.err) note = '<p class="amt-note error">' + ic('alert') + esc(st.err) + '</p>';
    else if (fee.error) note = '<p class="amt-note error">' + ic('alert') + esc(fee.error) + '</p>';
    else if (amtShort()) note = '<p class="amt-note error">' + ic('alert') + 'Insufficient balance</p>';

    // chips: numbers, or { v, label } for a named amount such as "Pay full"
    const list = o.chips || cfg().quickAmounts;      // one standard set of quick amounts on every amount screen
    const chips = st.limitTried || !list.length ? '' : '<div class="chips">' + list.map((c) => {
      const val = typeof c === 'object' ? c.v : c, label = typeof c === 'object' ? c.label : fmt0(c);
      return '<button class="chip' + (val === v && st.digits.indexOf('.') < 0 ? ' on' : '') + '" data-action="amtChip" data-v="' + val + '">' + esc(label) + '</button>';
    }).join('') + '</div>';

    $('#amountBody').innerHTML =
      '<section class="pm-from">' +
      '<button class="from-row" data-action="amtFrom">' +
      '<span class="from-ic">' + ic('wallet') + '</span>' +
      '<span class="from-txt"><small>' + esc(o.fromLabel || 'From') + '</small><b>' + esc(acc.name.replace(/ TZS$/, '')) + ' •••• ' + last4(acc.number) + '</b>' +
      '<em class="' + (amtShort() ? 'error' : '') + '">Available ' + money(acc.balance, acc.currency) + '</em></span>' +
      ic('chevronDown') + '</button>' +
      (o.hideFee ? '' : '<div class="fee-row"><span>' + esc(o.feeLabel || 'Transaction fee') + '</span><b>' + (fee.error ? '—' : (v > 0 || typeof o.fee === 'number' ? (fee.fee ? money(fee.fee) : 'Free') : esc(o.feeHint || 'Shown after you enter the amount'))) + '</b></div>') +
      '</section>' +
      (o.topHtml ? o.topHtml(st) : '') +
      '<section class="pm-amount">' +
      '<p class="amt-label">' + esc(o.amountLabel || 'Enter amount') + '</p>' +
      '<div class="amount" id="amountBox"><span class="cur">TZS</span><span class="val' + (st.digits ? '' : ' zero') + '">' + amountText(st.digits) + '</span><span class="caret"></span></div>' +
      note + coverChip(o.bundleCat, acc) + chips +
      (o.belowHtml ? o.belowHtml(st) : '') +
      '</section>' +
      noteField('amtNote', st.note, o.favourite ? favRow(o.favourite, st.fav, 'amtFav') : '');
    bindNoteField('amtNote', (v) => { st.note = v; });
    updateAmountButton();
  }

  /** Note card under the amount card: its own section, optional (shared with Own Account). */
  const NOTE_MAX = 100;
  function noteField(id, value, extra) {
    return '<section class="note-card"><div class="note-head"><b>Description</b><span>Optional</span></div>' +
      '<label class="note-input">' + ic('edit') +
      '<input id="' + id + '" maxlength="' + NOTE_MAX + '" autocomplete="off" placeholder="What is this payment for?" value="' + esc(value || '') + '">' +
      '<small id="' + id + 'Count">' + (value || '').length + '/' + NOTE_MAX + '</small></label>' + (extra || '') + '</section>';
  }
  /** "Save … to favourites" switch (or a note when the recipient is already a favourite). */
  function favRow(fav, on, action) {
    if (fav.disabled) return '<p class="fav-line saved">' + ic('starFill') + '<span>' + esc(fav.disabledLabel) + '</span></p>';
    return '<button class="fav-line' + (on ? ' on' : '') + '" data-action="' + action + '" role="switch" aria-checked="' + !!on + '">' +
      ic(on ? 'starFill' : 'star') + '<span>' + esc(fav.label) + '</span><span class="switch"><i></i></span></button>';
  }

  function bindNoteField(id, onChange) {
    const input = $('#' + id);
    if (!input) return;
    input.addEventListener('input', () => { onChange(input.value); $('#' + id + 'Count').textContent = input.value.length + '/' + NOTE_MAX; });
  }

  function renderAmountFoot() {
    $('#amountFoot').innerHTML =
      '<button class="btn btn-primary btn-block" id="amountBtn" data-action="amtNow">Continue</button>' +
      '<button class="kp-toggle" data-action="toggleKeypad" data-target="amountKeypad" aria-label="Hide keypad">' + ic('chevronDown') + '</button><div class="keypad" id="amountKeypad"></div>';
    keypad($('#amountKeypad'), '.', amountKey);
    updateAmountButton();
  }

  function updateAmountButton() {
    const b = $('#amountBtn');
    if (!b || !S.amt) return;
    const v = amtValue(), o = S.amt.opts;
    const t = amountText(S.amt.digits.replace(/\.$/, ''));
    b.textContent = o.button ? o.button(v > 0 ? 'TZS ' + t : '') : 'Continue';
    b.disabled = v <= 0;
  }

  function rejectOverLimit(tried) {
    S.amt.limitTried = tried;
    renderAmountBody();
    shake($('#amountBox'));
  }

  /** Amount keypad: whole shillings plus up to 2 decimals (e.g. 12500.50). */
  function amountKey(k) {
    const st = S.amt;
    if (!st) return;
    if (k === 'enter') { amountContinue(); return; }
    let d = st.digits;
    if (k === 'del') d = d.slice(0, -1);
    else if (k === '.') {
      if (d.indexOf('.') >= 0) { shake($('#amountBox')); return; }
      d = (d || '0') + '.';
    } else if (/^\d$/.test(k)) {
      const dot = d.indexOf('.');
      if (dot >= 0 && d.length - dot > 2) { shake($('#amountBox')); return; }   // max 2 decimals
      d = d === '0' ? k : d + k;                                                // no leading zeros
    } else return;
    if (d.split('.')[0].length > 10) { shake($('#amountBox')); return; }
    if (st.opts.max && Number(d) > st.opts.max.value) { rejectOverLimit(Number(d)); return; }   // refuse the keystroke, explain under the amount
    setDigits(d);
  }

  function setDigits(d) {
    S.amt.digits = d;
    S.amt.err = null;
    S.amt.limitTried = 0;
    renderAmountBody();
  }

  function amountContinue() {
    const st = S.amt, o = st.opts;
    const v = amtValue();
    if (v <= 0) return;
    if (S.pinBlocked) { showBlocked(); return; }
    const min = o.min || 0;
    if (v < min) { st.err = o.minMsg || 'Minimum amount is TZS ' + fmt0(min); renderAmountBody(); shake($('#amountBox')); return; }
    if (o.max && v > o.max.value) { rejectOverLimit(v); return; }
    const err = o.validate ? o.validate(v, st) : null;
    if (err) { st.err = err; renderAmountBody(); shake($('#amountBox')); return; }
    const fee = amtFee();
    if (fee.error) { shake($('#amountBox')); toast(fee.error); return; }
    if (amtTotal() > amtAccount().balance) { showInsufficient(); return; }
    o.onContinue({ amount: v, fee: fee.fee, total: amtTotal(), account: amtAccount(), note: st.note.trim(), fav: st.fav });
  }

  function showInsufficient() {
    const acc = amtAccount(), fee = amtFee().fee;
    A.log('insufficient balance: need ' + money(amtTotal()) + ', have ' + money(acc.balance));
    shake($('#amountBox'));
    const others = (S.amt.opts.accounts || A.tzsAccounts)().filter((a) => a.id !== acc.id);
    const actions = [];
    if (others.length) actions.push({ label: 'Change account', kind: 'primary', onClick: openAmountAccounts });
    actions.push({ label: 'Edit amount', kind: others.length ? 'outline' : 'primary' });
    showDialog({
      tone: 'danger', icon: 'wallet', title: 'Insufficient balance',
      html: 'This payment needs <b>' + money(amtTotal()) + '</b>' + (fee ? ' (incl. fee)' : '') + ', but <b>' + esc(A.accLabel(acc)) +
        '</b> has <b>' + money(acc.balance) + '</b> available.',
      actions: actions
    });
  }

  function openAmountAccounts() {
    const st = S.amt;
    const eligible = (st.opts.accounts || A.tzsAccounts)().map((a) => a.id);
    A.pickSheet({
      id: 'account', title: st.opts.fromLabel || 'From',
      items: S.accounts.filter((a) => a.status !== 'CLOSED').map((a) => ({
        id: a.id, icon: 'wallet', title: a.name, right: money(a.balance, a.currency),
        sub: '•••• ' + last4(a.number) + (eligible.indexOf(a.id) >= 0 ? '' : ' · ' + (a.currency !== 'TZS' ? 'TZS accounts only' : 'Not available')),
        sel: a.id === st.accountId, disabled: eligible.indexOf(a.id) < 0
      })),
      onPick: (it) => { st.accountId = it.id; st.err = null; renderAmountBody(); A.log('pay from → ' + A.accLabel(amtAccount())); }
    });
  }

  /* =====================================================================
     REVIEW
     ===================================================================== */
  let TX = null;    // payment in progress

  /* ---------------------------------------------------------------- transaction bundles (bundles.js)
     A payment that names its bundle category (TIPS · UTIL · GEPG) has its fee covered while the
     customer's bundle on that account still has an allowance for it. */
  const bundleCover = (cat, accountId) => (cat && window.Bundles ? Bundles.cover(cat, accountId) : null);
  /** Green chip under the amount: the fee on this payment will be covered. */
  function coverChip(cat, acc) {
    const c = bundleCover(cat, acc && acc.id);
    if (!c || !c.covered) return '';
    return '<p class="bd-feechip">' + ic('check') + 'Fee covered by ' + esc(c.name) + (c.unlimited ? '' : ' · ' + c.left + ' left') + '</p>';
  }
  /** On Review: fee struck through and TZS 0.00, total debit reduced — or, without a bundle, why not. */
  function applyBundle(txn) {
    const cat = txn.bundleCat;
    if (!cat || !(txn.fee > 0)) return;
    const c = bundleCover(cat, txn.debit.accountId), fee = txn.fee, feeRow = txn.reviewRows.find((r) => r.k === 'Fee');
    txn.bundleInfo = c;
    if (!c) return;
    if (!c.covered) {
      const why = c.reason === 'nomore' ? 'No ' + c.short + ' left in ' + c.name : c.reason === 'notincl' ? 'Not included in ' + c.name
        : c.reason === 'used' ? 'Your bundle is used up' : c.reason === 'account' ? c.name + ' is on another account' : '';
      if (feeRow && why) feeRow.sub = (feeRow.sub ? feeRow.sub + '<br>' : '') + esc(why);
      return;
    }
    const oldTotal = money(txn.total, txn.currency);
    txn.fee = 0;
    txn.total = A.r2(txn.total - fee);
    txn.debit.amount = A.r2(txn.debit.amount - fee);
    txn.bundleCover = { cat: cat, name: c.name };
    if (feeRow) {
      feeRow.v = '<s class="bd-strike">' + money(fee, txn.currency) + '</s>' + money(0, txn.currency);
      feeRow.sub = '<span class="bd-ok">Covered by ' + esc(c.name) + (c.unlimited ? '' : ' · ' + (c.left - 1) + ' of ' + c.offered + ' left after this') + '</span>';
    }
    const totRow = txn.reviewRows.find((r) => r.cls === 'total');
    if (totRow) totRow.v = money(txn.total, txn.currency);
    if (txn.pinSub) txn.pinSub = txn.pinSub.replace(oldTotal, money(txn.total, txn.currency));
  }

  function review(txn) {
    applyBundle(txn);
    TX = txn;
    if (txn.noteValue == null) txn.noteValue = S.amt && S.amt.opts ? S.amt.note.trim() : '';   // typed on the amount screen
    // the favourite choice was made on the amount screen (Own Account passes its own with fixed: true)
    if (txn.favourite && !txn.favourite.fixed) txn.favourite.checked = !!(S.amt && S.amt.opts && S.amt.fav);
    renderReview();
    Router.go('review');
  }

  function rvRow(r) {
    return '<div class="rv-row' + (r.cls ? ' ' + r.cls : '') + '"><span>' + esc(r.k) + '</span><b>' + r.v + (r.sub ? '<small>' + r.sub + '</small>' : '') + '</b></div>';
  }

  function renderReview() {
    const t = TX;
    $('#reviewTitle').textContent = t.reviewTitle || 'Review';
    $('#reviewBody').innerHTML =
      '<div class="rv-hero"><p class="rv-kicker">' + esc(t.kicker || 'You are sending') + '</p>' +
      '<p class="rv-total-amt">' + esc(t.currency || 'TZS') + ' ' + fmt2(t.amount) + '</p></div>' +
      '<div class="rv-card">' + reviewRowsWithNote(t).map(rvRow).join('') + '</div>' +
      // no bundle (or it's used up): a skippable hint that bundles cover fees like this one
      (t.bundleInfo && !t.bundleInfo.covered && (t.bundleInfo.reason === 'none' || t.bundleInfo.reason === 'used')
        ? '<button class="bd-nudge" data-action="openBundles"><span class="bd-ic">' + ic('bundles') + '</span><span><b>Skip fees like this one</b><small>Bundles from TZS 1,000 cover transfers and bills</small></span>' + ic('chevronRight') + '</button>' : '');
    $('#reviewFoot').innerHTML = '<button class="btn btn-primary btn-block" data-action="rvConfirm">' + esc(t.confirmLabel || 'Confirm and Send') + '</button>';
  }
  /** Every Review reads From first, then To (whatever order the module listed them in). */
  function fromFirst(list) {
    const rows = list.slice(), f = rows.findIndex((r) => r.k === 'From'), to = rows.findIndex((r) => r.k === 'To');
    if (f > to && to >= 0) rows.splice(to, 0, rows.splice(f, 1)[0]);
    return rows;
  }
  /** The note typed on the amount screen appears as a row just above Total debit. */
  function reviewRowsWithNote(t) {
    const extra = [];
    if (t.noteValue) extra.push({ k: 'Description', v: esc(t.noteValue) });
    if (t.favourite && t.favourite.checked && !t.favourite.disabled) extra.push({ k: 'Favourites', v: 'Will be saved' });
    const rows = fromFirst(t.reviewRows);
    if (!extra.length) return rows;
    const i = rows.findIndex((r) => r.cls === 'total');
    rows.splice(i < 0 ? rows.length : i, 0, ...extra);
    return rows;
  }

  /* =====================================================================
     mPIN (one PIN, one attempt counter for the whole app)
     ===================================================================== */
  let V = null;     // set when the PIN sheet verifies the customer (e.g. Scan to Pay from the lock screen) instead of confirming a payment

  function confirm(txn) {
    if (txn) TX = txn;
    V = null;
    if (S.pinBlocked) { showBlocked(); return; }
    openPinSheet();
  }

  /**
   * Same PIN sheet, used to verify the customer before something that needs it.
   * opts: { title, sub, bioText, onSuccess(method), onBlocked() }
   */
  function verify(opts) {
    V = opts;
    if (S.pinBlocked) { endVerify(false); return; }
    openPinSheet();
  }
  function endVerify(ok, method) {
    const v = V;
    V = null;
    if (!v) return;
    if (ok) v.onSuccess(method);
    else if (v.onBlocked) v.onBlocked();
  }

  function openPinSheet() {
    const c = cfg();
    S.pin = '';
    S.pinBusy = false;
    const left = c.maxPinAttempts - S.pinAttempts;
    openSheet({
      id: 'pin',
      html: '<div class="pin-sheet">' +
        '<h3>' + esc(V ? V.title : 'Confirm with your PIN') + '</h3>' +
        '<p class="pin-sub">' + esc(V ? V.sub : TX.pinSub || money(TX.total, TX.currency) + ' to ' + TX.to.name) + '</p>' +
        '<div class="pin-dots" id="pinDots">' + '<span></span>'.repeat(c.pinLength) + '</div>' +
        '<p class="pin-msg' + (S.pinAttempts ? ' error' : '') + '" id="pinMsg">' +
        (S.pinAttempts ? A.plural(left, 'attempt') + ' remaining' : 'Enter your ' + c.pinLength + '-digit mPIN') + '</p>' +
        '<div class="keypad" id="pinKeypad"></div>' +
        '</div>',
      onMount: (w) => keypad(w.querySelector('#pinKeypad'), 'bio', pinKey)
    });
  }

  function renderPinDots(error) {
    const dots = $('#pinDots');
    if (!dots) return;
    Array.from(dots.children).forEach((d, i) => d.classList.toggle('on', i < S.pin.length));
    dots.classList.toggle('error', !!error);
  }

  function pinKey(k) {
    if (S.pinBusy || k === 'enter' || k === '.') return;
    if (k === 'bio') {
      if (S.user.biometricEnabled) { biometric(); return; }
      // no fingerprint yet: explain, offer to enrol, then come back to this same PIN sheet
      const ctx = V;
      closeSheet('pin', true);
      window.Auth.notEnrolled(() => { if (ctx) verify(ctx); else confirm(); });
      return;
    }
    if (k === 'del') S.pin = S.pin.slice(0, -1);
    else if (/^\d$/.test(k) && S.pin.length < cfg().pinLength) S.pin += k;
    else return;
    renderPinDots();
    if (S.pin.length === cfg().pinLength) verifyPin();
  }

  /** Records a wrong PIN anywhere in the app; returns attempts left. */
  function pinFailed() {
    S.pinAttempts++;
    const left = cfg().maxPinAttempts - S.pinAttempts;
    if (left <= 0) { S.pinBlocked = true; A.log('mPIN blocked'); }
    return left;
  }
  function attemptMeter() {
    const c = cfg();
    return '<div class="attempt-meter">' + Array.from({ length: c.maxPinAttempts }, (_, i) => '<span class="' + (i < S.pinAttempts ? 'used' : '') + '"></span>').join('') + '</div>';
  }

  async function verifyPin() {
    const c = cfg();
    S.pinBusy = true;
    const msg = $('#pinMsg');
    msg.className = 'pin-msg';
    msg.textContent = '';
    A.showLoader('Verifying your mPIN…', '');            // the same EB loader as every transaction step
    await wait(750);
    A.hideLoader();
    if (!$('#sheet-pin')) { S.pinBusy = false; return; }

    if (S.pin === S.user.mpin) {
      A.log('mPIN ok');
      S.pinAttempts = 0;
      S.pinBusy = false;
      closeSheet('pin');
      if (V) endVerify(true, 'mPIN'); else process('mPIN');
      return;
    }

    const left = pinFailed();
    A.log('mPIN wrong (' + S.pinAttempts + '/' + c.maxPinAttempts + ')');
    renderPinDots(true);
    shake($('#pinDots'));
    await wait(500);
    S.pin = '';
    renderPinDots();
    S.pinBusy = false;

    if (left <= 0) {
      closeSheet('pin');
      if (V) endVerify(false); else showBlocked();
      return;
    }
    msg.className = 'pin-msg error';
    msg.textContent = 'Incorrect mPIN · ' + A.plural(left, 'attempt') + ' left';
    showDialog({
      tone: left === 1 ? 'danger' : 'warn', icon: 'alert', title: 'Incorrect mPIN',
      html: 'The mPIN you entered is incorrect. You have <b>' + A.plural(left, 'attempt') + ' remaining</b>. ' +
        (left === 1 ? 'One more incorrect attempt will block your mPIN.' : 'After ' + c.maxPinAttempts + ' incorrect attempts your mPIN will be blocked.'),
      extra: attemptMeter(),
      actions: [{ label: 'Try again', kind: 'primary' }, { label: 'Forgot mPIN?', kind: 'ghost', onClick: () => A.actions.forgotPin() }]
    });
  }

  /** Fingerprint dialog. text: what is being confirmed. Resolves true when recognised, false when cancelled. */
  async function fingerprint(text) {
    // only the scanning ring over the faded screen — no box, no text, no button; tapping outside it cancels (back to the PIN)
    let cancelled = false, finished = false;
    openSheet({
      id: 'bio', kind: 'dialog', dismissible: true,
      onClose: () => { if (!finished) cancelled = true; },
      html: '<div class="bio-ring" id="bioRing" role="img" aria-label="' + esc(String(text).replace(/<[^>]*>/g, '')) + '">' + ic('fingerprint') + '</div>'
    });
    await wait(cfg().biometricDelayMs);
    if (cancelled) return false;
    $('#bioRing').classList.add('done');
    $('#bioRing').innerHTML = ic('check');
    vibrate(30);
    await wait(650);
    if (cancelled) return false;
    finished = true;
    closeSheet('bio');
    return true;
  }

  async function biometric() {
    S.pinBusy = true;
    const ok = await fingerprint(V ? V.bioText : 'Confirm payment of <b>' + money(TX.total, TX.currency) + '</b>');
    S.pinBusy = false;
    if (!ok) return;
    A.log('biometric ok');
    closeSheet('pin');
    S.pinAttempts = 0;
    if (V) endVerify(true, 'Fingerprint'); else process('Fingerprint');
  }

  /* =====================================================================
     PROCESSING + RESULT
     ===================================================================== */
  async function process(method) {
    const t = TX;
    t.ref = A.makeRef(t.refPrefix);
    t.date = new Date();
    t.method = method;
    A.showLoader((t.processing && t.processing.title) || 'Processing payment…', (t.processing && t.processing.sub) || 'Sending ' + money(t.total, t.currency) + ' to ' + t.to.name);
    await wait(cfg().paymentDelayMs);
    A.hideLoader();

    const res = t.submit ? t.submit(t) : { ok: true };
    if (!res.ok) {
      A.log('payment ' + t.ref + ' → ' + (res.code || 'failed'));
      t.failure = res;
      renderFailed();
      vibrate([60, 40, 60]);
      Router.go('failed', 'fade');
      return;
    }
    // money moves only on success
    const d = A.accById(t.debit.accountId);
    d.balance = A.r2(d.balance - t.debit.amount);
    if (t.credit) { const c = A.accById(t.credit.accountId); c.balance = A.r2(c.balance + t.credit.amount); }
    t.extra = res.extra || {};
    S.transactions.unshift({
      title: t.to.name, sub: (t.activity ? t.activity.label : 'Payment') + (t.to.short ? ' · ' + t.to.short : ''),
      amount: t.debit.amount, currency: A.accById(t.debit.accountId).currency, direction: 'out',
      icon: t.activity ? t.activity.icon : 'send', when: 'Just now', ref: t.ref,
      // the account statement (Dashboard → account card) lists it under these accounts
      at: t.date.getTime(), accountId: t.debit.accountId,
      creditAccountId: t.credit ? t.credit.accountId : null, creditAmount: t.credit ? t.credit.amount : 0
    });
    A.addNotification(t.notify ? t.notify.title : 'Payment sent', (t.notify ? t.notify.text : money(t.total, t.currency) + ' to ' + t.to.name) + ' · ' + t.ref);
    if (t.bundleCover && window.Bundles) {
      Bundles.use(t.bundleCover.cat);
      const after = Bundles.cover(t.bundleCover.cat, t.debit.accountId);
      t.bundleCover.note = after.covered ? 'Covered by ' + t.bundleCover.name + (after.unlimited ? '' : ' · ' + after.left + ' left')
        : after.reason === 'used' ? t.bundleCover.name + ' is now used up' : 'Covered by ' + t.bundleCover.name;
    }
    if (t.onSuccess) t.onSuccess(t);
    A.log('payment ' + t.ref + ' → success; ' + A.accLabel(d) + ' balance ' + money(d.balance, d.currency));
    renderSuccess();
    vibrate([30, 60, 30]);
    Router.go('success', 'fade');
  }

  /** Shrinks the receipt card evenly so it always fits above the buttons on short phone screens (no scrolling). */
  function fitReceipt() {
    const body = $('#successBody'), card = body && body.querySelector('.rcpt');
    if (!card || Router.current() !== 'success') return;
    card.style.scale = '';
    card.style.marginBottom = '';
    const cs = getComputedStyle(body);
    const avail = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2;
    const need = card.offsetHeight;
    if (need <= avail || avail <= 0) return;
    const z = Math.max(0.6, avail / need);
    card.style.transformOrigin = 'top center';
    card.style.scale = z.toFixed(4);
    card.style.marginBottom = (-need * (1 - z)).toFixed(1) + 'px';
  }

  /** All receipt rows in display order: party section(s), payment section, reference block. */
  function receiptSections() {
    const t = TX, r = t.receipt, acc = A.accById(t.debit.accountId);
    const pay = r.paymentRows || [
      ['From', acc.name.replace(/ TZS$/, '') + ' · •••• ' + last4(acc.number)],
      ['Amount', money(t.amount, t.currency)],
      ['Fee', (t.bundleCover ? money(0, t.currency) + ' · ' + (t.bundleCover.note || 'Covered by ' + t.bundleCover.name) : t.fee ? money(t.fee, t.currency) : 'Free')],
      ['Total debit', money(t.debit.amount, acc.currency), 'total']
    ];
    const ref = [['Reference', t.ref, 'mono'], ['Date', A.fmtDate(t.date)]];
    if (t.noteValue) ref.push(['Description', t.noteValue]);
    return (r.sections || []).concat([{ title: 'Payment', rows: pay }, { title: '', rows: ref }]);
  }

  /** Success: ring + status, amount, recipient, then Reference · Date · Fee. The receipt image is generated for Share. */
  function renderSuccess() {
    const t = TX, r = t.receipt, token = t.extra.token;
    const first = t.reviewRows && (t.reviewRows.find((x) => x.k === 'To') || t.reviewRows[0]);   // the recipient row
    const row = (k, v) => '<div class="res-row"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
    $('#successBody').innerHTML =
      ringBadge('ok', 'check') +
      '<p class="res-kicker">' + esc(r.status || 'Payment successful') + '</p>' +
      '<p class="res-amt">' + esc(t.currency) + ' ' + fmt2(t.amount) + '</p>' +
      '<p class="res-to">to ' + esc(r.name || t.to.name) + '</p>' +
      (first && first.sub ? '<p class="res-sub">' + first.sub + '</p>' : '') +
      '<div class="res-card">' +
      (token ? row('LUKU token', token) : '') +     // the meter token stays in the details (and on the receipt), no separate box
      row('Reference', t.ref) +
      row('Date', A.fmtDate(t.date)) +
      row('Fee', (t.bundleCover ? money(0, t.currency) + ' · ' + (t.bundleCover.note || 'Covered by ' + t.bundleCover.name) : t.fee ? money(t.fee, t.currency) : 'Free')) +
      (t.noteValue ? row('Description', t.noteValue) : '') +
      '</div>' +
      (t.extra.favouriteSaved ? '<p class="res-fav">' + ic('starFill') + esc(t.extra.favouriteSaved) + ' saved to favourites</p>' : '');
    $('#successFoot').innerHTML =
      '<div class="two"><button class="btn btn-soft" data-action="shareReceipt">Share receipt</button>' +
      '<button class="btn btn-primary" data-action="payDone">Done</button></div>';
  }

  /** Failure: same layout as success — what happened, why, and the payment details. */
  function renderFailed() {
    const t = TX, f = t.failure;
    const row = (k, v, cls) => '<div class="res-row"><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(v) + '</b></div>';
    $('#failedBody').innerHTML =
      ringBadge('bad', 'x') +
      '<h2 class="res-title">' + esc(f.title || 'Payment not completed') + '</h2>' +
      '<p class="res-text">' + esc(f.text || 'Something went wrong. Your money has not left your account.') + '</p>' +
      '<div class="res-card">' +
      row('Amount', money(t.total, t.currency)) +
      row(t.failTo || 'To', t.to.name + (t.to.short ? ' · ' + t.to.short : '')) +
      row('Reference', t.ref) +
      row('Status', 'Failed · ' + (f.status || 'not sent'), 'bad') +
      (f.code ? row('Error code', f.code) : '') +
      '</div>';
    $('#failedFoot').innerHTML =
      (f.retry === false ? '' : '<button class="btn btn-primary btn-block" data-action="retryPayment">Try again</button>') +
      '<div class="two"><button class="btn btn-soft" data-action="support">Contact support</button>' +
      '<button class="btn btn-soft" data-action="home">Back to home</button></div>';
  }

  function showBlocked() {
    const c = cfg(), t = TX;
    const row = (k, v, cls) => '<div class="res-row"><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(v) + '</b></div>';
    $('#blockedBody').innerHTML =
      ringBadge('bad', 'lock') +
      '<h2 class="res-title">mPIN blocked</h2>' +
      '<p class="res-text">You entered an incorrect mPIN ' + c.maxPinAttempts + ' times. For your security, payments are blocked until you reset your mPIN. No money has left your account.</p>' +
      '<div class="attempt-meter">' + '<span class="used"></span>'.repeat(c.maxPinAttempts) + '</div>' +
      '<div class="res-card">' +
      row('Incorrect attempts', c.maxPinAttempts + ' of ' + c.maxPinAttempts) +
      (t ? row('Payment', money(t.total, t.currency) + ' to ' + t.to.name) : '') +
      row('Status', 'Not sent', 'bad') +
      '</div>';
    $('#blockedFoot').innerHTML =
      '<button class="btn btn-primary btn-block" data-action="resetPin">Reset mPIN</button>' +
      '<div class="two"><button class="btn btn-soft" data-action="support">Contact support</button>' +
      '<button class="btn btn-soft" data-action="home">Back to home</button></div>';
    A.closeAllSheets();
    vibrate([60, 40, 60]);
    if (Router.current() !== 'blocked') Router.go('blocked', 'fade');
  }

  /* ---------------------------------------------------------------- share / save receipt */
  /** e.g. Exim-receipt-13102026.pdf (payment date as ddmmyyyy) */
  const receiptFileName = () => {
    const d = TX.date;
    return 'Exim-receipt-' + A.pad(d.getDate()) + A.pad(d.getMonth() + 1) + d.getFullYear() + '.pdf';
  };

  /**
   * The receipt as a one-page PDF: the drawn receipt embedded as a JPEG (DCTDecode), page sized to it.
   * Built here so it works offline / from file:// with no library.
   */
  async function receiptPdf() {
    const cv = await drawReceipt();
    const jpg = atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]);
    const img = new Uint8Array(jpg.length);
    for (let i = 0; i < jpg.length; i++) img[i] = jpg.charCodeAt(i);
    const pw = 360, ph = Math.round(360 * cv.height / cv.width * 100) / 100;      // points
    const content = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    const enc = (str) => { const b = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 255; return b; };
    const parts = [], offsets = [];
    let size = 0;
    const put = (x) => { const b = typeof x === 'string' ? enc(x) : x; parts.push(b); size += b.length; };
    const NL = String.fromCharCode(10);
    put('%PDF-1.4' + NL + '%' + String.fromCharCode(226, 227, 207, 211) + NL);
    const obj = (n, body, stream) => {
      offsets[n] = size;
      put(n + ' 0 obj' + NL + body + NL);
      if (stream) { put('stream' + NL); put(stream); put(NL + 'endstream' + NL); }
      put('endobj' + NL);
    };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.length + ' >>', img);
    obj(5, '<< /Length ' + content.length + ' >>', content);
    obj(6, '<< /Title (Exim Bank receipt ' + TX.ref + ') /Producer (Exim Mobile Banking) >>');
    const xref = size;
    put('xref' + NL + '0 7' + NL + '0000000000 65535 f ' + NL + offsets.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n ' + NL).join(''));
    put('trailer' + NL + '<< /Size 7 /Root 1 0 R /Info 6 0 R >>' + NL + 'startxref' + NL + xref + NL + '%%EOF' + NL);
    return new Blob(parts, { type: 'application/pdf' });
  }

  function openShareSheet() {
    const opt = (action, icon, label, cls) =>
      '<button class="sh-opt" data-action="' + action + '"><span class="sh-ic ' + (cls || '') + '">' + ic(icon) + '</span><span>' + label + '</span></button>';
    openSheet({
      id: 'share',
      html: '<div class="sheet-head"><h3>Share receipt</h3><button data-action="closeSheet" data-id="share">Close</button></div>' +
        '<div class="sh-receipt"><img id="shReceiptImg" alt="Receipt"><span class="spinner"></span></div>' +
        '<div class="sh-preview"><span class="sh-pdf">PDF</span><div><b>' + receiptFileName() + '</b><small>' + money(TX.amount, TX.currency) + ' to ' + esc(TX.receipt.name || TX.to.name) + '</small></div></div>' +
        '<button class="btn btn-primary btn-block sh-save" data-action="saveReceipt">' + ic('download') + 'Save PDF to device</button>' +
        '<p class="sh-label">Share via</p>' +
        '<div class="sh-grid">' +
        // every option sends the PDF file only — never the receipt as text
        opt('sharePdf', 'message', 'WhatsApp', 'wa') +
        opt('sharePdf', 'mail', 'Email', 'em') +
        opt('sharePdf', 'share', 'More apps', 'mo') +
        '</div>',
      // the receipt is generated straight away and previewed here before it is saved or shared
      onMount: (w) => drawReceipt().then((cv) => {
        const img = w.querySelector('#shReceiptImg');
        if (!img) return;
        img.src = cv.toDataURL('image/png');
        img.parentNode.classList.add('ready');
      }).catch(() => {})
    });
  }

  /** Draws the receipt onto a canvas (works offline / from file://) and returns it. */
  async function drawReceipt() {
    const t = TX, r = t.receipt;
    const W = 360, scale = 3;
    const rows = [];
    receiptSections().forEach((s, i) => {
      if (i && !s.title) rows.push(['-']);
      if (s.title) rows.push([s.title.toUpperCase()]);
      s.rows.forEach((x) => rows.push([x[0], String(x[1]), x[2]]));
    });
    const tokenH = t.extra.token ? 70 : 0;
    const H = 330 + tokenH + rows.reduce((h, x) => h + (x.length === 1 ? (x[0] === '-' ? 14 : 26) : 28), 0) + 110;
    const cv = document.createElement('canvas');
    cv.width = W * scale; cv.height = H * scale;
    const g = cv.getContext('2d');
    g.scale(scale, scale);
    try { if (document.fonts) await document.fonts.ready; } catch (e) { /* fonts optional */ }
    const F = (w, s) => w + ' ' + s + 'px Lexend, "Segoe UI", Arial, sans-serif';
    const rr = (x, y, w, h, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad); g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
    const fit = (s, maxW) => { let v = s; while (g.measureText(v).width > maxW && v.length > 4) v = v.slice(0, -1); return v === s ? s : v.slice(0, -1) + '…'; };

    // page + card
    g.fillStyle = '#e7eff4'; g.fillRect(0, 0, W, H);
    g.save(); g.shadowColor = 'rgba(0,46,108,.12)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
    g.fillStyle = '#fff'; rr(14, 14, W - 28, H - 28, 20); g.fill(); g.restore();

    // header: centred logo + navy/gold accent line
    const logo = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = window.EXIM_LOGO || 'assets/img/exim-logo.png'; });
    if (logo) { const lw = 46 * logo.width / logo.height; g.drawImage(logo, (W - lw) / 2, 26, lw, 46); }
    g.fillStyle = '#002e6c'; g.fillRect(14, 86, (W - 28) / 2, 3);                 // brand line: half navy, half gold
    g.fillStyle = '#C9A46A'; g.fillRect(14 + (W - 28) / 2, 86, (W - 28) / 2, 3);

    // ring badge with tick
    const cx = W / 2, cy = 150;
    const ring = (rad, col, lw) => { g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
    // badge: light-blue outer ring, navy ring, navy core with a white tick (the app's standard colours)
    // soft faded gold halo outside, then the light-blue ring and the navy ring
    g.save(); g.shadowColor = 'rgba(201,164,106,.35)'; g.shadowBlur = 10; ring(52, 'rgba(201,164,106,.5)', 1.5); g.restore();
    ring(55, 'rgba(201,164,106,.12)', 3);
    ring(46, '#cfe0ea', 2); ring(36, '#002e6c', 4);
    g.beginPath(); g.arc(cx, cy, 27, 0, Math.PI * 2); g.fillStyle = '#002e6c'; g.fill();
    g.beginPath(); g.moveTo(cx - 10, cy + 1); g.lineTo(cx - 3, cy + 8); g.lineTo(cx + 11, cy - 7);
    g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();

    // status + amount
    g.textAlign = 'center';
    g.fillStyle = '#002e6c'; g.font = F(600, 13); g.fillText(r.status || 'Payment successful', cx, 222);
    const amt = fmt2(t.amount);
    g.font = F(700, 28); const aw = g.measureText(amt).width;
    g.font = F(600, 14); const tw = g.measureText(t.currency + ' ').width;
    const ax = cx - (aw + tw) / 2;
    g.textAlign = 'left'; g.fillStyle = '#002e6c'; g.fillText(t.currency, ax, 256);
    g.font = F(700, 28); g.fillStyle = '#002e6c'; g.fillText(amt, ax + tw, 256);
    g.textAlign = 'center'; g.font = F(400, 12); g.fillStyle = '#4d6d98'; g.fillText(fit((r.lead || 'Paid to') + ' ' + (r.name || t.to.name), W - 60), cx, 280);

    let y = 304;
    if (t.extra.token) {
      g.save(); rr(30, y - 4, W - 60, 58, 12); g.fillStyle = '#e7eff4'; g.fill(); g.setLineDash([5, 4]); g.strokeStyle = '#cfe0ea'; g.lineWidth = 1.5; g.stroke(); g.restore();
      g.fillStyle = '#002e6c'; g.font = F(700, 9.5); g.fillText('L U K U   T O K E N', cx, y + 16);
      g.fillStyle = '#002e6c'; g.font = '700 15px Consolas, "Courier New", monospace'; g.fillText(t.extra.token, cx, y + 40);
      y += tokenH;
    }

    // tear line
    const dash = (yy) => { g.save(); g.setLineDash([5, 4]); g.strokeStyle = '#cfe0ea'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(30, yy); g.lineTo(W - 30, yy); g.stroke(); g.restore();
      g.fillStyle = '#e7eff4'; g.beginPath(); g.arc(14, yy, 9, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(W - 14, yy, 9, 0, Math.PI * 2); g.fill(); };
    dash(y);

    // rows
    y += 26;
    rows.forEach((x) => {
      if (x.length === 1) {
        if (x[0] === '-') { g.fillStyle = '#f3f7fa'; g.fillRect(30, y - 6, W - 60, 1); y += 14; return; }
        g.textAlign = 'left'; g.fillStyle = '#002e6c'; g.font = F(700, 9.5); g.fillText(x[0].split('').join(' '), 32, y + 8); y += 26; return;
      }
      const tot = x[2] === 'total';
      if (tot) { g.fillStyle = '#e7eff4'; rr(24, y - 8, W - 48, 30, 9); g.fill(); }
      g.textAlign = 'left'; g.font = F(tot ? 600 : 400, 12); g.fillStyle = tot ? '#002e6c' : '#4d6d98'; g.fillText(x[0], 32, y + 11);
      g.textAlign = 'right'; g.font = F(tot ? 700 : 600, tot ? 13 : 12); g.fillStyle = tot ? '#002e6c' : '#002e6c'; g.fillText(fit(x[1], W - 170), W - 32, y + 11);
      y += 28;
    });

    dash(y + 4);
    g.textAlign = 'center'; g.font = F(400, 10.5); g.fillStyle = '#4d6d98';
    g.fillText('Please quote the reference number above in all', cx, y + 32);
    g.fillText('communications with Exim Bank.', cx, y + 47);
    g.font = 'italic ' + F(600, 11); g.fillStyle = '#002e6c'; g.fillText('Exim Mobile Banking · Innovation is life', cx, y + 72);
    return cv;
  }

  async function saveReceipt() {
    try {
      const url = URL.createObjectURL(await receiptPdf());
      const a = document.createElement('a');
      a.href = url;
      a.download = receiptFileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      closeSheet('share');
      toast('Receipt saved as PDF');
      A.log('receipt saved: ' + receiptFileName());
    } catch (e) {
      toast('Couldn’t save the receipt on this device');
    }
  }

  /** Hands the PDF to the phone's share sheet (WhatsApp, email, …) — the file only, no message text. */
  async function sharePdf() {
    try {
      const blob = await receiptPdf();
      const file = window.File ? new File([blob], receiptFileName(), { type: 'application/pdf' }) : null;
      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        closeSheet('share');
      } else {
        await saveReceipt();
        toast('Receipt saved as PDF — attach it in WhatsApp or email');
      }
    } catch (e) { /* user cancelled the share sheet */ }
  }


  /* =====================================================================
     REGISTER
     ===================================================================== */
  A.module({
    screens: {
      success: {
        enter: () => {   // re-fit once web fonts and the entrance animation have settled
          setTimeout(fitReceipt, 0);
          setTimeout(fitReceipt, 600);
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitReceipt);
        }
      }
    },
    actions: {
      amtFrom: () => openAmountAccounts(),
      amtChip: (el) => {
        const v = Number(el.dataset.v);
        if (S.amt.opts.max && v > S.amt.opts.max.value) { rejectOverLimit(v); return; }
        setDigits(String(v));
      },
      amtSet: (el) => setDigits(el.dataset.v),
      amtNow: () => amountContinue(),
      toggleKeypad: (el) => {
        const kp = document.getElementById(el.dataset.target);
        const collapsed = kp.classList.toggle('collapsed');
        el.classList.toggle('up', collapsed);
      },
      amtFav: () => { S.amt.fav = !S.amt.fav; renderAmountBody(); },
      rvFav: () => {
        if (!TX.favourite || TX.favourite.disabled) return;
        TX.favourite.checked = !TX.favourite.checked;
        renderReview();
      },
      rvConfirm: () => confirm(),
      retryPayment: () => Router.back(),
      payDone: () => { A.closeAllSheets(); if (TX && TX.onDone) TX.onDone(); else Router.home(); },   // e.g. Cards returns to the Cards screen
      shareReceipt: () => openShareSheet(),
      saveReceipt: () => saveReceipt(),
      sharePdf: () => sharePdf(),
      support: () => showDialog({
        tone: 'info', icon: 'headset', title: 'Customer care',
        html: 'Call <b>' + esc(cfg().supportPhone) + '</b><br>or email <b>' + esc(cfg().supportEmail) + '</b><br>Available 24/7.',
        actions: [{ label: 'Close', kind: 'primary' }]
      })
    },
    keys: {
      amount: (k) => amountKey(k),
      pin: (k) => pinKey(k)
    }
  });

  window.Pay = {
    amount, renderAmountBody, setDigits, amountText,
    review, confirm, verify, showBlocked, noteField, bindNoteField, favRow, fingerprint, pinFailed, attemptMeter, fitReceipt, receiptPdf,
    current: () => TX
  };
})();
