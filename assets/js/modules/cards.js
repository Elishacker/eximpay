/* =========================================================================
   Exim Mobile — Cards  (from the Card Manage folder)
   Unlock → More → Manage cards: mobile number → SMS code → Cards
   Dashboard → Cards tab: straight to Cards (already signed in)

   Cards: every debit card the customer owns, each linked to one of their accounts
     · card details · Temporary Block switch (block / unblock at any time)
     · More → Activate / Reset PIN (a new card is activated by setting its PIN)
            → Permanent Block (lost, stolen, damaged…) — cannot be undone
   Each request ends on a result page with a reference number.

   From the Cards journey mockup (Mockup/Cards):
     · Credit card: available balance, spent / limit bar (eye to show) → Card payment
       (pay back up to what was spent; "Full amount" chip)
     · Prepaid card: card balance (eye to show) → Top up card
     Both use the shared amount → Review → mPIN → receipt flow; Done returns to Cards.

   MOCKUP ONLY: nothing is sent to a card system; the card PIN is not stored.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, wait, money, Router, S, toast, shake, showDialog, pickSheet } = A;
  const U = () => window.Auth.ui;
  const cfg = () => A.DATA.config;

  /* ---------------------------------------------------------------- helpers */
  // what the customer sees: a temporarily blocked card reads INACTIVE; a new card not yet activated reads NOT ACTIVATED
  const STATUS = { ACTIVE: 'ACTIVE', BLOCKED: 'INACTIVE', INACTIVE: 'NOT ACTIVATED', CLOSED: 'PERMANENTLY BLOCKED' };
  /** 5273750000001381 → 5273 75XX XXXX 1381 */
  const maskCard = (n) => n.slice(0, 4) + ' ' + n.slice(4, 6) + 'XX XXXX ' + n.slice(-4);
  const card = () => S.cards[S.cardIdx] || S.cards[0];
  const account = (c) => A.accById(c.accountId);
  const accountLine = (c) => { const a = account(c); return a ? a.name + ' ' + a.currency + ' •••• ' + A.last4(a.number) : '—'; };
  /** Back to the Cards screen with the forms taken off the history. */
  const backToCards = () => Router.set((S.cardsBase || [Router.root()]).concat('cards'), 'back');   // the history from where Cards was opened
  const stamp = (d) => { const p = (n) => String(n).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };

  function open() {
    S.cardsBase = Router.stack.slice();     // Dashboard, lock screen or Welcome — Back returns there
    S.cardIdx = Math.min(S.cardIdx, S.cards.length - 1);
    if (S.session) { Router.go('cards'); return; }
    S.cv = { phone: '' };
    Router.go('cards-verify');
  }

  /* ================================================================= VERIFY (from the lock screen)
     The number registered with the card, then the SMS code — the same sheet as Open Account. */
  function renderVerify() {
    const ui = U();
    $('#screen-cards-verify').innerHTML =
      '<div class="auth-top"><div class="auth-bar">' + ui.backBtn() + '<span></span></div>' + ui.brandHero + '</div>' +
      '<div class="auth-card"><div class="auth-scroll">' +
      '<h1 class="auth-title">Manage your cards</h1><p class="auth-hint">Enter the mobile number registered with your Exim card.</p>' +
      // same field as the bill reference: the arrow inside the field sends it (no separate button)
      '<label class="ls-label cv-label" for="cvPhone">Mobile number</label>' +
      '<div class="ls-field cv-field" id="cvField"><span class="cv-pre"><span class="cv-flag" aria-hidden="true"></span>+255</span>' +
      '<input class="ls-input" id="cvPhone" type="tel" inputmode="numeric" autocomplete="tel-national" enterkeyhint="go" maxlength="9" placeholder="e.g. 754123678" value="' + esc(S.cv.phone) + '">' +
      '<button class="ls-go" id="cvGo" data-action="cvGo" aria-label="Continue" disabled>' + ic('arrowRight') + '</button></div>' +
      '<p class="ls-status cv-status" id="cvStatus" aria-live="polite"></p></div></div>';
    Icons.hydrate($('#screen-cards-verify'));
    const input = $('#cvPhone');
    input.addEventListener('input', () => {
      input.value = A.digits(input.value).slice(0, 9);
      $('#cvGo').disabled = input.value.length !== 9;
      cvStatus('');
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); verifyGo(); } });
    $('#cvGo').disabled = input.value.length !== 9;
    setTimeout(() => input.focus(), 380);
  }
  function cvStatus(kind, text) {
    const el = $('#cvStatus');
    el.className = 'ls-status cv-status' + (kind ? ' ' + kind : '');
    el.innerHTML = kind === 'error' ? ic('alert') + '<span>' + esc(text) + '</span>' : '';
    $('#cvField').classList.toggle('error', kind === 'error');
  }
  let cvBusy = false;
  async function verifyGo() {
    const phone = A.digits($('#cvPhone').value);
    if (phone.length !== 9 || cvBusy) return;
    S.cv.phone = phone;
    cvBusy = true;
    const go = $('#cvGo');
    go.innerHTML = '<span class="spinner xs"></span>';
    go.disabled = true;
    await wait(700);
    cvBusy = false;
    go.innerHTML = ic('arrowRight');
    go.disabled = false;
    if (phone !== A.digits(S.user.phone).slice(-9)) {
      cvStatus('error', 'This number isn\'t linked to any Exim card.');
      shake($('#cvField'));
      return;
    }
    const ui = U();
    let busy = false;
    A.openSheet({
      id: 'cvOtp', dismissible: false,
      html: '<div class="sheet-head"><h3>Authentication</h3><button data-action="closeSheet" data-id="cvOtp">Cancel</button></div>' +
        '<p class="oa-otp-text">Please enter the confirmation code sent to your mobile number <b>' + ui.maskedPhone('0' + phone) + '</b></p>' + ui.otpHtml(),
      onMount: () => ui.bindOtp(async (complete) => {
        if (!complete || busy) return;
        busy = true;
        const ok = await ui.verifyOtp();
        busy = false;
        if (!ok) return;
        A.closeSheet('cvOtp', true);
        A.log('cards: mobile verified');
        Router.set((S.cardsBase || [Router.root()]).concat('cards'), 'fade');
      }, { seconds: 120, mmss: true }),
      onClose: () => ui.stopResend()
    });
  }

  /* ================================================================= CARDS  (Cards journey mockup layout)
     landscape card carousel · balance (credit / prepaid) · option list · linked account */
  /** 5273750000001381 → 5273 75•• •••• 1381 (as printed on the card face) */
  /** 5162 13XX XXXX 0193 — the first six and last four digits, as printed on the card face. */
  const faceNumber = (n) => n.slice(0, 4) + ' ' + n.slice(4, 6) + 'XX XXXX ' + n.slice(-4);
  const FACE_STATE = { ACTIVE: 'ACTIVE', INACTIVE: 'NOT ACTIVATED', BLOCKED: 'FROZEN', CLOSED: 'BLOCKED' };

  /** The blue mosaic sweeping across the card (squares along a curved band), drawn once as an SVG background (CSS var --cx-mosaic). */
  (function () {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    let sq = '';
    // portrait card 172 × 272: a band of squares falling down the right edge; the rows with the number,
    // expiry and name (y ≈ 110–190) keep their squares to the far right so the printed text stays clear
    for (let k = 0, n = 0; k < 600 && n < 150; k++) {
      const t = rnd(), y = 8 + t * 250, edge = 70 + 60 * Math.sin(t * Math.PI);    // band bulges inwards mid-card
      const x = 172 - rnd() * (180 - edge) * (0.4 + 0.6 * rnd());
      if (y > 105 && y < 195 && x < 152) continue;
      if (y > 215) continue;                                                          // leave the logo row clean
      n++;
      const w = 3 + rnd() * 7, o = (0.15 + rnd() * 0.75).toFixed(2);
      sq +='<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + w.toFixed(1) + '" fill="%23' + (rnd() > 0.35 ? '8fd0ff' : 'ffffff') + '" fill-opacity="' + o + '" transform="rotate(' + (rnd() * 30 - 15).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 172 272" preserveAspectRatio="xMidYMid slice">' + sq + '</svg>';
    document.documentElement.style.setProperty('--cx-mosaic', 'url("data:image/svg+xml;utf8,' + svg.replace(/"/g, "'") + '")');
  })();

  function cardHtml(c, i) {
    return '<article class="cx cx2 d-' + c.design + (c.status === 'BLOCKED' ? ' frozen' : '') + (c.status === 'CLOSED' ? ' closed' : '') + '" data-i="' + i + '" data-action="cardDot">' +
      '<div class="cx2-st">' + FACE_STATE[c.status] + '</div>' +
      '<div class="cx2-num">' + faceNumber(c.number) + '</div>' +
      '<div class="cx2-ex">' + esc(c.expiry) + '</div>' +
      '<div class="cx2-nm">' + esc(c.holder) + '</div>' +
      '<div class="cx2-brand"><span class="cx2-eb">E<i>B</i></span><span class="cx2-wm">EXIM BANK<small>Innovation is life</small></span></div>' +
      '<div class="mc cx2-mc"><i></i><i></i></div>' +
      '<div class="cx-ice"><span>' + ic('lock') + 'Frozen</span></div></article>';
  }

  function renderCards() {
    const c = card(), i = S.cardIdx;
    $('#screen-cards .tabbar').hidden = !S.session;      // from the lock screen there is no session: no Home / Pay bar
    $('#cardsHead').hidden = !S.session;                 // signed in: the Dashboard header (photo, greeting, log out)
    $('#cardsBar').hidden = S.session;                   // from the lock screen: Back + Cards
    if (S.session) window.Home.paintHeads();
    $('#cardsTrack').innerHTML = S.cards.map(cardHtml).join('');
    $('#cardsDots').innerHTML = S.cards.map((_, k) => '<span class="' + (k === i ? 'on' : '') + '" data-action="cardDot" data-i="' + k + '" role="button" aria-label="Card ' + (k + 1) + '"></span>').join('');
    renderDetails();
    const track = $('#cardsTrack');
    requestAnimationFrame(() => { const el = track.children[i]; if (el) track.scrollLeft = el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2; });
    if (!track._bound) {
      track._bound = true;
      let t = null;
      track.addEventListener('scroll', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const mid = track.scrollLeft + track.clientWidth / 2;
          let best = 0, dist = Infinity;
          Array.from(track.children).forEach((el, k) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = k; } });
          if (best !== S.cardIdx) { S.cardIdx = best; $$('#cardsDots span').forEach((s, k) => s.classList.toggle('on', k === best)); renderDetails(); }
        }, 90);
      });
    }
    A.log('cards: ' + S.cards.length + ' cards, showing ' + c.product + ' ' + A.last4(c.number));
  }

  /** Under the card: balance (credit / prepaid), then the options, then the linked account. */
  function renderDetails() {
    const c = card(), frozen = c.status === 'BLOCKED', closed = c.status === 'CLOSED', isNew = c.status === 'INACTIVE';
    const row = (o) => '<button class="cx-rw' + (o.cls ? ' ' + o.cls : '') + '" data-action="' + o.action + '"' + (o.off ? ' disabled' : '') +
      (o.sw !== undefined ? ' role="switch" aria-checked="' + o.sw + '"' : '') + '>' +
      '<span class="cx-ic">' + ic(o.icon) + '</span><span class="cx-m"><b>' + esc(o.title) + '</b><small>' + esc(o.sub) + '</small></span>' +
      (o.sw !== undefined ? '<span class="cd-switch' + (o.sw ? ' on' : '') + '"><i></i></span>' : ic('chevronRight')) + '</button>';
    const rows = [];
    if (isCredit(c)) {
      const owed = spent(c), vis = balVisible(c);
      rows.push(row({ action: 'cardPayBack', icon: 'repay', cls: 'top', title: 'Card payment', off: closed || owed <= 0,
        sub: owed <= 0 ? 'Nothing to pay back' : vis ? 'Pay back ' + money(owed) + ' spent' : 'Pay back what you have spent' }));
    }
    if (isPrepaid(c)) {
      rows.push(row({ action: 'cardTopUp', icon: 'cardPlus', cls: 'top', title: 'Top up card', off: c.status !== 'ACTIVE',
        sub: frozen ? 'Unfreeze the card to top up' : 'Add money from your account' }));
    }
    rows.push(row({ action: 'cardTempBlock', icon: 'snow', cls: frozen ? 'on' : '', title: 'Temporary block', sw: frozen, off: isNew || closed,
      sub: frozen ? 'Payments are paused' : 'Pause for now, undo anytime' }));
    rows.push(row({ action: 'cardPin', icon: 'key', cls: isNew ? 'hl' : '', title: 'Activate / Reset PIN', off: closed,
      sub: isNew ? 'Set a card PIN to start using it' : 'Choose a new 4-digit PIN' }));
    rows.push(row({ action: 'cardBlock', icon: 'ban', cls: 'danger', title: 'Permanent Block', off: closed,
      sub: closed ? 'This card is permanently blocked' : 'Permanently, if lost or stolen' }));
    // every card: its status (Active · Not active · Frozen · Blocked); credit and prepaid cards add their balance; then the options
    $('#cardDetails').innerHTML = '<section class="cs-panel"><span>Card status:</span>' + statusChip(c) + '</section>' +
      (isCredit(c) || isPrepaid(c) ? balancePanel(c, '') : '') +
      '<div class="cx-rows">' + rows.join('') + '</div>';
    Icons.hydrate($('#cardDetails'));
  }

  /* ================================================================= CREDIT · PREPAID  (Cards journey mockup) */
  const isCredit = (c) => c.type === 'CREDIT CARD';
  const isPrepaid = (c) => c.type === 'PREPAID CARD';
  const spent = (c) => A.r2(c.limit - c.available);
  const balVisible = (c) => S.cardVis[c.id] != null ? S.cardVis[c.id] : !S.balancesHidden;   // same eye rule as the Dashboard accounts

  /** Balance just under the card (credit / prepaid), hidden until the eye is tapped as on Home; the credit card adds spent / limit and a bar along the bottom. */
  function statusChip(c) {
    const st = { ACTIVE: ['ok', 'Active'], INACTIVE: ['warn', 'Not active'], BLOCKED: ['cold', 'Frozen'], CLOSED: ['bad', 'Blocked'] }[c.status];
    return '<span class="cx-state ' + st[0] + '"><i></i>' + st[1] + '</span>';
  }
  /**
   * The same balance box for every card: credit → available credit, prepaid → card balance, debit → the linked account's balance.
   * Hidden until the eye is tapped (as on Home). Frozen / blocked: the amount can be seen but not used.
   * Not active: nothing to show yet — the eye is disabled until the card is activated.
   */
  function balancePanel(c, chip) {
    const acc = account(c), isNew = c.status === 'INACTIVE';
    const cur = isCredit(c) || isPrepaid(c) ? c.currency : (acc ? acc.currency : c.currency);
    const amount = isCredit(c) ? c.available : isPrepaid(c) ? c.balance : (acc ? acc.balance : 0);
    const vis = !isNew && balVisible(c);
    let extra = '';
    if (isCredit(c) && vis) {
      const owed = spent(c);
      extra = '<div class="cb-leg"><span><i class="u"></i>Spent ' + money(owed) + '</span><span>Limit ' + money(c.limit) + '</span></div>' +
        '<div class="cb-qbar"><i style="width:' + Math.round(owed / c.limit * 100) + '%"></i></div>';
    }
    const note = isNew ? 'Available once the card is activated'
      : c.status === 'BLOCKED' ? 'Can’t be used while the card is frozen'
      : c.status === 'CLOSED' ? 'Can’t be used — this card is blocked'
      : (!isCredit(c) && !isPrepaid(c) && acc ? 'From ' + acc.name + ' •••• ' + A.last4(acc.number) : '');
    return '<section class="cb-panel' + (isNew ? ' off' : '') + (c.status === 'BLOCKED' || c.status === 'CLOSED' ? ' locked' : '') + '">' +
      '<div class="cb-top"><small>Available balance</small>' + (chip || '') +
      '<button class="cb-eye" data-action="cardBal" aria-label="' + (vis ? 'Hide balance' : 'Show balance') + '" aria-pressed="' + vis + '"' + (isNew ? ' disabled' : '') + '>' + ic(vis ? 'eyeOff' : 'eye') + '</button></div>' +
      '<b class="cb-amt' + (vis ? '' : ' hidden') + '">' + (vis ? esc(money(amount, cur)) : cur + ' • • • • • •') + '</b>' +
      (note && !extra ? '<p class="cb-note">' + (isNew || c.status !== 'ACTIVE' ? ic('lock') : '') + esc(note) + '</p>' : '') + extra + '</section>';
  }

  /** The card shown as the "To" of the amount screen, like the recipient in Send to Bank. */
  function toCardHtml(c, sub) {
    return '<section class="pm-merchant"><span class="pm-avatar cb-avatar">' + ic('cards') + '</span>' +
      '<div class="pm-txt"><small class="pm-to">To</small><div class="pm-name">' + esc(isCredit(c) ? 'Credit card' : 'Prepaid card') + ' •••• ' + A.last4(c.number) + '</div>' +
      '<div class="pm-sub">' + sub + '</div></div></section>';
  }

  /** Credit card: pay back what was spent (never more), from a TZS account. */
  function payBack() {
    const c = card(), owed = spent(c);
    if (!isCredit(c) || c.status === 'CLOSED' || owed <= 0) return;
    Pay.amount({
      title: 'Card payment', fromLabel: 'From', fee: 0, hideFee: true,
      chips: [{ v: owed, label: 'Full amount' }, 10000, 20000, 50000].filter((v) => typeof v === 'object' || v < owed),
      topHtml: () => toCardHtml(c, 'Amount spent ' + esc(money(owed))),
      validate: (v) => v > owed ? 'You can pay up to ' + money(owed) : null,
      onContinue: (r) => cardReview(c, r, true)
    });
  }

  /** Prepaid card: add money from a TZS account. */
  function topUp() {
    const c = card();
    if (!isPrepaid(c) || c.status !== 'ACTIVE') return;
    Pay.amount({
      title: 'Top up card', fromLabel: 'From', fee: 0, hideFee: true,
      topHtml: () => toCardHtml(c, 'Card balance ' + esc(money(c.balance))),
      onContinue: (r) => cardReview(c, r, false)
    });
  }

  function cardReview(c, r, credit) {
    const name = (credit ? 'Credit card' : 'Prepaid card') + ' •••• ' + A.last4(c.number);
    const rows = [
      { k: 'From', v: esc(A.accLabel(r.account)) },
      { k: 'To', v: esc(name), sub: esc(c.product) }
    ];
    if (credit) {
      rows.push({ k: 'New available balance', v: money(A.r2(c.available + r.amount)), sub: 'Credit limit ' + money(c.limit) });
      rows.push({ k: 'Still to pay back', v: money(A.r2(spent(c) - r.amount)) });
    } else rows.push({ k: 'New card balance', v: money(A.r2(c.balance + r.amount)) });
    rows.push({ k: 'Fee', v: 'Free' });
    rows.push({ k: 'Total debit', v: money(r.total), cls: 'total' });
    Pay.review({
      amount: r.amount, currency: 'TZS', fee: 0, total: r.total,
      debit: { accountId: r.account.id, amount: r.total },
      to: { name: name, short: c.product },
      kicker: credit ? 'You are paying back' : 'You are topping up',
      confirmLabel: credit ? 'Confirm and Pay' : 'Confirm and Top up',
      reviewRows: rows,
      refPrefix: 'IBA',
      pinSub: money(r.total) + ' to card •••• ' + A.last4(c.number),
      processing: { title: credit ? 'Paying your card…' : 'Topping up your card…', sub: money(r.amount) + ' to ' + name },
      activity: { icon: 'cards', label: credit ? 'Card payment' : 'Card top up' },
      notify: { title: credit ? 'Card payment made' : 'Card topped up', text: money(r.amount) + ' to ' + name },
      onSuccess: () => {
        if (credit) c.available = A.r2(c.available + r.amount);
        else c.balance = A.r2(c.balance + r.amount);
        A.log('card ' + A.last4(c.number) + (credit ? ' paid back ' : ' topped up ') + money(r.amount));
      },
      onDone: () => backToCards(),
      receipt: { status: credit ? 'Card payment made' : 'Card topped up', name: name, title: credit ? 'Card payment receipt' : 'Top up receipt', sections: [] }
    });
  }

  function tempBlock() {
    const c = card();
    if (c.status !== 'ACTIVE' && c.status !== 'BLOCKED') return;
    const blocking = c.status === 'ACTIVE';
    showDialog({
      tone: blocking ? 'warn' : 'info', icon: blocking ? 'lock' : 'check',
      title: blocking ? 'Block this card for now?' : 'Unblock this card?',
      html: blocking
        ? 'Card <b>' + maskCard(c.number) + '</b> will stop working for payments and cash until you unblock it here.'
        : 'Card <b>' + maskCard(c.number) + '</b> will work again for payments and cash.',
      actions: [
        { label: blocking ? 'Block card' : 'Unblock card', kind: 'primary', onClick: async () => {
          A.showLoader(blocking ? 'Blocking your card…' : 'Unblocking your card…', '');
          await wait(900);
          A.hideLoader();
          c.status = blocking ? 'BLOCKED' : 'ACTIVE';
          A.addNotification(blocking ? 'Card blocked' : 'Card unblocked', c.product + ' ' + maskCard(c.number) + (blocking ? ' is temporarily blocked.' : ' is active again.'));
          A.log('card ' + A.last4(c.number) + ' → ' + c.status);
          renderCards();
          toast(blocking ? 'Card •••• ' + A.last4(c.number) + ' is frozen. Turn the switch off to unblock it.' : 'Card •••• ' + A.last4(c.number) + ' is working again.');
        } },
        { label: 'Cancel', kind: 'ghost' }
      ]
    });
  }

  /* ================================================================= ACTIVATE / RESET PIN */
  /** Same PIN pad as the lock screen: enter the new card PIN, then enter it again; it submits by itself when they match. */
  function renderPin() {
    const c = card();
    S.cp = { first: null, pin: '', busy: false, msg: '' };
    $('#cardPinBody').innerHTML =
      '<div class="cf-card cp-card"><span class="cp-mini">' + ic('cards') + '</span><div class="cp-txt"><b>' + maskCard(c.number) + '</b><span>' + esc(accountLine(c)) + '</span></div></div>' +
      '<section class="unlock-card cp-pad"><div class="uc-pin">' +
      '<span class="uc-ic">' + ic('key') + '</span><p class="pin-label" id="cpLabel"></p><p class="pin-hint" id="cpHint"></p>' +
      '<div class="pin-dots" id="cpDots">' + '<span></span>'.repeat(4) + '</div><p class="pin-msg" id="cpMsg"></p></div>' +
      '<div class="keypad" id="cpKeypad"></div></section>';
    $('#cardPinFoot').innerHTML = '';
    Icons.hydrate($('#screen-card-pin'));
    A.keypad($('#cpKeypad'), '', pinKey);
    pinPaint();
  }
  function pinPaint(error) {
    const p = S.cp, c = card(), confirming = p.first !== null;
    $('#cpLabel').textContent = confirming ? 'Confirm your new card PIN' : (c.status === 'INACTIVE' ? 'Set a PIN to activate your card' : 'Enter a new card PIN');
    $('#cpHint').textContent = confirming ? 'Enter the same 4 digits again' : 'Choose 4 digits you\'ll use at ATMs and card machines';
    $$('#cpDots span').forEach((d, i) => d.classList.toggle('on', i < p.pin.length));
    $('#cpDots').classList.toggle('error', !!error);
    const m = $('#cpMsg');
    m.className = 'pin-msg' + (p.msg ? ' error' : '');
    m.textContent = p.msg;
  }
  async function pinKey(k) {
    const p = S.cp;
    if (!p || p.busy) return;
    if (k === 'del') { p.pin = p.pin.slice(0, -1); pinPaint(); return; }
    if (!/^\d$/.test(k) || p.pin.length >= 4) return;
    p.pin += k;
    p.msg = '';
    pinPaint();
    if (p.pin.length < 4) return;
    p.busy = true;
    await wait(180);
    if (p.first === null) { p.first = p.pin; p.pin = ''; p.busy = false; pinPaint(); return; }
    if (p.pin !== p.first) {
      p.msg = 'The PINs don\'t match. Start again.';
      pinPaint(true);
      shake($('#cpDots'));
      await wait(500);
      p.first = null; p.pin = ''; p.busy = false;
      pinPaint();
      return;
    }
    await pinGo(p.pin);
  }
  async function pinGo() {
    const c = card();
    const activating = c.status === 'INACTIVE';
    A.showLoader(activating ? 'Activating your card…' : 'Setting your new PIN…', '');
    await wait(1200);
    A.hideLoader();
    if (activating) c.status = 'ACTIVE';
    A.addNotification(activating ? 'Card activated' : 'Card PIN changed', c.product + ' ' + maskCard(c.number) + (activating ? ' is now active.' : ' has a new PIN.'));
    A.log('card ' + A.last4(c.number) + (activating ? ' activated' : ' PIN reset'));
    done({
      title: activating ? 'Success! Your card is now active. Enjoy using your Exim Mastercard.' : 'Success! Your PIN has been successfully reset. Enjoy using your Exim Mastercard.',
      card: c
    });
  }

  /* ================================================================= PERMANENT BLOCK */
  const needsDate = (r) => r === 'Lost' || r === 'Stolen';
  function renderBlock() {
    const c = card(), ui = U(), f = S.cb;
    $('#cardBlockBody').innerHTML =
      '<div class="cf-card"><div class="cf-row"><span>Card Number</span><b>' + maskCard(c.number) + '</b></div>' +
      '<div class="cf-row"><span>Card Holder Name</span><b>' + esc(c.holder) + '</b></div></div>' +
      '<div class="form-gap" style="margin-top:16px">' +
      '<button type="button" class="tf oa-sel" id="tf-cbReason" data-action="cardReason"><span class="tf-label">Reason</span><span class="tf-box"><span class="oa-sel-v' + (f.reason ? '' : ' ph') + '">' + esc(f.reason || 'Select a reason') + '</span>' + ic('chevronDown') + '</span><span class="tf-err" id="err-cbReason"></span></button>' +
      (needsDate(f.reason) ? ui.tf({ id: 'cbDate', label: f.reason + ' date', type: 'date', value: f.date }) : '') +
      '<label class="tf"><span class="tf-label">Remarks</span><span class="tf-box cf-area"><textarea class="tf-input" id="cbRemarks" rows="3" maxlength="120" placeholder="Tell us what happened (optional)">' + esc(f.remarks) + '</textarea></span></label>' +
      '</div>' +
      '<div class="cf-warn">' + ic('alert') + '<span>A permanently blocked card can\'t be unblocked. You\'ll need to request a replacement card.</span></div>';
    $('#cardBlockFoot').innerHTML = '<button class="btn btn-primary btn-block" id="cbGo" data-action="cardBlockGo">Submit</button>';
    Icons.hydrate($('#screen-card-block'));
    if ($('#cbDate')) $('#cbDate').addEventListener('input', (e) => { f.date = e.target.value; ui.setErr('cbDate', ''); });
    $('#cbRemarks').addEventListener('input', (e) => { f.remarks = e.target.value; });
  }
  function blockGo() {
    const c = card(), ui = U(), f = S.cb;
    let ok = ui.setErr('cbReason', f.reason ? '' : 'Choose a reason.');
    if (needsDate(f.reason)) ok = ui.setErr('cbDate', f.date ? '' : 'Enter the date.') && ok;
    if (!ok) { shake($('#screen-card-block .tf.error .tf-box')); return; }
    showDialog({
      tone: 'danger', icon: 'alert', title: 'Block this card permanently?',
      html: 'Card <b>' + maskCard(c.number) + '</b> will be blocked for good. This can\'t be undone.',
      actions: [
        { label: 'Block permanently', kind: 'primary', onClick: async () => {
          A.showLoader('Blocking your card…', '');
          await wait(1200);
          A.hideLoader();
          c.status = 'CLOSED';
          A.addNotification('Card permanently blocked', c.product + ' ' + maskCard(c.number) + ' · ' + f.reason);
          A.log('card ' + A.last4(c.number) + ' permanently blocked (' + f.reason + ')');
          done({ title: 'Your card has been permanently blocked.', msg: 'Visit any Exim Bank branch or call us to request a replacement card.', card: c, reason: f.reason });
        } },
        { label: 'Cancel', kind: 'ghost' }
      ]
    });
  }

  /* ================================================================= RESULT */
  function done(o) {
    const ref = A.makeRef('IBA'), row = (k, v) => '<div class="res-row"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
    $('#cardDoneBody').innerHTML =
      A.ringBadge('ok', 'check') +
      '<h2 class="res-title cd-res-title">' + esc(o.title) + '</h2>' + (o.msg ? '<p class="res-text">' + esc(o.msg) + '</p>' : '') +
      '<div class="res-card">' + row('Card', maskCard(o.card.number)) + (o.reason ? row('Reason', o.reason) : '') +
      row('Reference Number', ref) + row('Date / Time', stamp(new Date())) + '</div>';
    $('#cardDoneFoot').innerHTML = '<button class="btn btn-primary btn-block" data-action="cardDone">Done, go back</button>';
    Icons.hydrate($('#screen-card-done'));
    Router.go('card-done', 'fade');
  }

  /* ---------------------------------------------------------------- register */
  A.module({
    screens: {
      'cards-verify': { enter: renderVerify, leave: () => U().stopResend() },
      cards: { enter: renderCards },
      'card-pin': { enter: renderPin },
      'card-block': { enter: renderBlock }
    },
    actions: {
      openCards: () => open(),
      cvGo: () => verifyGo(),
      cardTempBlock: () => tempBlock(),
      cardDot: (el) => { S.cardIdx = Number(el.dataset.i); renderCards(); },
      cardPin: () => {
        if (card().status === 'CLOSED') return;
        A.closeSheet('cardMore', true);
        Router.go('card-pin');
      },
      cardBlock: () => {
        if (card().status === 'CLOSED') return;
        A.closeSheet('cardMore', true);
        S.cb = { reason: '', date: '', remarks: '' };
        Router.go('card-block');
      },
      cardReason: () => {
        const f = S.cb;
        if ($('#cbRemarks')) f.remarks = $('#cbRemarks').value;
        pickSheet({
          id: 'cbReason', title: 'Reason',
          items: cfg().cardBlockReasons.map((r) => ({ id: r, icon: { Lost: 'search', Stolen: 'alert', Damaged: 'tools', 'Suspected fraud': 'shieldCheck' }[r] || 'x', title: r, sel: f.reason === r })),
          onPick: (it) => { f.reason = it.id; if (!needsDate(it.id)) f.date = ''; renderBlock(); }
        });
      },
      cardBlockGo: () => blockGo(),
      cardBal: () => { const c = card(); S.cardVis[c.id] = !balVisible(c); renderDetails(); },
      cardPayBack: () => payBack(),
      cardTopUp: () => topUp(),
      cardDone: () => backToCards()
    },
    keys: { 'card-pin': (k) => pinKey(k) }
  });

  window.Cards = { open: open, maskCard: maskCard };
})();
