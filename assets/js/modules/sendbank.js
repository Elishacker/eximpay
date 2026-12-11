/* =========================================================================
   Exim Mobile — Send to Bank  (from SendBank)
   Choose bank → account number → name confirmed by the receiving bank via TIPS
   → amount → Review (note, save to favourites) → mPIN → receipt.
   Favourites strip and recent transfers send in one tap; "All" opens Recipients.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, wait, money, Router, S, shake, vibrate } = A;
  const D = () => A.DATA.sendBank;
  const log = (m) => A.log('[SendBank] ' + m);

  const bankById = (id) => D().banks.find((b) => b.id === id);
  const feeFor = (bankId) => { const b = bankById(bankId); return b && typeof b.fee === 'number' ? b.fee : D().feeTZS; };
  const ACCT_RE = /^[A-Z0-9]{10,20}$/;     // the arrow turns on from 10 characters
  let token = 0;

  /** Favourite switch for the amount screen: a note if already saved, otherwise "Save … to favourites". */
  const favOption = (known, fn) => (known && known.favourite
    ? { disabled: true, disabledLabel: fn + ' is in your favourites' }
    : { label: 'Save ' + fn + ' to favourites' });

  function reset() {
    S.sb = { bankId: '', account: '', status: '', name: '' };
  }

  /* ---------------------------------------------------------------- home */
  function render() {
    const st = S.sb, bank = bankById(st.bankId);
    const favs = S.bankRecipients.filter((r) => r.favourite);
    const recent = S.bankRecipients.filter((r) => r.last);
    const resolved = st.status === 'ok' || st.status === 'err';

    $('#sendBankBody').innerHTML =
      '<button class="pick" data-action="sbBank">' + (bank ? '<span class="prov">' + esc(bank.short) + '</span>' : '<span class="prov">' + ic('bank') + '</span>') +
      '<span class="pick-txt"><small>Bank</small><b class="' + (bank ? '' : 'ph') + '">' + esc(bank ? bank.name : 'Choose bank') + '</b></span>' + ic('chevronDown') + '</button>' +
      '<div><label class="ls-label" for="sbAcct">Account number</label>' +
      '<div class="ls-field ' + (st.status === 'ok' ? 'ok' : st.status === 'err' ? 'error' : st.status === 'load' ? 'busy' : 'idle') + '" id="sbField">' +
      '<input class="ls-input" id="sbAcct" type="text" autocomplete="off" autocapitalize="characters" enterkeyhint="go" maxlength="20" value="' + esc(st.account) + '" style="text-transform:uppercase">' +
      '<button class="ls-go" id="sbGo" data-action="sbVerify" aria-label="Check account name"' + (canVerify() && st.status !== 'load' && st.status !== 'ok' ? '' : ' disabled') + '>' +
      (st.status === 'load' ? '<span class="spinner xs"></span>' : ic(st.status === 'ok' ? 'check' : 'arrowRight')) + '</button></div></div>' +
      vcard() +
      (resolved ? '' :
        (favs.length ? '<p class="sec-cap">Favourites<button data-action="sbAll" data-tab="favourites">All</button></p>' +
          '<div class="fav-strip">' + favs.map((r) => '<button class="fav" data-action="sbPick" data-id="' + r.id + '"><span class="av">' + A.initials(r.name) + '</span><span>' + esc(A.firstName(r.name)) + '</span></button>').join('') + '</div>' : '') +
        (recent.length ? '<p class="sec-cap">Recent transfers<button data-action="sbAll" data-tab="recent">All</button></p>' +
          '<div class="rec-list">' + recent.map((r) =>
            '<button class="rec-row" data-action="sbPick" data-id="' + r.id + '"><span class="av">' + A.initials(r.name) + '</span>' +
            '<span class="rr-txt"><b>' + esc(r.name) + '</b><small>' + esc(bankById(r.bankId).name) + ' · •••• ' + A.last4(r.account) + '</small></span>' +
            '<span class="rr-when">' + (r.favourite ? ic('starFill') : '') + esc(r.last) + '</span></button>').join('') + '</div>' : ''));

    $('#sendBankFoot').hidden = true;     // no Continue button: a confirmed name moves on by itself

    const input = $('#sbAcct');
    input.addEventListener('input', () => {
      const pos = input.selectionStart;
      input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      st.account = input.value;
      if (st.status) { token++; st.status = ''; st.name = ''; render(); const i = $('#sbAcct'); i.focus(); i.setSelectionRange(pos, pos); return; }
      $('#sbGo').disabled = !canVerify();
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
  }
  const canVerify = () => ACCT_RE.test(S.sb.account);

  function vcard() {
    const st = S.sb, bank = bankById(st.bankId);
    if (st.status === 'load') return '<div class="vcard load"><span class="vc-ic"><span class="spinner xs" style="margin:0"></span></span><span class="vc-txt"><b>Checking name…</b><span>Asking ' + esc(bank.name) + ' via TIPS</span></span></div>';
    if (st.status === 'ok') return '<div class="vcard ok"><span class="vc-ic">' + ic('check') + '</span><span class="vc-txt"><b>' + esc(st.name.toUpperCase()) + '</b><span>Name confirmed by ' + esc(bank.name) + '</span></span></div>';
    if (st.status === 'err') return '<div class="vcard err"><span class="vc-ic">' + ic('x') + '</span><span class="vc-txt"><b>Account not found</b><span>' + esc(bank.name) + ' has no account ' + esc(st.account) + '. Check the number and bank, then try again.</span></span></div>';
    return '';
  }

  /** TIPS name enquiry (simulated). */
  async function verify() {
    const st = S.sb;
    if (!canVerify()) { shake($('#sbField')); return; }
    if (!st.bankId) { st.verifyAfterBank = true; A.actions.sbBank(); return; }   // bank picked → the check runs straight away
    const my = ++token;
    st.status = 'load';
    render();
    await wait(A.DATA.config.nameCheckDelayMs);
    if (my !== token || Router.current() !== 'send-bank') return;
    const end = D().notFoundEndsWith;
    if (st.account.slice(-end.length) === end) {
      st.status = 'err';
      log('name check ' + st.bankId + ' ' + st.account + ' → not found');
      vibrate([60, 40, 60]);
    } else {
      const known = D().directory.concat(S.bankRecipients).find((x) => x.bankId === st.bankId && x.account === st.account);
      const names = D().generatedNames;
      st.name = known ? known.name : names[st.account.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % names.length];
      st.status = 'ok';
      log('name check ' + st.bankId + ' ' + st.account + ' → ' + st.name);
      vibrate(20);
    }
    render();
    // name confirmed → straight on to the amount (the customer already consented by tapping the arrow)
    if (st.status === 'ok') {
      await wait(700);
      if (my !== token || Router.current() !== 'send-bank' || S.sheets.length) return;
      toAmount();
    }
  }

  /* ---------------------------------------------------------------- amount → review */
  function toAmount() {
    S.sb.advanced = true;
    const st = S.sb, bank = bankById(st.bankId), fee = feeFor(st.bankId);
    const internal = st.bankId === 'exim';
    Pay.amount({
      bundleCat: 'TIPS',                                            // fee covered by a transaction bundle (bundles.js)
      title: 'Send to bank', fromLabel: 'From', fee: fee, min: D().minAmount,
      favourite: favOption(S.bankRecipients.find((x) => x.bankId === st.bankId && x.account === st.account), A.firstName(st.name)),
      hideFee: true,                          // the fee is shown on Review
      feeLabel: internal ? 'Fee · Exim to Exim' : 'Fee · ' + D().speed,
      topHtml: () =>
        '<section class="pm-merchant"><span class="pm-avatar" style="background:var(--navy-100);color:var(--navy-800)">' + A.initials(st.name) + '</span>' +
        '<div class="pm-txt"><small class="pm-to">To</small><div class="pm-name">' + esc(st.name) + '<span class="vbadge">' + ic('check') + '</span></div>' +
        '<div class="pm-sub">' + esc(bank.name) + ' · ' + esc(st.account) + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="back">Change</button></section>',
      onContinue: (r) => review(r)
    });
  }

  function review(r) {
    const st = S.sb, bank = bankById(st.bankId);
    const known = S.bankRecipients.find((x) => x.bankId === st.bankId && x.account === st.account);
    const name = st.name, fn = A.firstName(name);
    Pay.review({
      bundleCat: 'TIPS',
      amount: r.amount, currency: 'TZS', fee: r.fee, total: r.total,
      debit: { accountId: r.account.id, amount: r.total },
      to: { name: name, short: bank.name },
      reviewRows: [
        { k: 'To', v: esc(name), sub: esc(bank.name) + ' · ' + esc(st.account) },
        { k: 'From', v: esc(A.accLabel(r.account)) },
        { k: 'Speed', v: st.bankId === 'exim' ? 'Instant · Exim to Exim' : esc(D().speed) },
        { k: 'Fee', v: money(r.fee), sub: 'Incl. 18% VAT' },
        { k: 'Total debit', v: money(r.total), cls: 'total' }
      ],
      note: { max: 100 },
      favourite: known && known.favourite
        ? { disabled: true, disabledLabel: fn + ' is in your favourites' }
        : { label: 'Save ' + fn + ' to favourites', checked: false },
      pinSub: money(r.total) + ' to ' + name,
      processing: { title: 'Sending…', sub: money(r.amount) + ' to ' + name + ' · ' + bank.name },
      activity: { icon: 'bank', label: 'Send to bank' },
      notify: { title: 'Money sent', text: money(r.amount) + ' to ' + name + ' (' + bank.name + ')' },
      submit: (t) => t.amount >= D().failAtOrAbove
        ? { ok: false, title: 'Transfer not completed', text: 'The receiving bank did not respond in time. Your money has not left your account.', status: 'receiving bank timeout', code: 'TIPS-504' }
        : { ok: true },
      onSuccess: (t) => {
        let rec = S.bankRecipients.find((x) => x.bankId === st.bankId && x.account === st.account);
        if (!rec) { rec = { id: 'bk_' + Date.now(), name: name, bankId: st.bankId, account: st.account, favourite: false, last: '' }; S.bankRecipients.unshift(rec); }
        rec.last = 'Today';
        if (t.favourite.checked && !rec.favourite) { rec.favourite = true; t.extra.favouriteSaved = name; }
        reset();
      },
      receipt: {
        status: 'Money sent', lead: 'Sent to', title: 'Transfer receipt',
        sections: [{ title: 'Recipient', rows: [['Name', name], ['Bank', bank.name], ['Account', st.account]] }]
      }
    });
  }

  /* ---------------------------------------------------------------- register */
  function open() {
    reset();
    render();
    Router.open('send-bank');
  }

  function pickRecipient(r) {
    S.sb = { bankId: r.bankId, account: r.account, status: 'ok', name: r.name };
    log('recipient picked: ' + r.name);
    if (Router.current() !== 'send-bank') Router.set(Router.stack.slice(0, Router.stack.lastIndexOf('send-bank') + 1), 'none');
    render();
    toAmount();
  }

  A.module({
    screens: {
      'send-bank': {
        enter: () => {
          // back from the amount ("Change"): keep bank + number, clear the confirmation so it can be edited and checked again
          if (S.sb.status === 'ok' && Router.has('amount') === false && S.sb.advanced) { S.sb.status = ''; S.sb.name = ''; S.sb.advanced = false; }
          render();
        }
      }
    },
    actions: {
      sbBank: () => A.pickSheet({
        id: 'banks', title: 'Choose bank',
        search: { placeholder: 'Search banks', match: (it, q) => it.title.toLowerCase().indexOf(q) > -1 },
        items: D().banks.map((b) => ({ id: b.id, badge: b.short, title: b.name, sub: 'Fee ' + money(feeFor(b.id)) + (b.id === 'exim' ? ' · Exim to Exim' : ' · instant via TIPS'), sel: b.id === S.sb.bankId })),
        onPick: (it) => {
          token++;
          S.sb.bankId = it.id;
          if (S.sb.status) { S.sb.status = ''; S.sb.name = ''; }
          render();
          if (S.sb.verifyAfterBank && canVerify()) { S.sb.verifyAfterBank = false; verify(); return; }
          setTimeout(() => { const i = $('#sbAcct'); if (i) i.focus(); }, 340);
        }
      }),
      sbVerify: () => verify(),
      sbPick: (el) => pickRecipient(S.bankRecipients.find((x) => x.id === el.dataset.id)),
      sbAll: (el) => Recipients.open({
        title: 'Recipients', tab: el.dataset.tab, what: 'bank', placeholder: 'Search name, bank or account',
        items: () => S.bankRecipients,
        sub: (r) => bankById(r.bankId).name + ' · •••• ' + A.last4(r.account),
        onPick: pickRecipient
      })
    }
  });
  A.openers.sendBank = open;
  window.SendBank = { reset: reset };
})();
