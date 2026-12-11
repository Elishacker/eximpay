/* =========================================================================
   Exim Mobile — Open an account  (from the Account Open folder)
   Welcome "I'm new to Exim Bank" →
     1 Verify identity   About you → SMS code (sheet) → Verify your identity → hand → scan tips
                         → fingerprint scan → Confirm NIDA ID details → Successful
     2 Your information  Employment and address → confirm the details
     3 Account opening   Savings, Current or Haba na Haba account · currency · card · terms
   → Congratulations (account number) → Continue to online banking registration, or Later.

   MOCKUP ONLY: the fingerprint scan and the NIDA lookup are simulated and always
   return the same NIDA record; any 6-digit SMS code works except config.otpRejected.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, wait, Router, S, store, shake, showDialog, pickSheet } = A;
  const U = () => window.Auth.ui;

  /* ---------------------------------------------------------------- texts */
  const T = {
    en: {
      stage: ['Verify identity', 'Confirm your information', 'Account opening'], stepOf: (a) => 'Step ' + a + ' of 3',
      aboutTitle: 'About You', aboutHint: 'Let\'s get to know each other',
      nida: 'NIDA ID', mobile: 'Mobile number', email: 'Email address',
      submitCode: 'Continue',
      nidaInvalid: 'NIDA ID must be exactly 20 digits.', phoneInvalid: 'Enter the 9 digits after +255.', emailInvalid: 'Enter a valid email address.', required: 'Required',
      sending: 'Sending code…',
      authTitle: 'Authentication', authText: 'Please enter the confirmation code sent to your mobile number', cancel: 'Cancel',
      idTitle: 'Verify your identity', idHint: 'We confirm who you are with NIDA using your fingerprints.',
      idText: 'Scan your Fingerprint to create your account and enjoy benefits like money transfer, insta loan, shopping discounts and much more.',
      scanIt: 'Let\'s scan it!',
      handTitle: 'Hand selection', handText: 'Which hand fingers would you like to scan?', left: 'Left', right: 'Right',
      tipsTitle: 'Scan your fingers', tipsHint: (h) => 'Get your ' + h + ' hand ready, then follow these steps.',
      tips: ['Extend and keep fingers together', 'Keep fingers parallel to camera', 'Keep still while the app finds your fingers', 'Wait for auto capture (flash will go off)'],
      dontShow: 'Don\'t show me again', next: 'Next',
      fpTitle: 'Scan your fingers', fpHand: (h) => (h === 'left' ? 'Left' : 'Right') + ' hand',
      // scanner status: heading + one line of guidance for each stage
      fpStatus: (h) => ({ place: ['Position your ' + h + ' hand', 'Hold your four fingers flat and together inside the frame'], detect: ['Detecting fingerprints', 'Keep your hand steady'], capture: ['Capturing fingerprints', 'Please hold still'], done: ['Fingerprints captured', 'Verifying your identity with NIDA'] }),
      switchHand: (h) => 'Use ' + h + ' hand', fpTips: 'Scan tips', checking: 'Checking with NIDA…',
      nidaTitle: 'Confirm NIDA ID details', nidaHint: 'Please confirm that all the details below are correct',
      confirmContinue: 'Confirm & continue', scanAgain: 'Scan Again',
      okTitle: 'Successful', okText: 'Thank you for letting us validate your NIDA ID.', proceed: 'Proceed',
      infoTitle: 'Confirm your information', infoHint: 'Please fill the below details',
      income: 'Annual Income (in TZS)', employment: 'Employment Type', select: 'Select', currentAddress: 'Current Address',
      flat: 'Flat No/Apartments/Building name', street: 'Street name', city: 'City', country: 'Country', branch: 'Branch',
      cityTitle: 'Choose your city', branchTitle: 'Choose a branch', searchCity: 'Search city', searchBranch: 'Search branch',
      reviewHint: 'Please confirm that all the details below are correct', address: 'Address', editInfo: 'Edit', yourDetails: 'Your details', notGiven: 'Not provided',
      openTitle: 'Open Account',
      openHint: 'Get an account instantly. Simply fill the smart form below. Kindly do note minimum deposit amount for saving account is TZS 5,000 and USD 50.',
      accType: 'Account Type', accTypeTitle: 'Choose an account type', currency: 'Account Currency', card: 'Request For Card', yes: 'Yes', no: 'No',
      termsA: 'Yes I read the ', terms: 'Terms & Conditions', termsB: ' and I accept them',
      opening: 'Opening your account…',
      congrats: 'Congratulations!', details: 'Here\'re your details', accNo: 'Account Number',
      doneText: 'Click continue to proceed with online banking registration', continue: 'Continue', later: 'Later'
    },
    sw: {
      stage: ['Thibitisha utambulisho', 'Thibitisha taarifa zako', 'Kufungua akaunti'], stepOf: (a) => 'Hatua ' + a + ' kati ya 3',
      aboutTitle: 'Kuhusu Wewe', aboutHint: 'Tufahamiane',
      nida: 'Namba ya NIDA', mobile: 'Namba ya simu', email: 'Barua pepe',
      submitCode: 'Endelea',
      nidaInvalid: 'Namba ya NIDA lazima iwe tarakimu 20.', phoneInvalid: 'Weka tarakimu 9 baada ya +255.', emailInvalid: 'Weka barua pepe sahihi.', required: 'Inahitajika',
      sending: 'Inatuma msimbo…',
      authTitle: 'Uthibitisho', authText: 'Tafadhali weka msimbo wa uthibitisho uliotumwa kwenye namba yako ya simu', cancel: 'Ghairi',
      idTitle: 'Thibitisha utambulisho wako', idHint: 'Tunathibitisha wewe ni nani kupitia NIDA kwa alama za vidole.',
      idText: 'Changanua alama za vidole ili kufungua akaunti na kufurahia huduma kama kutuma pesa, mikopo ya papo hapo, punguzo la manunuzi na mengine mengi.',
      scanIt: 'Tuanze kuchanganua!',
      handTitle: 'Chagua mkono', handText: 'Ungependa kuchanganua vidole vya mkono gani?', left: 'Kushoto', right: 'Kulia',
      tipsTitle: 'Changanua vidole vyako', tipsHint: (h) => 'Andaa mkono wako wa ' + h + ', kisha fuata hatua hizi.',
      tips: ['Nyoosha na unganisha vidole', 'Weka vidole sambamba na kamera', 'Tulia wakati programu inatafuta vidole vyako', 'Subiri picha ipigwe yenyewe (flash itawaka)'],
      dontShow: 'Usinionyeshe tena', next: 'Endelea',
      fpTitle: 'Changanua vidole', fpHand: (h) => 'Mkono wa ' + (h === 'left' ? 'kushoto' : 'kulia'),
      fpStatus: (h) => ({ place: ['Weka mkono wako wa ' + h, 'Nyoosha vidole vinne pamoja ndani ya fremu'], detect: ['Inatambua alama za vidole', 'Shikilia mkono wako bila kutikisika'], capture: ['Inanasa alama za vidole', 'Tafadhali tulia'], done: ['Alama za vidole zimenaswa', 'Inathibitisha utambulisho wako na NIDA'] }),
      switchHand: (h) => 'Tumia mkono wa ' + h, fpTips: 'Maelekezo', checking: 'Inathibitisha na NIDA…',
      nidaTitle: 'Thibitisha taarifa za NIDA', nidaHint: 'Tafadhali thibitisha kuwa taarifa zote hapa chini ni sahihi',
      confirmContinue: 'Thibitisha na uendelee', scanAgain: 'Changanua tena',
      okTitle: 'Imefanikiwa', okText: 'Asante kwa kuturuhusu kuthibitisha kitambulisho chako cha NIDA.', proceed: 'Endelea',
      infoTitle: 'Thibitisha taarifa zako', infoHint: 'Tafadhali jaza taarifa zifuatazo',
      income: 'Kipato cha mwaka (TZS)', employment: 'Aina ya ajira', select: 'Chagua', currentAddress: 'Anwani ya sasa',
      flat: 'Namba ya nyumba/Jengo', street: 'Jina la mtaa', city: 'Jiji', country: 'Nchi', branch: 'Tawi',
      cityTitle: 'Chagua jiji', branchTitle: 'Chagua tawi', searchCity: 'Tafuta jiji', searchBranch: 'Tafuta tawi',
      reviewHint: 'Tafadhali thibitisha kuwa taarifa zote hapa chini ni sahihi', address: 'Anwani', editInfo: 'Badilisha', yourDetails: 'Taarifa zako', notGiven: 'Haijatolewa',
      openTitle: 'Fungua Akaunti',
      openHint: 'Pata akaunti papo hapo. Jaza fomu hii fupi. Kumbuka kiwango cha chini cha kuweka kwa akaunti ya akiba ni TZS 5,000 na USD 50.',
      accType: 'Aina ya akaunti', accTypeTitle: 'Chagua aina ya akaunti', currency: 'Sarafu ya akaunti', card: 'Omba kadi', yes: 'Ndiyo', no: 'Hapana',
      termsA: 'Ndiyo nimesoma ', terms: 'Vigezo na Masharti', termsB: ' na ninayakubali',
      opening: 'Inafungua akaunti yako…',
      congrats: 'Hongera!', details: 'Hizi ni taarifa zako', accNo: 'Namba ya akaunti',
      doneText: 'Bonyeza endelea ili kujisajili kwa huduma za kibenki mtandaoni', continue: 'Endelea', later: 'Baadaye'
    }
  };
  function t(key) {
    const v = (T[S.lang] || T.en)[key];
    const args = Array.prototype.slice.call(arguments, 1);
    return typeof v === 'function' ? v.apply(null, args) : v;
  }

  /* ---------------------------------------------------------------- mock lists */
  const EMPLOYMENT = ['Employed', 'Self Employed', 'Business Owner', 'Not Employed', 'Student', 'Retired'];
  // account types offered: DATA.accountProducts (Savings, Current, Haba na Haba), shared with the Dashboard account cards
  const CITIES = ['Dar es Salaam', 'Arusha', 'Dodoma', 'Mwanza', 'Mbeya', 'Morogoro', 'Tanga', 'Moshi', 'Zanzibar', 'Iringa', 'Tabora', 'Kigoma'];
  const BRANCHES = [
    ['EBTL, Exim Tower', 'Ghana Avenue, Dar es Salaam'], ['Samora Avenue', 'Dar es Salaam'], ['Kariakoo', 'Dar es Salaam'], ['Mlimani City', 'Dar es Salaam'],
    ['Arusha', 'Sokoine Road, Arusha'], ['Dodoma', 'Nyerere Road, Dodoma'], ['Mwanza', 'Kenyatta Road, Mwanza'], ['Moshi', 'Boma Road, Moshi'], ['Zanzibar', 'Malawi Road, Zanzibar']
  ];
  /** What the NIDA lookup returns (always the same person in this mockup; the ID number is the one entered). */
  const NIDA = {
    name: 'SAIDI KONDO SALUMU', initials: 'SK', dob: '25/10/1991', nationality: 'TANZANIAN', gender: 'MALE',
    region: 'DAR ES SALAAM (ILALA)', district: 'ILALA', ward: 'VINGUNGUTI', village: 'Kombo', street: 'WATUBU', house: '—', postal: '—', postcode: '12109',
    birthRegion: 'DAR ES SALAAM', birthDistrict: 'ILALA', birthWard: 'VINGUNGUTI', birthCountry: 'TANZANIA, THE UNITED REPUBLIC'
  };

  /* ---------------------------------------------------------------- flow */
  // step → stage (0 identity · 1 information · 2 account) and where Back goes
  const STEPS = {
    about: { stage: 0, back: null }, verify: { stage: 0, back: 'about' }, tips: { stage: 0, back: 'verify' }, nida: { stage: 0, back: 'verify' },
    info: { stage: 1, back: 'nida' }, review: { stage: 1, back: 'info' }, account: { stage: 2, back: 'review' }, done: { stage: 2, back: null }
  };
  const O = () => S.open;
  // long steps: a smaller logo so the card gets the room
  const TIGHT = ['nida', 'info'];

  function start() {
    S.open = {
      step: 'about', hand: 'right',
      d: { nida: '', phone: '', email: '', income: '', emp: '', flat: '', street: '', city: '', country: 'TANZANIA', branch: '', accType: '', currency: '', card: '', terms: false }
    };
    Router.go('open');
  }
  function go(step) {
    O().step = step;
    render();
    const b = $('#oaBody');
    if (b) b.scrollTop = 0;
  }

  const fmtNum = (v) => (v ? Number(v).toLocaleString('en-US') : '');
  const handName = () => (O().hand === 'left' ? t('left') : t('right')).toLowerCase();

  /** Select-style field: opens a list sheet. */
  function selHtml(id, label, value, icon, action) {
    return '<button type="button" class="tf oa-sel" id="tf-' + id + '" data-action="' + action + '" data-k="' + id + '">' +
      '<span class="tf-label">' + esc(label) + '</span><span class="tf-box"><span class="oa-sel-v' + (value ? '' : ' ph') + '">' + esc(value || t('select')) + '</span>' + ic(icon) + '</span>' +
      '<span class="tf-err" id="err-' + id + '"></span></button>';
  }
  function fixedHtml(label, value, extra) {
    return '<div class="tf oa-fixed"><span class="tf-label">' + esc(label) + '</span><span class="tf-box"><span class="oa-sel-v">' + esc(value) + '</span>' + (extra || ic('lock')) + '</span></div>';
  }
  function segPick(key, opts) {
    return '<div class="seg oa-seg" role="radiogroup">' + opts.map((o) =>
      '<button type="button" role="radio" aria-checked="' + (O().d[key] === o[0]) + '" class="' + (O().d[key] === o[0] ? 'on' : '') + '" data-action="oaSeg" data-k="' + key + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>';
  }

  function render() {
    const o = O(), step = o.step, st = STEPS[step], ui = U();
    if (step === 'done') { renderDone(); return; }
    const stages = t('stage');
    const progress = '<div class="wz-progress">' + stages.map((_, i) => '<span class="' + (i <= st.stage ? 'on' : '') + '"></span>').join('') + '</div>';
    const parts = body(step);
    $('#screen-open').innerHTML =
      '<div class="auth-top' + (TIGHT.includes(step) ? ' oa-tight' : '') + '">' +
      '<div class="auth-bar">' + ui.backBtn('oaBack') + '<span class="wz-step">' + t('stepOf', st.stage + 1) + ' · ' + esc(stages[st.stage]) + '</span></div>' +
      progress + ui.brandHero + '</div>' +
      '<div class="auth-card wz-card oa-card oa-step-' + step + '">' +
      '<h1 class="auth-title">' + esc(parts.title) + '</h1>' + (parts.hint ? '<p class="auth-hint">' + esc(parts.hint) + '</p>' : '') +
      '<div class="wz-body" id="oaBody">' + parts.html + '</div>' +
      '<div class="wz-foot">' + parts.foot + '</div></div>';
    Icons.hydrate($('#screen-open'));
    if (parts.bind) parts.bind();
  }

  function body(step) {
    const d = O().d, ui = U();
    switch (step) {
      case 'about':
        return {
          title: t('aboutTitle'), hint: t('aboutHint'),
          html: '<div class="form-gap">' +
            ui.tf({ id: 'oaNida', label: t('nida'), inputmode: 'numeric', max: 20, mono: true, placeholder: 'e.g. 19911025121090000229', value: d.nida }) +
            ui.tf({ id: 'oaPhone', label: t('mobile'), pre: '+255', inputmode: 'numeric', max: 9, placeholder: '754123678', value: d.phone }) +
            ui.tf({ id: 'oaEmail', label: t('email'), type: 'email', autocomplete: 'email', placeholder: 'name@example.com', value: d.email }) + '</div>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaAboutGo">' + t('submitCode') + '</button>',
          bind: bindAbout
        };
      case 'verify':
        return {
          title: t('idTitle'), hint: t('idHint'),
          html: '<div class="oa-illus" aria-hidden="true"><span class="oa-phone">' + ic('phone') + '</span><span class="oa-id">' + ic('idCard') + '</span>' +
            '<span class="oa-fp">' + ic('fingerprint') + '</span></div>' +
            '<p class="oa-lead">' + esc(t('idText')) + '</p>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaScanIt">' + t('scanIt') + '</button>'
        };
      case 'tips':
        return {
          title: t('tipsTitle'), hint: t('tipsHint', handName()),
          html: '<ol class="oa-tips">' + t('tips').map((x, i) =>
            '<li><span class="oa-tip-ic">' + ic(['tap', 'phone', 'clock', 'zap'][i]) + '</span><span><small>' + (i + 1) + '</small>' + esc(x) + '</span></li>').join('') + '</ol>' +
            '<button class="check-row" id="oaDontShow" data-action="oaDontShow"><span class="box">' + ic('check') + '</span><span>' + t('dontShow') + '</span></button>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaScan">' + t('next') + ic('arrowRight') + '</button>'
        };
      case 'nida': {
        const row = (k, v) => '<div class="oa-row"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
        return {
          title: t('nidaTitle'), hint: t('nidaHint'),
          html: '<div class="oa-nida">' +
            '<div class="oa-photo"><span class="oa-av">' + ic('user') + '</span><span><small>' + (S.lang === 'sw' ? 'Picha' : 'Photo') + '</small><b>' + esc(NIDA.name) + '</b></span></div>' +
            row('ID number', d.nida) + row('Full name', NIDA.name) + row('Date of birth', NIDA.dob) + row('Nationality', NIDA.nationality) + row('Gender', NIDA.gender) +
            row('Resident Region', NIDA.region) + row('Resident District', NIDA.district) + row('Ward', NIDA.ward) + row('Village', NIDA.village) + row('Street', NIDA.street) +
            row('House No', NIDA.house) + row('Postal Address', NIDA.postal) + row('Postcode', NIDA.postcode) +
            row('Birth Region', NIDA.birthRegion) + row('Birth District', NIDA.birthDistrict) + row('Birth Ward', NIDA.birthWard) + row('Birth Country', NIDA.birthCountry) +
            '<div class="oa-row oa-sign"><span>Signature</span><svg viewBox="0 0 120 36" aria-hidden="true"><path d="M4 26c8-14 14-20 18-14s-6 16 2 12 10-18 16-14-2 14 6 12 8-10 14-8 4 8 10 6 10-6 16-6 12 2 20-2" fill="none" stroke="#002e6c" stroke-width="2" stroke-linecap="round"/></svg></div>' +
            '</div>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaNidaOk">' + t('confirmContinue') + '</button>' +
            '<button class="btn btn-soft btn-block" data-action="oaScanAgain">' + t('scanAgain') + '</button>'
        };
      }
      case 'info':
        return {
          title: t('infoTitle'), hint: t('infoHint'),
          html: '<div class="form-gap">' +
            ui.tf({ id: 'oaIncome', label: t('income'), pre: 'TZS', inputmode: 'numeric', placeholder: '0', value: fmtNum(d.income) }) +
            selHtml('oaEmp', t('employment'), d.emp, 'chevronDown', 'oaPickEmp') +
            '<p class="oa-sub">' + t('currentAddress') + '</p>' +
            ui.tf({ id: 'oaFlat', label: t('flat'), value: d.flat }) +
            ui.tf({ id: 'oaStreet', label: t('street'), value: d.street }) +
            selHtml('oaCity', t('city'), d.city, 'search', 'oaPickCity') +
            fixedHtml(t('country'), d.country) +
            selHtml('oaBranch', t('branch'), d.branch, 'search', 'oaPickBranch') + '</div>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaInfoGo">' + t('proceed') + '</button>',
          bind: bindInfo
        };
      case 'review': {
        const row = (icon, k, v) => '<div class="oa-rv"><span class="oa-rv-ic">' + ic(icon) + '</span><span class="oa-rv-txt"><span>' + esc(k) + '</span><b>' + v + '</b></span></div>';
        return {
          title: t('infoTitle'), hint: t('reviewHint'),
          html: '<div class="oa-review">' +
            '<div class="oa-review-head"><b>' + t('yourDetails') + '</b><button class="oa-edit" data-action="oaEdit">' + ic('edit') + t('editInfo') + '</button></div>' +
            row('coins', t('income'), d.income ? 'TZS ' + fmtNum(d.income) : '<small>' + t('notGiven') + '</small>') +
            row('bag', t('employment'), esc(d.emp)) +
            row('pin', t('address'), esc(d.flat + ', ' + d.street) + '<br>' + esc(d.city + ', ' + d.country)) +
            row('bank', t('branch'), esc(d.branch)) + '</div>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaReviewOk">' + t('confirmContinue') + '</button>'
        };
      }
      case 'account':
        return {
          title: t('openTitle'), hint: t('openHint'),
          html: '<div class="form-gap">' +
            selHtml('oaAccType', t('accType'), d.accType, 'chevronDown', 'oaPickType') +
            '<div class="tf"><span class="tf-label">' + t('currency') + '</span>' + segPick('currency', [['TZS', 'TZS'], ['USD', 'USD']]) + '</div>' +
            '<div class="tf"><span class="tf-label">' + t('card') + '</span>' + segPick('card', [['yes', t('yes')], ['no', t('no')]]) + '</div>' +
            '</div>' +
            '<button class="check-row' + (d.terms ? ' on' : '') + '" id="oaTerms" data-action="oaTerms" style="margin-top:16px"><span class="box">' + ic('check') + '</span>' +
            '<span>' + esc(t('termsA')) + '<span class="link">' + esc(t('terms')) + '</span>' + esc(t('termsB')) + '</span></button>',
          foot: '<button class="btn btn-primary btn-block" id="oaNext" data-action="oaOpen">' + t('next') + ic('arrowRight') + '</button>',
          bind: refreshAccount
        };
    }
    return { title: '', html: '', foot: '' };
  }

  /* ---------------------------------------------------------------- step 1: about you */
  function aboutError(id) {
    const v = U().val(id);
    switch (id) {
      case 'oaNida': return /^\d{20}$/.test(v) ? '' : t('nidaInvalid');
      case 'oaPhone': return /^\d{9}$/.test(v) ? '' : t('phoneInvalid');
      case 'oaEmail': return !v ? t('required') : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : t('emailInvalid');
    }
    return '';
  }
  function bindAbout() {
    const ui = U(), ids = ['oaNida', 'oaPhone', 'oaEmail'];
    const ready = () => { $('#oaNext').disabled = ids.some((id) => !ui.val(id)); };
    $('#oaNida').addEventListener('input', (e) => { e.target.value = A.digits(e.target.value).slice(0, 20); });
    $('#oaPhone').addEventListener('input', (e) => { e.target.value = A.digits(e.target.value).slice(0, 9); });
    ids.forEach((id) => {
      const input = $('#' + id);
      input.addEventListener('input', () => { if ($('#tf-' + id).classList.contains('error')) ui.setErr(id, aboutError(id)); ready(); });
      input.addEventListener('blur', () => { if (input.value) ui.setErr(id, aboutError(id)); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aboutGo(); } });
    });
    ready();
    if (!$('#oaNida').value) setTimeout(() => $('#oaNida').focus(), 380);
  }
  async function aboutGo() {
    const ui = U(), d = O().d;
    if ($('#oaNext').disabled) return;
    let ok = true;
    ['oaNida', 'oaPhone', 'oaEmail'].forEach((id) => { ok = ui.setErr(id, aboutError(id)) && ok; });
    if (!ok) { shake($('#oaBody .tf.error .tf-box')); return; }
    d.nida = ui.val('oaNida'); d.phone = ui.val('oaPhone'); d.email = ui.val('oaEmail');
    A.showLoader(t('sending'), '');
    await wait(700);
    A.hideLoader();
    openOtp();
  }

  /** "Authentication" sheet: the 6-digit SMS code, checked as soon as the last digit is in; 2 minutes before it can be resent. */
  let otpBusy = false;
  function openOtp() {
    const ui = U();
    A.openSheet({
      id: 'oaOtp', dismissible: false,
      html: '<div class="sheet-head"><h3>' + t('authTitle') + '</h3><button data-action="oaOtpClose">' + t('cancel') + '</button></div>' +
        '<p class="oa-otp-text">' + esc(t('authText')) + ' <b>' + ui.maskedPhone('0' + O().d.phone) + '</b></p>' +
        ui.otpHtml(),
      onMount: () => ui.bindOtp((complete) => { if (complete) otpGo(); }, { seconds: 120, mmss: true }),
      onClose: () => ui.stopResend()
    });
  }
  async function otpGo() {
    const ui = U();
    if (otpBusy || ui.otpCode().length < A.DATA.config.otpLength) return;
    otpBusy = true;
    const ok = await ui.verifyOtp();
    otpBusy = false;
    if (!ok) return;
    A.closeSheet('oaOtp');
    A.log('open account: mobile verified');
    go('verify');
  }

  /* ---------------------------------------------------------------- fingerprint scan + NIDA */
  function pickHand() {
    showDialog({
      id: 'oaHand', tone: 'info', icon: 'fingerprint', title: t('handTitle'), html: esc(t('handText')),
      actions: [
        { label: t('left'), kind: 'outline', onClick: () => handPicked('left') },
        { label: t('right'), kind: 'primary', onClick: () => handPicked('right') }
      ]
    });
  }
  function handPicked(hand) {
    O().hand = hand;
    if (store.get('oaTipsHidden') === true) scan(); else go('tips');
  }
  /* ------- finger scanner: same camera view, frame, gold scan line and tick as Scan to Pay ------- */
  /** Mock four-finger hand (palm towards the camera); fingertips carry the rings that light up when captured. */
  function handSvg(hand) {
    // held sideways like the reference photos: fingers point left, stacked index (top) → little (bottom),
    // palm and thumb on the right. [centre y, fingertip x, thickness]. Mirrored for the left hand.
    const F = [[46, 50, 38], [90, 24, 40], [134, 36, 38], [175, 78, 32]];
    const fingers = F.map((f, i) => {
      const y = f[0], x = f[1], h = f[2], tx = x + 22;
      return '<g class="fp-finger">' +
        '<rect x="' + x + '" y="' + (y - h / 2) + '" width="' + (290 - x) + '" height="' + h + '" rx="' + (h / 2) + '" fill="url(#fpSkin)"/>' +
        '<path d="M' + (x + 64) + ' ' + (y - h / 2 + 7) + 'q4 ' + (h / 2 - 7) + ' 0 ' + (h - 14) + 'M' + (x + 108) + ' ' + (y - h / 2 + 6) + 'q5 ' + (h / 2 - 6) + ' 0 ' + (h - 12) + '" fill="none" stroke="#5a3322" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>' +
        '<g class="fp-ridges" fill="none" stroke="#4a2a1b" stroke-opacity=".4" stroke-width="1.1">' +
        [5, 9, 13].map((r) => '<ellipse cx="' + tx + '" cy="' + y + '" rx="' + r + '" ry="' + (r * .78) + '"/>').join('') + '</g>' +
        '<ellipse class="fp-tip fp-tip' + i + '" cx="' + tx + '" cy="' + y + '" rx="19" ry="' + (h / 2 - 2) + '" fill="none" stroke-width="2.6"/>' +
        '</g>';
    }).join('');
    return '<svg viewBox="0 0 320 230" aria-hidden="true"' + (hand === 'left' ? ' style="transform:scaleX(-1)"' : '') + '>' +
      '<defs><linearGradient id="fpSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b47e59"/><stop offset="1" stop-color="#7e4f36"/></linearGradient></defs>' +
      fingers +
      '<rect x="214" y="22" width="150" height="196" rx="44" fill="url(#fpSkin)"/>' +
      '<path d="M236 70c22 16 40 48 46 92M240 120c18 6 34 22 42 44" fill="none" stroke="#5a3322" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="150" y="196" width="190" height="46" rx="23" transform="rotate(-10 245 219)" fill="url(#fpSkin)"/></svg>';
  }

  let fpRun = 0;   // bumps on every start / close so an old sequence stops
  function scan() {
    const o = O();
    $('#screen-fpscan').innerHTML =
      '<div class="cam"><div class="cam-scene"></div><div class="flash-glow"></div></div>' +
      '<header class="scan-head"><button class="glass-btn" data-action="fpClose" aria-label="Close">' + ic('x') + '</button>' +
      '<h1>' + t('fpTitle') + '</h1><span class="fp-hand-tag">' + ic('fingerprint') + esc(t('fpHand', o.hand)) + '</span></header>' +
      '<div class="scan-center">' +
      '<div class="scan-frame fp-frame" id="fpFrame">' +
      '<span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>' +
      '<div class="fp-slot">' + handSvg(o.hand) + '</div><div class="scan-line"></div><div class="scan-ok">' + ic('check') + '</div></div>' +
      '<div class="fp-status" id="fpStatus" aria-live="polite"><b></b><span></span></div></div>' +
      '<div class="scan-actions">' +
      '<button class="glass-pill" data-action="fpSwitch">' + ic('repeat') + esc(t('switchHand', (o.hand === 'left' ? t('right') : t('left')).toLowerCase())) + '</button>' +
      '<button class="glass-pill" data-action="fpTips">' + ic('info') + t('fpTips') + '</button></div>';
    Icons.hydrate($('#screen-fpscan'));
    if (Router.current() !== 'fpscan') Router.go('fpscan', 'fade');
    runScan(++fpRun);
  }
  async function runScan(run) {
    const alive = () => run === fpRun && Router.current() === 'fpscan';
    const frame = $('#fpFrame'), screen = $('#screen-fpscan');
    const status = (stage) => {
      const m = t('fpStatus', handName())[stage], el = $('#fpStatus');
      el.className = 'fp-status ' + stage;
      $('b', el).textContent = m[0];
      $('span', el).textContent = m[1];
    };
    status('place');
    await wait(1000); if (!alive()) return;
    frame.classList.add('seeing');                                   // the hand comes into the frame
    status('detect');
    await wait(900); if (!alive()) return;
    for (let i = 0; i < 4; i++) {                                    // fingertips found one by one
      $('.fp-tip' + i, frame).classList.add('on');
      await wait(380); if (!alive()) return;
    }
    status('capture');
    screen.classList.add('flash-on');                                // auto capture: the flash goes off
    await wait(380); if (!alive()) return;
    screen.classList.remove('flash-on');
    frame.classList.add('detected');
    status('done');
    A.vibrate && A.vibrate(30);
    await wait(800); if (!alive()) return;
    A.showLoader(t('checking'), '');
    await wait(1100);
    A.hideLoader();
    if (run !== fpRun) return;
    A.log('open account: fingerprints matched with NIDA (' + O().hand + ' hand)');
    O().step = 'nida';
    Router.back();                                                   // the open-account screen shows the NIDA details
  }
  function nidaOk() {
    // the app's common success badge (navy core, faded gold ring), as on the payment success screens
    A.openSheet({
      id: 'oaNidaOk', kind: 'dialog', dismissible: false,
      html: '<div class="oa-ok-badge">' + A.ringBadge('ok', 'check') + '</div><h3>' + t('okTitle') + '</h3><p>' + esc(t('okText')) + '</p>' +
        '<div class="dlg-actions"><button class="btn btn-primary btn-block" data-action="oaNidaProceed">' + t('proceed') + '</button></div>'
    });
  }

  /* ---------------------------------------------------------------- step 2: your information */
  function keepInfo() {
    const ui = U(), d = O().d;
    if (!$('#oaIncome')) return;
    d.income = A.digits(ui.val('oaIncome')); d.flat = ui.val('oaFlat'); d.street = ui.val('oaStreet');
  }
  function bindInfo() {
    const ui = U();
    $('#oaIncome').addEventListener('input', (e) => { e.target.value = fmtNum(A.digits(e.target.value).slice(0, 12)); });
    ['oaFlat', 'oaStreet'].forEach((id) => {
      const input = $('#' + id);
      input.addEventListener('input', () => { if ($('#tf-' + id).classList.contains('error')) ui.setErr(id, input.value.trim() ? '' : t('required')); });
      input.addEventListener('blur', () => { ui.setErr(id, input.value.trim() || !$('#tf-' + id).classList.contains('error') ? '' : t('required')); });
    });
  }
  function infoGo() {
    const ui = U(), d = O().d;
    keepInfo();
    let ok = true;
    [['oaEmp', d.emp], ['oaFlat', d.flat], ['oaStreet', d.street], ['oaCity', d.city], ['oaBranch', d.branch]].forEach((f) => { ok = ui.setErr(f[0], f[1] ? '' : t('required')) && ok; });
    if (!ok) { shake($('#oaBody .tf.error .tf-box')); return; }
    go('review');
  }
  function pick(key, title, items, search) {
    keepInfo();
    const d = O().d;
    pickSheet({
      id: 'oaPick', title: title,
      search: search ? { placeholder: search, match: (it, q) => (it.title + ' ' + (it.sub || '')).toLowerCase().includes(q) } : null,
      items: items.map((x) => ({ id: x[0], icon: x[2], title: x[0], sub: x[1], sel: d[key] === x[0] })),
      onPick: (it) => { d[key] = it.id; render(); }
    });
  }

  /* ---------------------------------------------------------------- step 3: open the account */
  function refreshAccount() {
    const d = O().d;
    $('#oaNext').disabled = !(d.accType && d.currency && d.card && d.terms);
  }
  async function openGo() {
    const d = O().d;
    if (!(d.accType && d.currency && d.card && d.terms)) return;
    A.showLoader(t('opening'), '');
    await wait(1400);
    A.hideLoader();
    O().account = '001' + String(Math.floor(Math.random() * 1e7)).padStart(7, '0');   // Exim pattern: 001 + 7 digits (10 in all)
    A.log('open account: ' + d.accType + ' ' + d.currency + ' opened · ' + O().account + (d.card === 'yes' ? ' · card requested' : ''));
    go('done');
  }
  function renderDone() {
    const o = O(), d = o.d;
    $('#screen-open').innerHTML =
      '<div class="auth-top"><div class="auth-bar"><span></span><span></span></div>' +
      '<div class="wz-progress"><span class="on"></span><span class="on"></span><span class="on"></span></div>' + U().brandHero + '</div>' +
      '<div class="auth-card wz-card oa-card oa-done">' +
      '<div class="oa-done-body">' + A.ringBadge('ok', 'check') +
      '<h1 class="auth-title">' + t('congrats') + '</h1>' +
      '<p class="auth-hint">' + t('details') + '</p>' +
      '<div class="oa-acc"><small>' + t('accNo') + '</small><b>' + esc(o.account) + '</b>' +
      '<span>' + esc(d.accType) + ' · ' + esc(d.currency) + ' · ' + esc(d.branch) + '</span></div>' +
      '<p class="oa-lead">' + esc(t('doneText')) + '</p></div>' +
      '<div class="wz-foot"><button class="btn btn-primary btn-block" data-action="oaRegister">' + t('continue') + '</button>' +
      '<button class="btn btn-soft btn-block" data-action="oaLater">' + t('later') + '</button></div></div>';
    Icons.hydrate($('#screen-open'));
  }

  /* ---------------------------------------------------------------- register */
  A.module({
    screens: {
      open: { enter: () => { if (S.open) render(); }, leave: () => { if (U()) U().stopResend(); } },
      fpscan: { leave: () => { fpRun++; A.hideLoader(); } }
    },
    actions: {
      openAccount: () => start(),
      oaBack: () => {
        const back = STEPS[O().step].back;
        if (O().step === 'info') keepInfo();
        if (back) go(back); else Router.back();
      },
      oaAboutGo: () => aboutGo(),
      oaOtpClose: () => A.closeSheet('oaOtp'),
      oaScanIt: () => pickHand(),
      oaDontShow: (el) => {
        const on = !el.classList.contains('on');
        el.classList.toggle('on', on);
        store.set('oaTipsHidden', on);
      },
      oaScan: () => scan(),
      oaNidaProceed: () => { A.closeSheet('oaNidaOk'); go('info'); },
      fpClose: () => { fpRun++; Router.back(); },
      fpSwitch: () => { O().hand = O().hand === 'left' ? 'right' : 'left'; scan(); },
      fpTips: () => { fpRun++; O().step = 'tips'; Router.back(); },
      oaScanAgain: () => pickHand(),
      oaNidaOk: () => nidaOk(),
      oaPickEmp: () => pick('emp', t('employment'), EMPLOYMENT.map((x) => [x, '', 'user'])),
      oaPickCity: () => pick('city', t('cityTitle'), CITIES.map((x) => [x, 'Tanzania', 'pin']), t('searchCity')),
      oaPickType: () => pick('accType', t('accTypeTitle'), (A.DATA.accountProducts || []).map((x) => [x.type, x.tagline, x.icon])),
      oaPickBranch: () => pick('branch', t('branchTitle'), BRANCHES.map((x) => [x[0], x[1], 'bank']), t('searchBranch')),
      oaInfoGo: () => infoGo(),
      oaEdit: () => go('info'),
      oaReviewOk: () => go('account'),
      oaSeg: (el) => {
        O().d[el.dataset.k] = el.dataset.v;
        $$('#oaBody .oa-seg button[data-k="' + el.dataset.k + '"]').forEach((b) => {
          const on = b.dataset.v === el.dataset.v;
          b.classList.toggle('on', on);
          b.setAttribute('aria-checked', on);
        });
        refreshAccount();
      },
      oaTerms: (el) => {
        const d = O().d;
        d.terms = !d.terms;
        el.classList.toggle('on', d.terms);
        refreshAccount();
      },
      oaOpen: () => openGo(),
      oaRegister: () => {
        const acc = O().account;
        S.open = null;
        Router.set(['welcome'], 'back');
        window.Auth.openWizard('register', { idBy: 'account', idNo: acc });
      },
      oaLater: () => {
        S.open = null;
        Router.set(['welcome'], 'back');
      }
    }
  });
})();
