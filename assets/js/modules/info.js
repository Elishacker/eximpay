/* =========================================================================
   Exim Mobile — Contact Us · Privacy Policy · Deposit Calculator
   Reached from the lock screen: Unlock → More.

   MOCKUP ONLY: contact details come from config; the policy text and the
   fixed-deposit rates are illustrative, not Exim Bank's published terms.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, fmt2, Router, S, toast } = A;
  const cfg = () => A.DATA.config;

  /* ================================================================= CONTACT US */
  function contact() {
    const c = cfg();
    const row = (icon, title, value, copy) => '<button class="hub-item ct-row" data-action="ctCopy" data-v="' + esc(copy || value) + '"><span class="prov">' + ic(icon) + '</span>' +
      '<span class="li-txt">' + esc(title) + '<small>' + esc(value) + '</small></span>' + ic('copy') + '</button>';
    A.openSheet({
      id: 'contact',
      html: '<div class="sheet-head"><h3>Contact Us</h3><button data-action="closeSheet" data-id="contact">Close</button></div>' +
        '<p class="sheet-sub">We\'re here 24/7. Tap a line to copy it.</p><div class="hub-grid">' +
        row('phone', 'Call us', c.supportPhone) +
        row('mail', 'Email us', c.supportEmail) +
        row('chat', 'WhatsApp', c.supportWhatsApp || c.supportPhone) +
        row('pin', 'Head office', c.headOffice || 'Exim Tower, Ghana Avenue, Dar es Salaam') + '</div>' +
        '<div class="ct-hours">' + ic('clock') + '<span>Branches: Mon–Fri 08:30–16:00 · Sat 09:00–13:00</span></div>'
    });
  }

  /* ================================================================= PRIVACY POLICY */
  const POLICY = [
    ['shieldCheck', 'Your privacy matters', 'Exim Bank Tanzania respects your privacy. This policy explains what personal information we collect when you use MyExim, why we collect it and how we keep it safe.'],
    ['idCard', 'What we collect', 'Your name, NIDA number, mobile number, email address, account and card details, transactions you make, and information about the device you use (such as its model and app version).'],
    ['sparkle', 'How we use it', 'To open and run your accounts and cards, verify who you are, process payments, prevent fraud, meet our legal and regulatory duties, and — only with your consent — tell you about products that may interest you.'],
    ['contacts', 'Who we share it with', 'Only with those who need it to serve you: payment networks (such as Mastercard and TIPS), mobile network operators, NIDA for identity checks, and authorities where the law requires. We never sell your data.'],
    ['lock', 'How we protect it', 'Your data is encrypted in transit, your mPIN and fingerprint never leave your phone in readable form, and access inside the bank is limited and logged.'],
    ['clock', 'How long we keep it', 'For as long as you are our customer and afterwards for the period the law requires, after which it is deleted or anonymised.'],
    ['user', 'Your rights', 'You can ask to see, correct or update your information, withdraw marketing consent, or raise a concern with us or the Personal Data Protection Commission.'],
    ['headset', 'Contact our Data Protection Officer', 'Email dpo@example.co.tz or visit any Exim Bank branch.']
  ];
  function renderPrivacy() {
    $('#privacyBody').innerHTML =
      '<div class="pp-hero">' + ic('shieldCheck') + '<div><b>Privacy Policy</b><span>Last updated 1 October 2026</span></div></div>' +
      POLICY.map((p, i) => '<section class="pp-sec"><span class="pp-ic">' + ic(p[0]) + '</span><div><h3>' + (i + 1) + '. ' + esc(p[1]) + '</h3><p>' + esc(p[2]) + '</p></div></section>').join('') +
      '<p class="pp-foot">By using MyExim you agree to this policy. We may update it from time to time; we\'ll tell you in the app when we do.</p>';
    Icons.hydrate($('#privacyBody'));
  }

  /* ================================================================= DEPOSIT CALCULATOR
     Fixed deposit: simple interest for the term, less withholding tax, paid at maturity. */
  const TERMS = [3, 6, 12, 24];
  const RATES = { TZS: { 3: 7.0, 6: 8.5, 12: 10.0, 24: 11.0 }, USD: { 3: 2.0, 6: 2.5, 12: 3.5, 24: 4.0 } };
  const MIN = { TZS: 500000, USD: 500 };
  const WHT = 10;   // withholding tax on interest, %
  function renderCalc() {
    const c = S.calc || (S.calc = { ccy: 'TZS', amount: '', term: 12 });
    $('#calcBody').innerHTML =
      '<div class="dc-card">' +
      '<div class="tf"><span class="tf-label">Currency</span><div class="seg oa-seg">' +
      ['TZS', 'USD'].map((x) => '<button type="button" class="' + (c.ccy === x ? 'on' : '') + '" data-action="calcCcy" data-v="' + x + '">' + x + '</button>').join('') + '</div></div>' +
      '<label class="tf" id="tf-dcAmt"><span class="tf-label">Deposit amount</span><span class="tf-box"><span class="tf-pre" id="dcPre">' + c.ccy + '</span>' +
      '<input class="tf-input" id="dcAmt" inputmode="decimal" autocomplete="off" placeholder="0" value="' + (c.amount ? Number(c.amount).toLocaleString('en-US') : '') + '"></span>' +
      '<span class="tf-err" id="err-dcAmt"></span></label>' +
      '<div class="tf"><span class="tf-label">Term</span><div class="dc-terms">' +
      TERMS.map((m) => '<button type="button" class="' + (c.term === m ? 'on' : '') + '" data-action="calcTerm" data-v="' + m + '"><b>' + m + '</b><small>months</small></button>').join('') + '</div></div>' +
      '</div>' +
      '<div class="dc-result" id="dcResult"></div>' +
      '<p class="dc-note">' + ic('info') + '<span>Indicative rates for illustration. Interest is paid at maturity after ' + WHT + '% withholding tax. Visit a branch or call us to open a fixed deposit.</span></p>';
    Icons.hydrate($('#calcBody'));
    const input = $('#dcAmt');
    input.addEventListener('input', () => {
      const raw = A.digits(input.value).slice(0, 12);
      c.amount = raw;
      input.value = raw ? Number(raw).toLocaleString('en-US') : '';
      calc();
    });
    calc();
  }
  function calc() {
    const c = S.calc, amt = Number(c.amount || 0), rate = RATES[c.ccy][c.term];
    const low = amt > 0 && amt < MIN[c.ccy];
    $('#tf-dcAmt').classList.toggle('error', low);
    $('#err-dcAmt').textContent = low ? 'Minimum deposit is ' + c.ccy + ' ' + MIN[c.ccy].toLocaleString('en-US') + '.' : '';
    const gross = amt * rate / 100 * c.term / 12, tax = gross * WHT / 100, net = gross - tax;
    const mat = new Date(); mat.setMonth(mat.getMonth() + c.term);
    const row = (k, v, cls) => '<div class="dc-row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
    const m = (n) => c.ccy + ' ' + fmt2(n);
    $('#dcResult').innerHTML =
      '<div class="dc-head"><small>You could earn</small><b>' + m(amt && !low ? net : 0) + '</b><span>net interest over ' + c.term + ' months</span></div>' +
      row('Interest rate', rate.toFixed(2) + '% p.a.') +
      row('Gross interest', m(amt && !low ? gross : 0)) +
      row('Withholding tax (' + WHT + '%)', '− ' + m(amt && !low ? tax : 0)) +
      row('Amount at maturity', m(amt && !low ? amt + net : 0), 'total') +
      row('Maturity date', A.fmtShortDate(mat.toISOString().slice(0, 10)));
  }

  /* ---------------------------------------------------------------- register */
  A.module({
    screens: {
      privacy: { enter: renderPrivacy },
      depcalc: { enter: renderCalc }
    },
    actions: {
      ctCopy: (el) => {
        const v = el.dataset.v;
        try { navigator.clipboard.writeText(v); } catch (e) { /* not available */ }
        toast('Copied: ' + v);
      },
      calcCcy: (el) => { S.calc.ccy = el.dataset.v; renderCalc(); },
      calcTerm: (el) => {
        S.calc.term = Number(el.dataset.v);
        $$('.dc-terms button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === S.calc.term));
        calc();
      }
    }
  });

  window.Info = { contact: contact };
})();
