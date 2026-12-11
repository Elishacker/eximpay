/* =========================================================================
   Exim Mobile — Account workspace  (Dashboard → tap an account card)

   Journey
     Dashboard card ─► Account workspace: only the card that was tapped on top,
                        then Transactions | Details tabs + Manage
                        (Home goes back to all the cards)
       Transactions   This month · Last month · Custom range, grouped by day,
                      PDF / Excel statement
       Details        balances (current, minimum, available) + account facts;
                      a loan shows its next instalment, progress and terms
       Manage         bottom sheet: cheques, statements (loan: repayments)
     Dormant account  banner on the workspace (and "Reactivate" on the
                      Dashboard card)
       ─► Review ─► mPIN / fingerprint ─► activating…
            ├─ activated ........ receipt (Done · Share receipt) → workspace, now Active
            └─ branch only ...... "Visit a branch to activate" → workspace; from then on
                                  the banner says to visit a branch (no button)
     Which way it goes is the account's "activation" in the mock data: app | branch.
   Exposes window.Accounts.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, fmt2, last4, money, Router, S, toast, openSheet, closeSheet, wait, ringBadge, vibrate } = A;

  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = A.MONTHS;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------------------------------------------------------------- accounts and loans on the cards */
  /** Every card the customer sees: their accounts (active first, then dormant), then loans. */
  const cards = () => S.accounts.filter((a) => a.status === 'ACTIVE').concat(S.accounts.filter((a) => a.status === 'DORMANT'), S.loans || []);
  const find = (id) => A.accById(id) || (S.loans || []).find((l) => l.id === id);
  const isLoan = (a) => a && a.kind === 'loan';
  const isDormant = (a) => a && a.status === 'DORMANT';
  const title = (a) => a.name + ' ' + a.currency;                     // "Savings Account TZS"
  const shortName = (a) => a.name.replace(/ Account$/, '');            // "Savings"
  const visible = (a) => (S.cardVis[a.id] != null ? S.cardVis[a.id] : !S.balancesHidden);
  const cardAmount = (a) => (isLoan(a) ? a.outstanding : a.balance);
  const groupNo = (n) => String(n).replace(/(\d{4})(?=\d)/g, '$1 ');  // 0011 0632 84
  const maskNo = (n) => n.slice(0, 3) + '*****' + n.slice(-4);         // 001*****3284
  function maskName(name) {
    const w = name.toUpperCase().split(/\s+/);
    return w[0].slice(0, 4) + '*****' + (w.length > 1 ? w[w.length - 1] : '');
  }
  const longDate = (iso) => { const d = new Date(iso + 'T00:00:00'); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  const dueDate = (iso) => { const d = new Date(iso + 'T00:00:00'); return DAY_NAMES[d.getDay()] + ', ' + longDate(iso); };
  const stamp = (d) => pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' / ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());

  /**
   * One card. Dashboard and workspace share it; the workspace puts the label above the amount (its design),
   * the Dashboard puts it in gold under the amount, with a round copy button on the number and a gold edge.
   */
  function cardHtml(a, i, where) {
    const vis = visible(a), ws = where === 'ws';
    const tag = a.primary ? '<span class="tag-primary">PRIMARY</span>'
      : isDormant(a) && !ws && !a.activationRefused ? '<button class="tag-reactivate" data-action="accActivate" data-id="' + a.id + '">Reactivate ' + ic('chevronRight') + '</button>'
      : isDormant(a) ? '<span class="tag-dormant">DORMANT</span>' : '';
    const label = ws ? (isLoan(a) ? 'Outstanding balance' : 'Available balance') : (isLoan(a) ? 'Outstanding Balance' : 'Available Balance');
    const amt = vis ? fmt2(cardAmount(a)) : '••••••';
    const eye = '<button class="acc-eye" data-action="accEye" data-id="' + a.id + '" aria-label="' + (vis ? 'Hide' : 'Show') + ' balance">' + ic(vis ? 'eyeOff' : 'eye') + '</button>';
    const open = ws ? '' : ' data-action="accOpen" data-id="' + a.id + '" role="button" tabindex="0" aria-label="Open ' + esc(title(a)) + '"';
    return '<article class="acc-card' + (i % 2 ? ' alt' : '') + (isDormant(a) ? ' dormant' : '') + (isLoan(a) ? ' loan' : '') + (ws ? ' ws' : ' home') + '"' + open + '>' +
      '<div class="acc-name"><span>' + esc(title(a)) + '</span>' + tag + '</div>' +
      '<div class="acc-no">•••• ' + last4(a.number) + (ws ? '' : ' <button class="acc-copy" data-action="copyAcc" data-id="' + a.id + '" aria-label="Copy account number">' + ic('copy') + '</button>') + '</div>' +
      (ws
        ? '<div class="acc-bal ws-bal"><small>' + label + '</small><span><span class="cur">' + a.currency + '</span> <span class="amt' + (vis ? '' : ' hidden') + '">' + amt + '</span></span>' + eye + '</div>'
        : '<div class="acc-low"><div><div class="acc-bal"><span class="cur">' + a.currency + '</span><span class="amt' + (vis ? '' : ' hidden') + '">' + amt + '</span></div>' +
          '<small class="acc-lbl">' + label + '</small></div>' + eye + '</div>') +
      '</article>';
  }

  /* ---------------------------------------------------------------- statement */
  /** All statement lines of an account (mock history + payments made in this session), newest first. */
  function statement(a) {
    const now = new Date();
    const base = (a.statement || []).map((t) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - t.daysAgo);
      const hm = (t.time || '00:00').split(':');
      d.setHours(Number(hm[0]), Number(hm[1]));
      return { date: d, time: t.time, title: t.title, cat: t.cat, amount: t.amount, dir: t.dir };
    });
    const live = (S.transactions || []).filter((t) => t.at && (t.accountId === a.id || t.creditAccountId === a.id)).map((t) => {
      const d = new Date(t.at), inbound = t.creditAccountId === a.id;
      return { date: d, time: pad(d.getHours()) + ':' + pad(d.getMinutes()), title: t.title, cat: t.sub, amount: inbound ? t.creditAmount : t.amount, dir: inbound ? 'in' : 'out' };
    });
    return live.concat(base).sort((x, y) => y.date - x.date);
  }

  function inRange(d) {
    const w = S.ws, now = new Date();
    if (w.range === 'custom') return d >= w.from && d <= w.to;
    const m = w.range === 'last' ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
    return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
  }
  const rangeName = () => (S.ws.range === 'last' ? 'last month' : S.ws.range === 'custom' ? 'in this range' : 'this month');
  const shortDay = (d) => d.getDate() + ' ' + MONTHS[d.getMonth()];

  function txRow(t) {
    const inb = t.dir === 'in';
    return '<div class="st-row"><span class="st-ic' + (inb ? ' in' : '') + '">' + ic(inb ? 'arrowDownLeft' : 'arrowUpRight') + '</span>' +
      '<span class="st-txt"><b>' + esc(t.title) + '</b><small>' + esc(t.time) + ' · ' + esc(t.cat) + '</small></span>' +
      '<span class="st-amt' + (inb ? ' in' : '') + '">' + (inb ? '+ ' : '− ') + fmt2(t.amount) + '</span></div>';
  }

  function transactionsTab(a) {
    const w = S.ws, list = statement(a).filter((t) => inRange(t.date));
    const chip = (k, label) => '<button class="ws-chip' + (w.range === k ? ' on' : '') + '" data-action="wsRange" data-k="' + k + '">' + label + '</button>';
    let html = '<div class="ws-chips">' + chip('this', 'This month') + chip('last', 'Last month') +
      chip('custom', w.range === 'custom' ? shortDay(w.from) + ' – ' + shortDay(w.to) : 'Custom range') + '</div>';
    if (!list.length) {
      return html + '<div class="ws-empty"><b>No transactions ' + rangeName() + '</b><small>' +
        (a.lastActivity ? 'Last activity: ' + esc(a.lastActivity) + '. ' : '') + 'Try Custom range to see older transactions.</small></div>';
    }
    html += '<div class="ws-count"><span>' + A.plural(list.length, 'transaction') + '</span>' +
      '<button class="ws-dl solid" data-action="wsPdf">' + ic('download') + 'PDF</button>' +
      '<button class="ws-dl" data-action="wsExcel">' + ic('download') + 'Excel</button></div>';
    let day = '';
    list.forEach((t) => {
      const key = DAYS[t.date.getDay()] + ', ' + t.date.getDate() + ' ' + MONTHS[t.date.getMonth()].toUpperCase();
      if (key !== day) { day = key; html += '<p class="st-day">' + key + '</p>'; }
      html += txRow(t);
    });
    return html;
  }

  /* ---------------------------------------------------------------- details */
  const dRow = (k, v, cls) => '<div class="wd-row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
  const numTools = (a) => '<span class="wd-no">' + groupNo(a.number) +
    '<button class="wd-mini" data-action="wsCopy" data-id="' + a.id + '" aria-label="Copy account number">' + ic('copy') + '</button>' +
    '<button class="wd-mini" data-action="wsShare" data-id="' + a.id + '" aria-label="Share account details">' + ic('share') + '</button></span>';

  function detailsTab(a) {
    const vis = visible(a), m = (v) => (vis ? money(v, a.currency) : a.currency + ' ••••••');
    if (isLoan(a)) {
      const rep = A.accById(a.repaymentAccountId);
      return '<div class="ln-next"><span class="ln-ic">' + ic('calendar') + '</span><span><small>NEXT INSTALMENT</small><b>' + m(a.instalment) + '</b>' +
        '<em>Due ' + dueDate(a.nextDue) + '</em></span></div>' +
        '<p class="wd-h">PROGRESS</p>' +
        dRow('Instalments paid', a.paid + ' of ' + a.total) +
        '<div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + a.total + '" aria-valuenow="' + a.paid + '"><i style="width:' + (100 * a.paid / a.total).toFixed(1) + '%"></i></div>' +
        '<p class="wd-h">LOAN</p>' +
        dRow('Loan amount', m(a.amount)) +
        dRow('Interest rate', (a.interestRate != null ? a.interestRate : '[RATE]') + '% p.a.') +
        dRow('Start date', longDate(a.startDate)) +
        dRow('End date', longDate(a.endDate)) +
        dRow('Repayment account', rep ? shortName(rep) + ' •••• ' + last4(rep.number) : '—') +
        dRow('Loan account', numTools(a));
    }
    const min = a.minBalance || 0;
    return '<p class="wd-h">BALANCE</p>' +
      dRow('Current balance', m(a.balance + min)) +
      dRow('Minimum balance', (vis ? '− ' : '') + m(min)) +
      dRow('Available balance', m(a.balance), 'strong') +
      '<p class="wd-note">Uncleared funds, liens and overdraft show here only when the account has them.</p>' +
      '<p class="wd-h">ACCOUNT</p>' +
      dRow('Account number', numTools(a)) +
      dRow('Account name', esc(S.user.fullName.toUpperCase())) +
      dRow('Account type', esc(a.name)) +
      dRow('Currency', a.currency) +
      dRow('Branch', esc(a.branch || '—')) +
      dRow('Status', isDormant(a) ? '<span class="pill warn">Dormant</span>' : '<span class="pill ok">Active</span>');
  }

  /* ---------------------------------------------------------------- workspace */
  function dormantBanner(a) {
    if (!isDormant(a)) return '';
    // the customer learns that an account needs the branch only after trying in the app (Activate · 3b)
    const app = !a.activationRefused;
    return '<section class="ws-dormant"><div class="ws-dormant-top"><span class="ws-dormant-ic">' + ic('alert') + '</span><span><b>This account is dormant</b><small>' +
      (app ? 'Activate it to send money and make payments from this account again.'
        : 'It can’t be activated in the app. Visit any branch with your ID to activate it.') + '</small></span></div>' +
      (app ? '<button class="btn btn-primary btn-block" data-action="accActivate" data-id="' + a.id + '">Activate account</button>' : '') +
      '</section>';
  }

  function renderPanel() {
    const a = find(S.ws.id);
    if (!a) return;
    const w = S.ws, tab = (k, label) => '<button class="ws-tab' + (w.tab === k ? ' on' : '') + '" data-action="wsTab" data-k="' + k + '" role="tab" aria-selected="' + (w.tab === k) + '">' + label + '</button>';
    $('#wsBody').innerHTML = dormantBanner(a) +
      '<section class="ws-panel">' +
      // one row, three equal columns: Transactions · Details · Manage (Manage opens a sheet, so it never takes the underline)
      '<div class="ws-head"><div class="ws-tabs" role="tablist">' + tab('tx', 'Transactions') + tab('details', 'Details') + '</div>' +
      '<button class="ws-tab ws-manage" data-action="wsManage">' + ic('sliders') + 'Manage</button></div>' +
      '<div class="ws-content">' + (w.tab === 'tx' ? transactionsTab(a) : detailsTab(a)) + '</div>' +
      '</section>';
  }

  /** The opened account only: its card, then its own tabs (no other accounts on this screen). */
  function renderCard() {
    const a = find(S.ws.id);
    $('#wsTrack').innerHTML = a ? cardHtml(a, 0, 'ws') : '';
  }

  function renderWorkspace() {
    window.Home.paintHeads();
    renderCard();
    renderPanel();
  }

  function open(id) {
    const a = find(id);
    if (!a) return;
    S.ws = { id: id, tab: isLoan(a) ? 'details' : 'tx', range: 'this', from: null, to: null };
    A.closeAllSheets();
    Router.open('account');
    $('#wsScroll').scrollTop = 0;
  }

  /* ---------------------------------------------------------------- manage */
  const MANAGE = {
    deposit: [
      { title: 'CHEQUES', items: [['certificate', 'Request cheque book'], ['search', 'Check cheque status'], ['ban', 'Stop a cheque'], ['refresh', 'Cancel a stop']] },
      { title: 'STATEMENTS', items: [['download', 'Request a statement'], ['mail', 'Register for e-statements']] }],
    loan: [
      { title: 'REPAYMENTS', items: [['coins', 'Pay an instalment'], ['repay', 'Settle the loan early'], ['wallet', 'Change repayment account']] },
      { title: 'STATEMENTS', items: [['download', 'Loan statement'], ['mail', 'Register for e-statements']] }]
  };
  function manage() {
    const a = find(S.ws.id);
    openSheet({
      id: 'manage',
      html: '<div class="mg-head"><span><h3>Manage account</h3><small>' + esc(title(a)) + ' · •••• ' + last4(a.number) + '</small></span>' +
        '<button class="mg-x" data-action="closeSheet" data-id="manage" aria-label="Close">' + ic('x') + '</button></div>' +
        '<div class="sheet-list">' + MANAGE[isLoan(a) ? 'loan' : 'deposit'].map((g) =>
          '<p class="mg-sec">' + g.title + '</p>' + g.items.map((it) =>
            '<button class="mg-row" data-action="wsManageItem" data-label="' + esc(it[1]) + '"><span class="mg-ic">' + ic(it[0]) + '</span><span>' + esc(it[1]) + '</span>' + ic('chevronRight') + '</button>').join('')).join('') +
        '</div>'
    });
  }

  function customRange() {
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const now = new Date(), from = S.ws.from || new Date(now.getFullYear(), now.getMonth() - 2, 1), to = S.ws.to || now;
    openSheet({
      id: 'range',
      html: '<div class="sheet-head"><h3>Custom range</h3><button data-action="closeSheet" data-id="range">Close</button></div>' +
        '<p class="sheet-sub">Show transactions between two dates (up to 12 months back).</p>' +
        '<div class="rg-fields"><label>From<input type="date" id="rgFrom" value="' + iso(from) + '" max="' + iso(now) + '"></label>' +
        '<label>To<input type="date" id="rgTo" value="' + iso(to) + '" max="' + iso(now) + '"></label></div>' +
        '<p class="rg-err" id="rgErr"></p>' +
        '<button class="btn btn-primary btn-block" data-action="wsRangeApply">Show transactions</button>'
    });
  }
  function applyRange() {
    const f = new Date($('#rgFrom').value + 'T00:00:00'), t = new Date($('#rgTo').value + 'T23:59:59');
    const oldest = new Date(); oldest.setFullYear(oldest.getFullYear() - 1);
    const err = isNaN(f) || isNaN(t) ? 'Choose both dates.' : f > t ? 'The From date must be before the To date.' : f < oldest ? 'Choose a date within the last 12 months.' : '';
    if (err) { $('#rgErr').textContent = err; return; }
    Object.assign(S.ws, { range: 'custom', from: f, to: t });
    closeSheet('range');
    renderPanel();
  }

  /** Excel: the statement as a CSV file (opens in Excel). */
  function excel() {
    const a = find(S.ws.id), list = statement(a).filter((t) => inRange(t.date));
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = [['Date', 'Time', 'Description', 'Type', 'Debit', 'Credit']].concat(list.map((t) => [
      t.date.getFullYear() + '-' + pad(t.date.getMonth() + 1) + '-' + pad(t.date.getDate()), t.time, t.title, t.cat,
      t.dir === 'out' ? t.amount.toFixed(2) : '', t.dir === 'in' ? t.amount.toFixed(2) : '']));
    const csv = '﻿' + [[title(a) + ' ' + a.number], []].concat(rows).map((r) => r.map(q).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = title(a).replace(/\s+/g, '-') + '-statement.csv';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 500);
    toast('Statement downloaded');
  }

  async function shareText(titleText, text, done) {
    try {
      if (navigator.share) { await navigator.share({ title: titleText, text: text }); return; }
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch (e) { if (!e || e.name !== 'AbortError') toast(done); }
  }

  /* ---------------------------------------------------------------- dormant activation */
  let ACT = null;     // { id, ok, ref, date }

  function review(id) {
    const a = find(id);
    if (!a || !isDormant(a)) return;
    ACT = { id: id };
    const name = S.user.fullName;
    $('#arBody').innerHTML =
      '<div class="ar-hero"><p>You are activating</p><h2>' + esc(title(a)) + '</h2></div>' +
      '<div class="rv-card">' +
      '<div class="rv-row"><span>Account</span><b>' + esc(name) + ' •••• ' + last4(a.number) + '<small>Exim Bank</small></b></div>' +
      '<div class="rv-row"><span>Account type</span><b>' + esc(title(a)) + '</b></div>' +
      '<div class="rv-row"><span>Current status</span><b>Dormant</b></div>' +
      '<div class="rv-row ar-after"><span>After activation</span><b>Active</b></div>' +
      '</div>';
    $('#arFoot').innerHTML = '<button class="btn btn-primary btn-block" data-action="accConfirm">Confirm and Activate</button>';
    A.closeAllSheets();
    Router.go('acc-review');
  }

  function confirm() {
    const a = find(ACT.id);
    window.Pay.verify({
      title: 'Confirm with your PIN',
      sub: 'Activate ' + title(a) + ' •••• ' + last4(a.number),
      bioText: 'Activate <b>' + esc(title(a)) + '</b>',
      onSuccess: () => activate(),
      onBlocked: () => window.Pay.showBlocked()
    });
  }

  async function activate() {
    const a = find(ACT.id);
    ACT.ref = A.makeRef('MBA');
    ACT.date = new Date();
    A.showLoader('Activating your account…', title(a) + ' •••• ' + last4(a.number));
    await wait(A.DATA.config.paymentDelayMs);
    A.hideLoader();
    ACT.ok = a.activation === 'app';
    if (ACT.ok) {
      a.status = 'ACTIVE';
      a.online = true;
      delete a.activation;
      A.addNotification('Account activated', title(a) + ' •••• ' + last4(a.number) + ' is active again · ' + ACT.ref);
      A.log('account ' + a.id + ' activated · ' + ACT.ref);
      vibrate([30, 60, 30]);
    } else {
      a.activationRefused = true;
      A.log('account ' + a.id + ' activation refused (branch only) · ' + ACT.ref);
      vibrate([60, 40, 60]);
    }
    renderResult();
    Router.go('acc-result', 'fade');
  }

  function renderResult() {
    const a = find(ACT.id), ok = ACT.ok;
    const row = (k, v, sub) => '<div class="tk-row"><span>' + k + '</span><b>' + esc(v) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</b></div>';
    $('#aresBody').innerHTML =
      '<div class="tk">' +
      '<div class="tk-top">' + ringBadge(ok ? 'ok' : 'bad', ok ? 'check' : 'x') +
      '<p class="tk-lead">' + (ok ? 'Your account has been activated successfully.' : 'We couldn’t activate your account in the app.') + '</p>' +
      '<h2>' + (ok ? esc(title(a)) : 'Visit a branch to activate') + '</h2></div>' +
      '<div class="tk-cut"></div>' +
      '<div class="tk-rows">' +
      row('Account', maskNo(a.number), maskName(S.user.fullName)) +
      (ok ? row('Status', 'Active') : row('Reason', 'This account type can’t be activated in the app')) +
      row('Reference Number', ACT.ref) +
      row('Date / Time', stamp(ACT.date)) +
      '</div>' +
      '<div class="tk-cut"></div>' +
      '<p class="tk-note">' + (ok ? 'Note: Please quote the above reference number in all communications with Exim Bank.'
        : 'Note: Visit any branch with your ID and quote the above reference number.') + '</p>' +
      '</div>';
    $('#aresFoot').innerHTML = '<button class="btn btn-primary btn-block" data-action="accDone">Done</button>' +
      (ok ? '<button class="btn-link" data-action="accShareReceipt">' + ic('share') + 'Share receipt</button>' : '');
  }

  /** Done: back to the account, which now shows as Active (or with the visit-a-branch banner). */
  function done() {
    S.ws = { id: ACT.id, tab: 'tx', range: 'this', from: null, to: null };
    Router.set(['home', 'account'], 'fade');
    $('#wsScroll').scrollTop = 0;
  }

  /* ---------------------------------------------------------------- module */
  A.module({
    screens: {
      account: { enter: renderWorkspace },
      'acc-result': { enter: () => {} }
    },
    actions: {
      accOpen: (el) => open(el.dataset.id),
      accEye: (el) => {
        const a = find(el.dataset.id);
        S.cardVis[a.id] = !visible(a);
        if (Router.current() === 'account') { renderCard(); renderPanel(); } else window.Home.render();
      },
      accActivate: (el) => review(el.dataset.id),
      accConfirm: () => confirm(),
      accDone: () => done(),
      accShareReceipt: () => {
        const a = find(ACT.id);
        shareText('Account activated', 'Exim Bank · Account activated\n' + title(a) + '\nAccount: ' + maskNo(a.number) + '\nStatus: Active\nReference: ' + ACT.ref + '\nDate: ' + stamp(ACT.date), 'Receipt copied');
      },
      wsTab: (el) => { S.ws.tab = el.dataset.k; renderPanel(); },
      wsRange: (el) => {
        if (el.dataset.k === 'custom') { customRange(); return; }
        S.ws.range = el.dataset.k;
        renderPanel();
      },
      wsRangeApply: () => applyRange(),
      wsManage: () => manage(),
      wsManageItem: (el) => {
        const a = find(S.ws.id);
        closeSheet('manage');
        toast(isDormant(a) ? 'Activate this account first' : el.dataset.label + ' – coming soon');
      },
      wsPdf: () => toast('Your PDF statement will be sent to your email'),
      wsExcel: () => excel(),
      wsCopy: (el) => {
        const a = find(el.dataset.id);
        try { navigator.clipboard.writeText(a.number).catch(() => {}); } catch (e) { /* ignore */ }
        toast('Account number copied');
      },
      wsShare: (el) => {
        const a = find(el.dataset.id);
        shareText('My Exim Bank account', 'Bank: Exim Bank Tanzania\nAccount name: ' + S.user.fullName.toUpperCase() + '\nAccount number: ' + a.number + '\nCurrency: ' + a.currency + (a.branch ? '\nBranch: ' + a.branch : ''), 'Account details copied');
      }
    }
  });


  window.Accounts = { cards: cards, find: find, cardHtml: cardHtml, open: open, title: title };
})();
