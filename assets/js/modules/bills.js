/* =========================================================================
   Exim Mobile — Pay Bills  (from DashboardBill bills)
   Billers by category → reference number (verified with the arrow, as on the
   Lipa sheet) → amount (bill rules) → Review → mPIN → receipt (LUKU token).
   Quick Links LUKU, GePG and DAWASA open their biller directly; Bundles opens
   the Airtime category.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, wait, money, fmt0, Router, S, openSheet, closeSheet, shake, vibrate } = A;
  const B = () => A.DATA.bills;
  const log = (m) => A.log('[Bills] ' + m);

  const billerById = (id) => B().billers.find((b) => b.id === id);
  const categoryById = (id) => B().categories.find((c) => c.id === id);
  function feeFor(b) {
    if (typeof b.fee === 'number') return b.fee;
    const c = categoryById(b.category);
    return c && typeof c.fee === 'number' ? c.fee : 0;
  }

  /* ---------------------------------------------------------------- list */
  let query = '';
  function matches(b) {
    if (!query) return true;
    const q = query.toLowerCase(), c = categoryById(b.category);
    return b.name.toLowerCase().indexOf(q) > -1 || (c && c.name.toLowerCase().indexOf(q) > -1);
  }
  /** Saved bills: one tap opens the biller with the number filled in and verified. */
  const MAX_FAVS = 4;   // one row of four on the bills list
  function favHtml() {
    const favs = S.billFavs.slice(0, MAX_FAVS).map((key) => {
      const i = key.indexOf(':'), b = billerById(key.slice(0, i)), ref = key.slice(i + 1);
      return b ? { key: key, b: b, ref: ref, nick: (S.billFavNames || {})[key] } : null;
    }).filter((f) => f && (!query || matches(f.b) || (f.nick || '').toLowerCase().indexOf(query.toLowerCase()) > -1));
    if (!favs.length) return '';
    // same tiles as the biller categories: icon, then the favourite's name
    return '<section class="bill-group bill-favs" id="cat-favourites"><h3>' + ic('starFill') + 'Favourites</h3><div class="biller-grid">' +
      favs.map((f) => '<button class="biller" data-action="billFav" data-key="' + esc(f.key) + '" title="' + esc(f.b.name + ' · ' + f.b.refLabel + ' ' + refShown(f.b, { ref: f.ref })) + '">' +
        '<span class="biller-ic">' + ic(Icons.has(f.b.icon) ? f.b.icon : 'bills') + '</span>' + esc(f.nick || f.b.name) + '</button>').join('') + '</div></section>';
  }
  function renderList() {
    let html = favHtml();
    B().categories.forEach((c) => {
      const list = B().billers.filter((b) => b.category === c.id && matches(b));
      if (!list.length) return;
      html += '<section class="bill-group" id="cat-' + c.id + '"><h3>' + ic(c.icon) + esc(c.name) + '</h3><div class="biller-grid">' +
        list.map((b) => '<button class="biller" data-action="openBiller" data-id="' + b.id + '"><span class="biller-ic">' + ic(Icons.has(b.icon) ? b.icon : 'bills') + '</span>' + esc(b.name) + '</button>').join('') +
        '</div></section>';
    });
    $('#billsBody').innerHTML = html || '<div class="empty"><span class="prov">' + ic('search') + '</span><b>No billers found</b>Try another name, or pay any Government bill with its control number under GePG.</div>';
  }

  /* ---------------------------------------------------------------- lookup (simulated API) */
  function normalise(type, ref) {
    ref = String(ref || '').replace(/[\s-]/g, '');
    if (type === 'phone') ref = ref.replace(/^\+/, '');
    if (type === 'investor') ref = ref.toUpperCase();
    return ref;
  }
  const formatOf = (type) => B().formats[type];
  const isComplete = (type, ref) => new RegExp(formatOf(type).pattern).test(normalise(type, ref));

  /** Demo data for numbers that are not in mock-data.json (bills.lookups). */
  function demoRecord(type, ref) {
    const n = parseInt(ref.replace(/\D/g, '').slice(-4), 10) || 0;
    const expiry = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    switch (type) {
      case 'control':
        if (ref.slice(-B().notFoundEndsWith.length) === B().notFoundEndsWith) return null;   // lets testers see "not found"
        return { payer: S.user.fullName, description: 'Bill payment', amount: 10000 + (n % 90) * 1000, option: 'PARTIAL', expiry: expiry };
      case 'meter': return { customer: 'LUKU Customer', address: 'Tanzania', tariff: 'D1 Domestic' };
      case 'smartcard': return { customer: 'Subscriber', package: 'Standard package', amount: 25000 };
      case 'investor': return { customer: 'UTT AMIS Investor', fund: 'Umoja Fund' };
    }
    return {};
  }
  /** Resolves { ok, info } or { ok:false, message }. Real backend: GET /bills/lookup?type=&ref= */
  async function lookup(type, raw) {
    const ref = normalise(type, raw);
    if (!isComplete(type, ref)) return { ok: false, message: formatOf(type).message };
    if (type === 'phone') return { ok: true, info: { ref: ref } };
    await wait(A.DATA.config.lookupDelayMs);
    const rec = (B().lookups[type] && B().lookups[type][ref]) || demoRecord(type, ref);
    if (!rec) return { ok: false, message: type === 'control' ? 'Control number not found, expired or already paid.' : 'We could not find that number.' };
    return { ok: true, info: Object.assign({ ref: ref }, rec) };
  }

  /* ---------------------------------------------------------------- biller screen (Send to Wallet layout)
     reference field with the arrow · this biller's favourites · recent payments to it */
  let token = 0;
  const forBiller = (b) => ({
    favs: S.billFavs.filter((k) => k.indexOf(b.id + ':') === 0).map((k) => ({ key: k, ref: k.slice(b.id.length + 1), nick: (S.billFavNames || {})[k] })),
    recent: (S.billRecent || []).filter((r) => r.biller === b.id)
  });
  function openBiller(id) {
    const b = billerById(id);
    if (!b) return;
    S.biller = b;
    renderBiller();
    if (Router.current() !== 'biller') Router.go('biller');
  }
  function renderBiller() {
    const b = S.biller, c = categoryById(b.category), f = formatOf(b.lookup), mine = forBiller(b);
    const hint = b.lookup === 'phone' ? 'Enter the phone number to top up, then tap the arrow' : 'Enter the ' + b.refLabel.toLowerCase() + ', then tap the arrow to verify it';
    const icon = ic(Icons.has(b.icon) ? b.icon : 'bills');
    $('#billerTitle').innerHTML = esc(b.name) + '<span class="appbar-sub">' + esc(c ? c.name : '') + '</span>';
    $('#billerBody').innerHTML =
      '<div><label class="ls-label" for="billRef">' + esc(b.refLabel) + '</label>' +
      '<div class="ls-field" id="billField">' +
      '<input class="ls-input" id="billRef" type="text" inputmode="' + (b.lookup === 'investor' ? 'text' : b.lookup === 'phone' ? 'tel' : 'numeric') + '" autocomplete="off" enterkeyhint="go" maxlength="' + f.max + '" placeholder="' + esc(f.placeholder) + '"' + (b.lookup === 'investor' ? ' style="text-transform:uppercase"' : '') + '>' +
      '<button class="ls-go" id="billGo" data-action="billGo" aria-label="Verify" disabled>' + ic('arrowRight') + '</button>' +
      '</div><p class="ls-status" id="billStatus" aria-live="polite"></p></div>' +
      (mine.favs.length ? '<p class="sec-cap">Favourites</p><div class="fav-strip">' + mine.favs.map((x) =>
        '<button class="fav" data-action="billFav" data-key="' + esc(x.key) + '"><span class="av bf-av">' + icon + '</span><span>' + esc(x.nick || refShown(b, { ref: x.ref })) + '</span></button>').join('') + '</div>' : '') +
      (mine.recent.length ? '<p class="sec-cap">Recent payments</p><div class="rec-list">' + mine.recent.map((r) =>
        '<button class="rec-row" data-action="billFav" data-key="' + esc(b.id + ':' + r.ref) + '"><span class="av bf-av">' + icon + '</span>' +
        '<span class="rr-txt"><b>' + esc(r.name) + '</b><small>' + esc(b.refLabel) + ' ' + esc(refShown(b, { ref: r.ref })) + '</small></span>' +
        '<span class="rr-when bf-when"><b>' + money(r.amount) + '</b>' + esc(r.when) + '</span></button>').join('') + '</div>' : '') +
      (!mine.favs.length && !mine.recent.length ? '<div class="bf-empty">' + icon + '<span>Your saved and recent ' + esc(b.name) + ' payments will appear here.</span></div>' : '');
    Icons.hydrate($('#screen-biller'));
    const input = $('#billRef');
    setStatus('hint', hint);
    input.addEventListener('input', () => {
      // only the characters the format allows, never more than its length
      input.value = (b.lookup === 'investor' ? input.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : input.value.replace(/\D/g, '')).slice(0, f.max);
      token++;
      setStatus('hint', hint);
      $('#billGo').disabled = !isComplete(b.lookup, input.value);
    });
    input.addEventListener('blur', () => {
      if (input.value.trim() && !isComplete(b.lookup, input.value) && Router.current() === 'biller') setStatus('error', f.message);
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); billGo(b); } });
    setTimeout(() => { if (!input.value) input.focus(); }, 380);
  }

  function setStatus(kind, text) {
    const st = $('#billStatus'), field = $('#billField'), go = $('#billGo');
    if (!st) return;
    st.className = 'ls-status ' + kind;
    st.innerHTML = (kind === 'loading' ? '<span class="spinner xs"></span>' : ic(kind === 'ok' ? 'check' : kind === 'error' ? 'alert' : 'info')) + esc(text);
    field.classList.toggle('error', kind === 'error');
    field.classList.toggle('ok', kind === 'ok');
    field.classList.toggle('busy', kind === 'loading');
    go.innerHTML = kind === 'loading' ? '<span class="spinner xs"></span>' : ic(kind === 'ok' ? 'check' : 'arrowRight');
    go.disabled = kind === 'loading' || kind === 'ok' || !isComplete(S.biller.lookup, $('#billRef').value);
  }

  async function billGo(b) {
    b = b || S.biller;
    const input = $('#billRef');
    if (!input) return;
    if (!isComplete(b.lookup, input.value)) { setStatus('error', formatOf(b.lookup).message); shake($('#billField')); return; }
    const my = ++token;
    if (b.lookup !== 'phone') setStatus('loading', 'Checking ' + b.refLabel.toLowerCase() + ' with ' + b.name + '…');
    const res = await lookup(b.lookup, input.value);
    if (my !== token || Router.current() !== 'biller') return;
    if (!res.ok) { setStatus('error', res.message); shake($('#billField')); vibrate([60, 40, 60]); return; }
    log('lookup ' + b.id + ' ' + res.info.ref + ' → ok');
    if (b.lookup !== 'phone') {
      setStatus('ok', b.lookup === 'control' ? res.info.description : (res.info.customer || 'Verified'));
      await wait(600);
      if (my !== token || Router.current() !== 'biller') return;
    }
    startAmount(b, res.info);
  }

  /* ---------------------------------------------------------------- amount → review */
  function detailRows(b, info) {
    switch (b.lookup) {
      case 'control': return [['Payer', info.payer], ['Bill', info.description], ['Expires', info.expiry ? A.fmtShortDate(info.expiry) : '']];
      case 'meter': return [['Customer', info.customer], ['Location', info.address], ['Tariff', info.tariff]];
      case 'smartcard': return [['Customer', info.customer], ['Package', info.package], ['Package price', info.amount ? money(info.amount) : '']];
      case 'investor': return [['Investor', info.customer], ['Fund', info.fund]];
      case 'phone': return [['Network', b.name]];
    }
    return [];
  }
  const refShown = (b, info) => b.lookup === 'phone' ? A.fmtPhone(info.ref) : b.lookup === 'control' ? A.groupDigits(info.ref) : info.ref;

  /** Bundle category for a biller: government payments are GEPG, other bills UTIL; airtime is not covered. */
  const billCat = (b) => (b.category === 'government' ? 'GEPG' : b.category === 'telecom' ? null : 'UTIL');

  function startAmount(b, info) {
    const c = categoryById(b.category);
    const airtime = b.lookup === 'phone';
    const rows = detailRows(b, info).filter((r) => r[1]);
    // Scan & Pay amount layout: "Enter amount" + chips; the amount due sits in the bill details card
    const due = b.lookup === 'control' ? info.amount : 0;

    Pay.amount({
      bundleCat: billCat(b),                                        // fee covered by a transaction bundle (bundles.js)
      roomy: false,
      hideFee: true,                          // the fee is shown on Review
      title: airtime ? 'Buy airtime' : 'Pay ' + b.name,
      favourite: S.billFavs.indexOf(b.id + ':' + info.ref) >= 0 ? { disabled: true, disabledLabel: b.name + ' ' + refShown(b, info) + ' is in your favourites' } : { label: 'Save ' + b.name + ' ' + refShown(b, info) + ' to favourites' },
      fee: feeFor(b),
      min: b.lookup === 'meter' ? B().meterMinAmount : B().minAmount,
      digits: b.lookup === 'smartcard' && info.amount ? String(info.amount) : b.lookup === 'control' && info.option === 'EXACT' ? String(info.amount) : '',
      topHtml: () =>
        '<section class="lookup-card">' +
        '<div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><span class="pm-avatar" style="background:var(--navy-100);color:var(--navy-800)">' + ic(Icons.has(b.icon) ? b.icon : 'bills') + '</span>' +
        '<div class="pm-txt"><small class="pm-to">To</small><div class="pm-name">' + esc(b.name) + '</div><div class="pm-sub">' + esc(b.refLabel) + ' ' + esc(refShown(b, info)) + '</div></div>' +
        (airtime ? '' : '<span class="lc-badge">' + ic('check') + 'Verified</span>') + '</div>' +
        rows.map((r) => '<div class="rv-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') +
        (due ? '<div class="rv-row due-line"><span>Bill due amount</span><b>' + money(due) + '</b>' +
          (info.option === 'EXACT' ? '<em>Pay in full</em>' : '') + '</div>' : '') +
        '</section>',
      validate: (v) => {
        if (b.lookup !== 'control') return null;
        if (v > info.amount) return 'The amount cannot be more than the bill due amount of ' + money(info.amount) + '.';
        if (info.option === 'EXACT' && v !== info.amount) return 'This bill must be paid in full: ' + money(info.amount) + '.';
        return null;
      },
      onContinue: (r) => {
        const reviewRows = [
          { k: 'To', v: esc(b.name), sub: esc(c ? c.name : '') },
          { k: b.refLabel, v: esc(refShown(b, info)) }
        ].concat(rows.filter((x) => !(airtime && x[0] === 'Network')).map((x) => ({ k: x[0], v: esc(x[1]) })));
        if (b.lookup === 'control') {
          reviewRows.push({ k: 'Bill due amount', v: money(info.amount) });
          if (r.amount < info.amount) reviewRows.push({ k: 'Balance after payment', v: money(info.amount - r.amount) });
        }
        reviewRows.push(
          { k: 'From', v: esc(A.accLabel(r.account)) },
          { k: 'Speed', v: 'Instant' },
          { k: 'Fee', v: money(r.fee), sub: 'Incl. 18% VAT' },
          { k: 'Total debit', v: money(r.total), cls: 'total' });

        const favKey = b.id + ':' + info.ref;
        const sectionRows = [[airtime ? 'Network' : 'Biller', b.name], [b.refLabel, refShown(b, info)]]
          .concat(rows.filter((x) => x[0] !== 'Network' && x[0] !== 'Package price'));
        Pay.review({
          bundleCat: billCat(b),
          kicker: 'You are paying', confirmLabel: 'Confirm and Pay',
          note: { max: 100 },
          favourite: S.billFavs.indexOf(favKey) >= 0
            ? { disabled: true, disabledLabel: b.name + ' ' + refShown(b, info) + ' is in your favourites' }
            : { label: 'Save ' + b.name + ' ' + refShown(b, info) + ' to favourites' },
          onSuccess: (t) => {
            if (t.favourite.checked && S.billFavs.indexOf(favKey) < 0) {
              S.billFavs.unshift(favKey);                       // newest first; the oldest drops off beyond four
              S.billFavs.splice(MAX_FAVS).forEach((k) => { if (S.billFavNames) delete S.billFavNames[k]; });
              t.extra.favouriteSaved = b.name;
            }
            // most recent first, once per number
            S.billRecent = [{ biller: b.id, ref: info.ref, name: info.description || info.customer || info.payer || b.name, amount: t.amount, when: 'Just now' }]
              .concat((S.billRecent || []).filter((r) => !(r.biller === b.id && r.ref === info.ref)));
          },
          amount: r.amount, currency: 'TZS', fee: r.fee, total: r.total,
          debit: { accountId: r.account.id, amount: r.total },
          to: { name: b.name, short: refShown(b, info) },
          failTo: airtime ? 'Network' : 'Biller',
          reviewRows: reviewRows,
          pinSub: money(r.total) + ' to ' + b.name,
          processing: { title: 'Processing payment…', sub: 'Paying ' + money(r.total) + ' to ' + b.name },
          activity: { icon: Icons.has(b.icon) ? b.icon : 'bills', label: airtime ? 'Airtime' : 'Bill payment' },
          notify: { title: airtime ? 'Airtime bought' : 'Bill paid', text: money(r.total) + ' to ' + b.name },
          submit: () => ({ ok: true, extra: b.lookup === 'meter' ? { token: Array.from({ length: 20 }, () => Math.floor(Math.random() * 10)).join('').replace(/(\d{4})(?=\d)/g, '$1 ') } : {} }),
          receipt: {
            status: 'Payment successful', lead: 'Paid to', title: airtime ? 'Airtime receipt' : 'Bill payment receipt',
            sections: [{ title: airtime ? 'Airtime' : 'Bill', rows: sectionRows }]
          }
        });
      }
    });
  }

  /* ---------------------------------------------------------------- register */
  function open(opts) {
    query = '';
    $('#billSearch').value = '';
    renderList();
    if (Router.current() !== 'bills') Router.open('bills');
    if (opts && opts.biller && billerById(opts.biller)) setTimeout(() => openBiller(opts.biller), 380);
    if (opts && opts.category) {
      setTimeout(() => {
        const g = $('#cat-' + opts.category);
        if (!g) return;
        g.scrollIntoView({ behavior: 'smooth', block: 'start' });
        $$('.biller', g).forEach((el) => { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900); });
      }, 420);
    }
  }

  /** A favourite or recent payment: fill the number on the biller screen and verify it straight away. */
  function payFavourite(key) {
    const i = key.indexOf(':'), b = billerById(key.slice(0, i)), ref = key.slice(i + 1);
    if (!b) return;
    if (S.biller !== b || Router.current() !== 'biller') openBiller(b.id);
    setTimeout(() => {
      const input = $('#billRef');
      if (!input) return;
      input.value = ref;
      input.dispatchEvent(new Event('input'));
      billGo(b);
    }, Router.current() === 'biller' ? 60 : 380);
  }

  A.module({
    screens: { biller: { leave: () => { token++; } } },
    actions: {
      openBiller: (el) => openBiller(el.dataset.id),
      billGo: () => billGo(),
      billFav: (el) => payFavourite(el.dataset.key)
    }
  });
  A.openers.bills = open;

  window.Bills = {
    init() {
      $('#billSearch').addEventListener('input', (e) => { query = e.target.value.trim(); renderList(); });
      renderList();
    }
  };
})();
