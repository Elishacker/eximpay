/* =========================================================================
   Exim Mobile — Own Account transfer  (from OwnAccount)
   From / To (your own accounts) → amount in TZS or USD → Review
   (fee + 18% VAT, exchange rate, total debit) → mPIN → receipt.
   Business rules kept from the original pre-confirm:
     two different accounts · both active and enabled for online banking
     minimum TZS 1,000 and maximum TZS 50,000,000 (TZS equivalent)
     amount + fee + VAT must be covered by the debit account
     the transfer currency follows the debit account (the customer can change it)
   Mock outcomes (mock-data.json → ownAccount.scenarios): amount 1,111 → daily
   limit reached · amount 4,444 → banking system timeout.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, money, fmt0, Router, S, shake, keypad } = A;
  const D = () => A.DATA.ownAccount;
  const log = (m) => A.log('[OwnAccount] ' + m);

  const ccyInfo = (code) => A.DATA.currencies.find((c) => c.code === code);
  const rate = (code) => ccyInfo(code).rate;
  const convert = (amt, from, to) => (from === to ? amt : A.r2(amt * rate(from) / rate(to)));
  const fmtRate = (r) => r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  /** The bank's quote, always per 1 USD (accounts are TZS or USD only). */
  const quote = () => '1 USD = ' + fmtRate(rate('USD')) + ' TZS';
  const crossCcy = (p) => !!(p.d && p.c && (p.d.currency !== p.c.currency || S.oa.ccy !== p.d.currency));
  const accName = (a) => a.type + ' ' + a.currency;
  const enabled = (a) => A.isActive(a);

  function reset() {
    const p = A.primaryAcc();
    S.oa = { debit: p ? p.id : '', credit: '', ccy: p ? p.currency : 'TZS', digits: '', remarks: '', err: {} };
  }

  /* ---------------------------------------------------------------- pricing (the original preConfirm) */
  function price() {
    const o = S.oa, d = A.accById(o.debit), c = A.accById(o.credit), amt = Number(o.digits || 0);
    const f = D().fee;
    const fee = convert(f.amount, f.currency, o.ccy);
    const vat = A.r2(fee * f.vatRate);
    return {
      amount: amt, fee: fee, vat: vat, feeTotal: A.r2(fee + vat),
      inTZS: convert(amt, o.ccy, 'TZS'),
      totalDebit: d ? convert(A.r2(amt + fee + vat), o.ccy, d.currency) : 0,
      credited: c ? convert(amt, o.ccy, c.currency) : 0,
      d: d, c: c
    };
  }

  function validate() {
    const o = S.oa, p = price(), L = D().limits, err = {};
    if (!o.debit) err.debit = 'Choose the account to send from';
    if (!o.credit) err.credit = 'Choose the account to send to';
    if (o.debit && o.credit && o.debit === o.credit) err.credit = 'Please choose two different accounts';
    if ((p.d && !enabled(p.d)) || (p.c && !enabled(p.c))) err.credit = 'This account is not enabled for online transfers';
    if (!(p.amount > 0)) err.amount = 'Enter an amount';
    else if (p.inTZS < L.minTZS) err.amount = 'Minimum transfer is ' + money(convert(L.minTZS, 'TZS', o.ccy), o.ccy);
    else if (p.inTZS > L.maxTZS) err.amount = 'Maximum transfer is ' + money(convert(L.maxTZS, 'TZS', o.ccy), o.ccy);
    else if (p.d && p.totalDebit > p.d.balance) err.short = true;          // shown as the Scan & Pay insufficient-balance dialog
    return err;
  }

  /* ---------------------------------------------------------------- screen (Scan & Pay layout) */
  /** One row of the accounts card, drawn like the Scan & Pay "Pay from" row. */
  function accRow(which) {
    const o = S.oa, a = A.accById(o[which]), err = o.err[which];
    return '<button class="from-row" data-action="oaPick" data-which="' + which + '">' +
      '<span class="from-ic">' + (a ? '<b class="ccy-mini">' + esc(a.currency) + '</b>' : ic(which === 'debit' ? 'wallet' : 'ownAccount')) + '</span>' +
      '<span class="from-txt"><small>' + (which === 'debit' ? 'From' : 'To') + '</small>' +
      (a ? '<b>' + esc(accName(a)) + ' •••• ' + A.last4(a.number) + '</b>' : '<b class="ph">Select account</b>') +
      (err ? '<em class="error">' + esc(err) + '</em>' : a ? '<em>Available ' + money(a.balance, a.currency) + '</em>' : '') +
      '</span>' + ic('chevronDown') + '</button>';
  }

  const chipsFor = (ccy) => (ccy === 'TZS' ? A.DATA.config.quickAmounts : [50, 100, 200, 500]);   // standard set; foreign currencies use their own small amounts

  function render() {
    const o = S.oa, p = price(), c = ccyInfo(o.ccy), v = p.amount;
    // cross currency: show what actually leaves one account and lands in the other, at today's rate
    const fx = crossCcy(p)
      ? '<div class="fx-card">' +
        '<div class="fx-line"><span>' + ic('arrowRight') + 'Debited from ' + esc(p.d.name) + '</span><b>' + money(v ? convert(v, o.ccy, p.d.currency) : 0, p.d.currency) + '</b></div>' +
        '<div class="fx-line"><span>' + ic('ownAccount') + 'Credited to ' + esc(p.c.name) + '</span><b>' + money(v ? p.credited : 0, p.c.currency) + '</b></div>' +
        '<p class="fx-rate">' + ic('repeat') + 'Rate ' + quote() + '</p></div>'
      : '';
    $('#ownBody').innerHTML =
      // From and To as two cards with a gap, like Send to Bank
      '<div class="oa-accounts"><section class="pm-from">' + accRow('debit') + '</section><section class="pm-from">' + accRow('credit') + '</section></div>' +
      '<section class="pm-amount">' +
      '<p class="amt-label">Enter amount</p>' +
      '<div class="amount" id="oaAmount"><button class="cur cur-btn" id="oaCcy" data-action="oaCcy" aria-label="Change currency">' + c.code + ic('chevronDown') + '</button>' +
      '<span class="val' + (o.digits ? '' : ' zero') + '">' + Pay.amountText(o.digits) + '</span><span class="caret"></span></div>' +
      (o.err.amount ? '<p class="amt-note error">' + ic('alert') + esc(o.err.amount) + '</p>' : '') +
      fx +
      '<div class="chips">' + chipsFor(o.ccy).map((x) =>
        '<button class="chip' + (x === v && o.digits.indexOf('.') < 0 ? ' on' : '') + '" data-action="oaChip" data-v="' + x + '">' + A.fmt0(x) + '</button>').join('') + '</div>' +
      '</section>' +
      Pay.noteField('oaNote', o.remarks, Pay.favRow({ label: 'Save this transfer to favourites' }, o.fav, 'oaFav'));
    Pay.bindNoteField('oaNote', (val) => { o.remarks = val; });
    $('#ownNext').disabled = !(v > 0);
  }

  function renderFoot() {
    $('#ownFoot').innerHTML =
      '<button class="btn btn-primary btn-block" id="ownNext" data-action="oaNext">Continue</button>' +
      '<button class="kp-toggle" data-action="toggleKeypad" data-target="ownKeypad" aria-label="Hide keypad">' + ic('chevronDown') + '</button><div class="keypad" id="ownKeypad"></div>';
    keypad($('#ownKeypad'), '.', ownKey);
  }

  function ownKey(k) {
    const o = S.oa;
    if (k === 'enter') { next(); return; }
    let d = o.digits;
    if (k === 'del') d = d.slice(0, -1);
    else if (k === '.') { if (d.indexOf('.') >= 0) { shake($('#oaAmount')); return; } d = (d || '0') + '.'; }
    else if (/^\d$/.test(k)) {
      const dot = d.indexOf('.');
      if (dot >= 0 && d.length - dot > 2) { shake($('#oaAmount')); return; }
      d = d === '0' ? k : d + k;
    } else return;
    if (d.split('.')[0].length > 12) { shake($('#oaAmount')); return; }
    o.digits = d;
    o.err.amount = '';
    render();
  }

  /** The transfer currency follows the debit account; a typed amount is cleared so 50,000 TZS never becomes 50,000 USD. */
  function followDebitCurrency() {
    const o = S.oa, a = A.accById(o.debit);
    if (!a || a.currency === o.ccy) return;
    o.ccy = a.currency;
    o.digits = '';
    render();
    const b = $('#oaCcy');
    if (b) b.classList.add('flash');
  }

  function next() {
    const o = S.oa;
    if (S.pinBlocked) { Pay.showBlocked(); return; }
    o.err = validate();
    if (o.err.short) { showInsufficient(); return; }
    if (o.err.debit || o.err.credit || o.err.amount) {
      render();
      shake(o.err.amount ? $('#oaAmount') : $('#ownBody .pm-from'));
      return;
    }
    const p = price();
    log('pre-confirm ok: ' + money(p.amount, o.ccy) + ' ' + p.d.number + ' → ' + p.c.number);
    review(p);
  }

  /** Same dialog as Scan & Pay: amount + fee + VAT is more than the From account holds. */
  function showInsufficient() {
    const p = price(), d = p.d;
    shake($('#oaAmount'));
    const others = S.accounts.filter((a) => enabled(a) && a.id !== d.id && a.id !== S.oa.credit);
    const actions = [];
    if (others.length) actions.push({ label: 'Change account', kind: 'primary', onClick: () => A.actions.oaPick({ dataset: { which: 'debit' } }) });
    actions.push({ label: 'Edit amount', kind: others.length ? 'outline' : 'primary' });
    A.showDialog({
      tone: 'danger', icon: 'wallet', title: 'Insufficient balance',
      html: 'This transfer needs <b>' + money(p.totalDebit, d.currency) + '</b> (incl. fee), but <b>' + esc(A.accLabel(d)) + '</b> has <b>' + money(d.balance, d.currency) + '</b> available.',
      actions: actions
    });
  }

  /* ---------------------------------------------------------------- review → mPIN → result */
  function review(p) {
    const o = S.oa, d = p.d, c = p.c, ccy = o.ccy;
    const cross = crossCcy(p);
    const rows = [
      { k: 'From', v: esc(accName(d)), sub: 'Exim Bank · •••• ' + A.last4(d.number) },   // own transfer: From first, then To
      { k: 'To', v: esc(accName(c)), sub: 'Exim Bank · •••• ' + A.last4(c.number) },
      { k: 'Amount', v: money(p.amount, ccy) }
    ];
    if (cross) {
      rows.push({ k: 'Exchange rate', v: quote() });
      rows.push({ k: 'Credited', v: money(p.credited, c.currency), sub: 'to ' + esc(accName(c)) });
    }
    rows.push({ k: 'Fee', v: money(p.feeTotal, ccy), sub: money(p.fee, ccy) + ' + VAT ' + money(p.vat, ccy) });
    rows.push({ k: 'Total debit', v: money(p.totalDebit, d.currency), cls: 'total' });

    const payRows = [
      ['From', accName(d) + ' · •••• ' + A.last4(d.number)],
      ['To', accName(c) + ' · •••• ' + A.last4(c.number)],
      ['Amount', money(p.amount, ccy)]
    ];
    if (cross) { payRows.push(['Exchange rate', quote()]); payRows.push(['Credited', money(p.credited, c.currency)]); }
    payRows.push(['Fee', money(p.feeTotal, ccy)]);
    payRows.push(['Total debit', money(p.totalDebit, d.currency), 'total']);

    Pay.review({
      amount: p.amount, currency: ccy, fee: p.feeTotal, total: A.r2(p.amount + p.feeTotal),
      debit: { accountId: d.id, amount: p.totalDebit },
      credit: { accountId: c.id, amount: p.credited },
      to: { name: accName(c), short: c.number },
      confirmLabel: 'Confirm and Transfer',
      noteValue: o.remarks.trim(),
      note: { max: D().remarksMax, placeholder: 'Add a note (optional)' },
      favourite: { label: 'Save this transfer to favourites', checked: !!o.fav, fixed: true },
      reviewRows: rows,
      refPrefix: 'MB',
      pinSub: money(p.amount, ccy) + ' to ' + accName(c),
      processing: { title: 'Transferring…', sub: money(p.amount, ccy) + ' to ' + accName(c) },
      activity: { icon: 'ownAccount', label: 'Own account' },
      notify: { title: 'Transfer successful', text: money(p.amount, ccy) + ' to ' + accName(c) + ' •••• ' + A.last4(c.number) },
      submit: (t) => {
        const sc = D().scenarios[String(Math.floor(t.amount))];
        return sc ? { ok: false, title: 'Transfer not completed', text: sc.message, code: sc.code, status: sc.code === 'DAILY_LIMIT' ? 'daily limit reached' : 'bank timeout', retry: sc.code !== 'DAILY_LIMIT' } : { ok: true };
      },
      onSuccess: (t) => {
        if (t.favourite.checked) t.extra.favouriteSaved = 'Transfer';
        reset();
      },
      receipt: { status: 'Transfer successful', lead: 'Transferred to', name: accName(c), title: 'Transfer receipt', sections: [], paymentRows: payRows }
    });
  }

  /* ---------------------------------------------------------------- register */
  function open() {
    reset();
    renderFoot();
    render();
    Router.open('own-account');
  }

  A.module({
    screens: { 'own-account': { enter: () => { if (!S.oa) reset(); if (!$('#ownNext')) renderFoot(); render(); } } },
    actions: {
      oaPick: (el) => {
        const which = el.dataset.which, o = S.oa, other = which === 'debit' ? o.credit : o.debit;
        A.pickSheet({
          id: 'oaAcc', title: which === 'debit' ? 'From' : 'To',
          sub: which === 'debit' ? 'Choose the account to send from' : 'Choose one of your accounts',
          items: S.accounts.filter((a) => a.id !== other).map((a) => ({
            id: a.id, badge: a.currency, title: accName(a), sub: a.number + (enabled(a) ? '' : ' · ' + a.status), right: money(a.balance, a.currency),
            sel: a.id === o[which], disabled: !enabled(a)
          })),
          onPick: (it) => {
            o[which] = it.id;
            o.err = {};
            render();
            if (which === 'debit') followDebitCurrency();
          }
        });
      },
      oaCcy: () => A.pickSheet({
        id: 'oaCcy', title: 'Currency',
        items: A.DATA.currencies.map((c) => ({ id: c.code, badge: c.symbol, title: c.code, sub: c.name, sel: c.code === S.oa.ccy })),
        onPick: (it) => { if (it.id !== S.oa.ccy) { S.oa.ccy = it.id; S.oa.digits = ''; } S.oa.err = {}; render(); }
      }),
      oaFav: () => { S.oa.fav = !S.oa.fav; render(); },
      oaChip: (el) => { S.oa.digits = el.dataset.v; S.oa.err = {}; render(); },
      oaNext: () => next()
    },
    keys: { 'own-account': (k) => ownKey(k) }
  });
  A.openers.ownAccount = open;
  window.OwnAccount = { reset: reset, fmt0: fmt0 };
})();
