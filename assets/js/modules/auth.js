/* =========================================================================
   Exim Mobile — Sign-in  (from LandingPage)
   Welcome → Sign in → SMS code → Create mPIN → Biometrics → Dashboard
   Returning customer on this device → Unlock (mPIN / fingerprint) → Dashboard
   Wizards: Open an account · Self-registration · Forgot username / password / mPIN
   English + Kiswahili on these screens, as in the original pages.

   MOCKUP ONLY: any username + password (8+ characters) signs in, any 6-digit SMS
   code works except config.otpRejected, and the mPIN created here is kept in this
   browser so the next visit opens the Unlock screen. A real app checks all of this
   on the server and never stores a PIN on the device.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, $$, ic, esc, wait, Router, S, store, toast, keypad, shake, showDialog, pickSheet } = A;
  const cfg = () => A.DATA.config;

  /* ---------------------------------------------------------------- texts */
  const T = {
    en: {
      langName: 'English',
      welcomeTitle: 'Welcome to MyExim', welcomeHint: 'Tell us where you are so we can guide you.',
      haveTitle: 'I have an Exim Bank account', haveText: 'Sign in or register for MyExim',
      haveSheet: 'Do you already use MyExim?', haveSheetSub: 'Choose how you\'d like to continue on this phone.',
      useMyExim: 'Yes, I have MyExim login', useMyEximText: 'Sign in using Username and Password',
      noMyExim: 'No, I don\'t have MyExim login yet', noMyEximText: 'Self Register',
      regSignIn: 'You’re registered. Enter your new mPIN to sign in.', phoneVerified: 'Phone verified. Enter your mPIN to sign in.', regCreated: 'MyExim login created. Now create your PIN.', creating: 'Creating your login…',
      newTitle: 'I\'m new to Exim Bank', newText: 'Open your Exim Bank account in a few minutes',
      otherTitle: 'Other services', otherText: 'Manage cards, contact us and more',
      signInTitle: 'Welcome', signInHint: 'Sign in to your account to continue',
      username: 'Username', password: 'Password', passwordHint: (n) => 'At least ' + n + ' characters',
      forgotUsername: 'Forgot Username?', forgotPassword: 'Forgot Password?', next: 'Next',
      usernameRequired: 'Username required', passwordRequired: 'Password required', passwordTooShort: (n) => 'Password must be at least ' + n + ' characters.',
      signingIn: 'Signing in…',
      otpTitle: 'Enter the code sent by SMS', otpHint: 'We sent a 6-digit code to', continue: 'Continue',
      resendIn: (s) => 'Resend code in <b>' + s + '</b> s', secsLeft: (m) => '<b>' + m + '</b> Secs left', resendCode: 'Resend Code', didntGet: 'Didn\'t get OTP?', resend: 'Resend OTP', resent: 'A new code has been sent',
      otpWrong: 'Incorrect code. Check the SMS and try again.', verifying: 'Verifying code…',
      createPin: 'Create your PIN', createPinHint: 'Choose 4 digits. You\'ll use them to open MyExim and to confirm payments.',
      confirmPin: 'Confirm your PIN', confirmPinHint: 'Enter your 4 digits again.', pinMismatch: 'The PINs don\'t match. Try again.',
      newPin: 'Create a new PIN', pinChanged: 'PIN changed', pinChangedText: 'Use your new PIN to open MyExim and confirm payments.',
      bioTitle: 'Biometric unlock', bioText: 'Use your fingerprint to open MyExim and confirm payments faster.',
      bio1: 'Sign in with one touch', bio2: 'Confirm payments without typing your PIN', bio3: 'Your fingerprint never leaves this phone',
      enable: 'Enable', later: 'Later', bioConfirm: 'Place your finger on the sensor to confirm it\'s you.', bioOn: 'Biometric unlock is on', fpNotSetTitle: 'Fingerprint not set up', fpNotSetText: 'You haven\'t enrolled your fingerprint on MyExim yet. Set it up now to sign in and confirm payments with one touch.', fpSetUp: 'Set up fingerprint', fpNotNow: 'Not now', fpUseDigits: 'Choose 4 digits for your PIN. Your fingerprint works alongside it.',
      welcomeBack: (n) => 'Welcome, ' + n,
      morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening',
      enterPin: 'Enter your PIN', forgotPin: 'Forgot PIN?', notMe: (n) => 'Not ' + n + '?', scanToPay: 'Scan to Pay', payLabel: 'Pay', more: 'More', cards: 'Manage Cards', cardsSub: 'View, block or activate your cards, reset PIN', care: 'Contact Us', careSub: 'Call, email or visit us, 24/7', privacy: 'Privacy Policy', privacySub: 'How we collect, use and protect your data', calc: 'Deposit Calculator', calcSub: 'See what a fixed deposit could earn you', switchAcc: (n) => 'Not ' + n + '? Use another account', switchSub: 'Sign in with a different MyExim account', resetDemo: 'Reset demo', resetSub: 'Forget this device and restore the mock data',
      unlockSub: 'Welcome back to MyExim', verifyTitle: 'Verify it\'s you', verifyScanSub: 'Enter your mPIN to use Scan to Pay', verifyScanBio: 'Use your fingerprint to continue to <b>Scan to Pay</b>', pinHint: 'Use your 4-digit mPIN to sign in', pinHintBio: 'Use your 4-digit mPIN or your fingerprint',
      wrongPin: (n) => 'Incorrect PIN · ' + n + (n === 1 ? ' attempt' : ' attempts') + ' left', blockedTitle: 'PIN blocked',
      blockedText: 'You entered an incorrect PIN too many times. Reset it with your account details and an SMS code.',
      resetPin: 'Reset PIN', unlockBio: 'Use your fingerprint to open MyExim.',
      notMeTitle: 'Use another account?', notMeText: 'We\'ll forget this device. You\'ll sign in again with your username, password and an SMS code.', notMeOk: 'Use another account', cancel: 'Cancel',
      stepOf: (n, t) => 'Step ' + n + ' of ' + t,
      openTitle: 'Open an account', openHint: 'Choose the account that suits you. It only takes a few minutes.',
      current: 'Current account', currentText: 'For your everyday payments, card and transfers',
      savings: 'Savings account', savingsText: 'Put money aside and earn interest',
      aboutTitle: 'Tell us about you', aboutHint: 'Use the details shown on your ID document.',
      firstName: 'First name', lastName: 'Last name', dob: 'Date of birth', mobile: 'Mobile number', mobileHint: 'We\'ll send you a code to confirm it', email: 'Email (optional)',
      idTitle: 'Your ID document', idHint: 'We need it to verify your identity, as required by law.',
      nationalId: 'National ID (NIDA)', passport: 'Passport', nidaNumber: 'NIDA number', passportNumber: 'Passport number', address: 'Home address',
      acceptTerms: 'I accept the account terms and conditions', openSubmit: 'Open Account',
      openDone: 'Request sent!', openDoneText: 'We\'re reviewing your request. You\'ll receive an SMS with your account number once it\'s open, then you can register for MyExim.',
      backHome: 'Back to start',
      regTitle: 'Register for MyExim', regHint: 'Enter the details we have on file. We\'ll send a code to the phone number registered at the bank.',
      byAccount: 'Account number', byCustomer: 'Customer number', accountHint: '10 digits, as shown on your bank statement', customerHint: '6 digits, as shown on your bank documents',
      credTitle: 'Create your sign-in details', credHint: 'You\'ll use them to sign in to MyExim.',
      usernameRule: '6–20 characters: letters, numbers, dot or underscore', confirmPassword: 'Confirm password', acceptMyExim: 'I accept the MyExim terms and conditions', register: 'Register',
      signIn: 'Sign in',
      fuTitle: 'Forgot your username?', fuHint: 'Confirm who you are and we\'ll send your username by SMS to the phone number registered at the bank.',
      fuDone: 'Username sent', fuDoneText: 'We sent your username by SMS to', fpToo: 'Forgot your password too?',
      fpTitle: 'Forgot your password?', fpHint: 'Confirm who you are, then choose a new password.',
      npTitle: 'Create a new password', npHint: 'Choose a password you don\'t use anywhere else.', newPassword: 'New password', confirmNew: 'Confirm new password', savePassword: 'Save password',
      fpDone: 'Password changed', fpDoneText: 'You can now sign in with your new password.', backToSignIn: 'Back to sign in',
      fpinTitle: 'Reset your PIN', fpinHint: 'Enter the code we sent to your registered number',
      ruleLength: (n) => 'At least ' + n + ' characters', ruleUpper: 'One uppercase letter', ruleLower: 'One lowercase letter', ruleDigit: 'One number',
      required: 'Required', accountInvalid: 'Enter your 10-digit account number', customerInvalid: 'Enter your 6-digit customer number',
      ageInvalid: (n) => 'You must be at least ' + n + ' years old', phoneInvalid: 'Enter the 9 digits after +255', emailInvalid: 'Enter a valid email address',
      idInvalid: 'Enter your document number', nidaInvalid: 'A NIDA number has exactly 20 digits', passportInvalid: 'A passport number has 8 to 12 letters and numbers', usernameInvalid: 'Use 6–20 letters, numbers, dot or underscore', passwordsDiffer: 'Passwords don\'t match', termsRequired: 'Please accept the terms to continue'
    },
    sw: {
      langName: 'Kiswahili',
      welcomeTitle: 'Karibu MyExim', welcomeHint: 'Tuambie hali yako ili tukuongoze.',
      haveTitle: 'Nina akaunti ya Exim Bank', haveText: 'Ingia au jisajili kwenye MyExim',
      haveSheet: 'Je, tayari unatumia MyExim?', haveSheetSub: 'Chagua jinsi ya kuendelea kwenye simu hii.',
      useMyExim: 'Ndiyo, nina akaunti ya MyExim', useMyEximText: 'Ingia kwa jina la mtumiaji na nywila',
      noMyExim: 'Hapana, sina akaunti ya MyExim bado', noMyEximText: 'Jisajili mwenyewe',
      regSignIn: 'Umesajiliwa. Weka mPIN yako mpya kuingia.', phoneVerified: 'Simu imethibitishwa. Weka mPIN yako kuingia.', regCreated: 'Akaunti ya MyExim imeundwa. Sasa tengeneza PIN yako.', creating: 'Inaunda akaunti yako…',
      newTitle: 'Mimi ni mteja mpya', newText: 'Fungua akaunti yako ya Exim Bank kwa dakika chache',
      otherTitle: 'Huduma nyingine', otherText: 'Simamia kadi, wasiliana nasi na zaidi',
      signInTitle: 'Karibu', signInHint: 'Ingia kwenye akaunti yako ili kuendelea',
      username: 'Jina la Mtumiaji', password: 'Nywila', passwordHint: (n) => 'Angalau herufi ' + n,
      forgotUsername: 'Umesahau jina la mtumiaji?', forgotPassword: 'Umesahau nywila?', next: 'Inayofuata',
      usernameRequired: 'Jina la mtumiaji linahitajika', passwordRequired: 'Nywila inahitajika', passwordTooShort: (n) => 'Nywila lazima iwe na angalau herufi ' + n + '.',
      signingIn: 'Inaingia…',
      otpTitle: 'Weka msimbo uliotumwa kwa SMS', otpHint: 'Tumetuma msimbo wa tarakimu 6 kwa', continue: 'Endelea',
      resendIn: (s) => 'Tuma tena baada ya <b>' + s + '</b> s', secsLeft: (m) => 'Zimebaki sekunde <b>' + m + '</b>', resendCode: 'Tuma msimbo tena', didntGet: 'Hukupata OTP?', resend: 'Tuma OTP tena', resent: 'Msimbo mpya umetumwa',
      otpWrong: 'Msimbo si sahihi. Angalia SMS na ujaribu tena.', verifying: 'Inathibitisha msimbo…',
      createPin: 'Unda PIN yako', createPinHint: 'Chagua tarakimu 4. Utazitumia kufungua MyExim na kuthibitisha malipo.',
      confirmPin: 'Thibitisha PIN yako', confirmPinHint: 'Weka tarakimu zako 4 tena.', pinMismatch: 'PIN hazilingani. Jaribu tena.',
      newPin: 'Unda PIN mpya', pinChanged: 'PIN imebadilishwa', pinChangedText: 'Tumia PIN yako mpya kufungua MyExim na kuthibitisha malipo.',
      bioTitle: 'Kufungua kwa alama ya kidole', bioText: 'Tumia alama ya kidole kufungua MyExim na kuthibitisha malipo haraka.',
      bio1: 'Ingia kwa mguso mmoja', bio2: 'Thibitisha malipo bila kuandika PIN', bio3: 'Alama yako ya kidole haitoki kwenye simu hii',
      enable: 'Washa', later: 'Baadaye', bioConfirm: 'Weka kidole chako kwenye kitambuzi kuthibitisha ni wewe.', fpNotSetTitle: 'Alama ya kidole haijawekwa', fpNotSetText: 'Bado hujasajili alama ya kidole kwenye MyExim. Iweke sasa ili kuingia na kuthibitisha malipo kwa mguso mmoja.', fpSetUp: 'Weka alama ya kidole', fpNotNow: 'Si sasa', fpUseDigits: 'Chagua tarakimu 4 za PIN yako. Alama ya kidole inafanya kazi pamoja nayo.', bioOn: 'Kufungua kwa alama ya kidole kumewashwa',
      welcomeBack: (n) => 'Karibu, ' + n,
      morning: 'Habari za asubuhi', afternoon: 'Habari za mchana', evening: 'Habari za jioni',
      enterPin: 'Weka PIN yako', forgotPin: 'Umesahau PIN?', notMe: (n) => 'Si ' + n + '?', scanToPay: 'Changanua ulipe', payLabel: 'Lipa', more: 'Zaidi', cards: 'Simamia Kadi', cardsSub: 'Angalia, zuia au washa kadi zako, badilisha PIN', care: 'Wasiliana Nasi', careSub: 'Piga simu, tuma barua pepe au tutembelee, saa 24', privacy: 'Sera ya Faragha', privacySub: 'Jinsi tunavyokusanya, kutumia na kulinda taarifa zako', calc: 'Kikokotoo cha Amana', calcSub: 'Angalia faida ya amana ya muda maalum', switchAcc: (n) => 'Si ' + n + '? Tumia akaunti nyingine', switchSub: 'Ingia kwa akaunti nyingine ya MyExim', resetDemo: 'Anza upya maonyesho', resetSub: 'Sahau kifaa hiki na urejeshe data ya mfano',
      unlockSub: 'Karibu tena MyExim', verifyTitle: 'Thibitisha ni wewe', verifyScanSub: 'Weka mPIN yako kutumia Changanua ulipe', verifyScanBio: 'Tumia alama ya kidole kuendelea na <b>Changanua ulipe</b>', pinHint: 'Tumia mPIN yako ya tarakimu 4 kuingia', pinHintBio: 'Tumia mPIN ya tarakimu 4 au alama ya kidole',
      wrongPin: (n) => 'PIN si sahihi · majaribio ' + n + ' yamebaki', blockedTitle: 'PIN imefungwa',
      blockedText: 'Umeweka PIN isiyo sahihi mara nyingi. Iweke upya kwa taarifa za akaunti yako na msimbo wa SMS.',
      resetPin: 'Weka PIN upya', unlockBio: 'Tumia alama ya kidole kufungua MyExim.',
      notMeTitle: 'Tumia akaunti nyingine?', notMeText: 'Tutasahau kifaa hiki. Utaingia tena kwa jina la mtumiaji, nywila na msimbo wa SMS.', notMeOk: 'Tumia akaunti nyingine', cancel: 'Sitisha',
      stepOf: (n, t) => 'Hatua ' + n + ' kati ya ' + t,
      openTitle: 'Fungua akaunti', openHint: 'Chagua akaunti inayokufaa. Inachukua dakika chache tu.',
      current: 'Akaunti ya hundi', currentText: 'Kwa malipo ya kila siku, kadi na uhamisho',
      savings: 'Akaunti ya akiba', savingsText: 'Weka akiba na upate riba',
      aboutTitle: 'Tuambie kuhusu wewe', aboutHint: 'Tumia taarifa zilizo kwenye kitambulisho chako.',
      firstName: 'Jina la kwanza', lastName: 'Jina la ukoo', dob: 'Tarehe ya kuzaliwa', mobile: 'Namba ya simu', mobileHint: 'Tutakutumia msimbo kuithibitisha', email: 'Barua pepe (si lazima)',
      idTitle: 'Kitambulisho chako', idHint: 'Tunakihitaji kuthibitisha utambulisho wako, kama sheria inavyotaka.',
      nationalId: 'Kitambulisho cha taifa (NIDA)', passport: 'Pasipoti', nidaNumber: 'Namba ya NIDA', passportNumber: 'Namba ya pasipoti', address: 'Anwani ya makazi',
      acceptTerms: 'Nakubali vigezo na masharti ya akaunti', openSubmit: 'Fungua Akaunti',
      openDone: 'Ombi limetumwa!', openDoneText: 'Tunakagua ombi lako. Utapokea SMS yenye namba ya akaunti ikifunguliwa, kisha unaweza kujisajili kwenye MyExim.',
      backHome: 'Rudi mwanzo',
      regTitle: 'Jisajili kwenye MyExim', regHint: 'Weka taarifa zilizo kwenye kumbukumbu za benki. Tutatuma msimbo kwa namba ya simu iliyosajiliwa benki.',
      byAccount: 'Namba ya akaunti', byCustomer: 'Namba ya mteja', accountHint: 'Tarakimu 10, kama kwenye taarifa ya benki', customerHint: 'Tarakimu 6, kama kwenye nyaraka za benki',
      credTitle: 'Unda taarifa zako za kuingia', credHint: 'Utazitumia kuingia kwenye MyExim.',
      usernameRule: 'Herufi 6–20: herufi, namba, nukta au mstari wa chini', confirmPassword: 'Thibitisha nywila', acceptMyExim: 'Nakubali vigezo na masharti ya MyExim', register: 'Jisajili',
      signIn: 'Ingia',
      fuTitle: 'Umesahau jina la mtumiaji?', fuHint: 'Thibitisha utambulisho wako na tutakutumia jina lako la mtumiaji kwa SMS kwenye namba iliyosajiliwa benki.',
      fuDone: 'Jina la mtumiaji limetumwa', fuDoneText: 'Tumetuma jina lako la mtumiaji kwa SMS kwa', fpToo: 'Umesahau nywila pia?',
      fpTitle: 'Umesahau nywila?', fpHint: 'Thibitisha utambulisho wako, kisha chagua nywila mpya.',
      npTitle: 'Unda nywila mpya', npHint: 'Chagua nywila ambayo hutumii mahali pengine.', newPassword: 'Nywila mpya', confirmNew: 'Thibitisha nywila mpya', savePassword: 'Hifadhi nywila',
      fpDone: 'Nywila imebadilishwa', fpDoneText: 'Sasa unaweza kuingia kwa nywila yako mpya.', backToSignIn: 'Rudi kuingia',
      fpinTitle: 'Weka PIN upya', fpinHint: 'Weka msimbo tuliotuma kwa namba yako iliyosajiliwa',
      ruleLength: (n) => 'Angalau herufi ' + n, ruleUpper: 'Herufi kubwa moja', ruleLower: 'Herufi ndogo moja', ruleDigit: 'Namba moja',
      required: 'Inahitajika', accountInvalid: 'Weka namba ya akaunti yenye tarakimu 10', customerInvalid: 'Weka namba ya mteja yenye tarakimu 6',
      ageInvalid: (n) => 'Lazima uwe na umri wa angalau miaka ' + n, phoneInvalid: 'Weka tarakimu 9 baada ya +255', emailInvalid: 'Weka barua pepe sahihi',
      idInvalid: 'Weka namba ya kitambulisho', nidaInvalid: 'Namba ya NIDA ina tarakimu 20 kamili', passportInvalid: 'Namba ya pasipoti ina herufi na namba 8 hadi 12', usernameInvalid: 'Tumia herufi 6–20: herufi, namba, nukta au mstari wa chini', passwordsDiffer: 'Nywila hazilingani', termsRequired: 'Tafadhali kubali masharti ili kuendelea'
    }
  };
  function t(key) {
    const v = (T[S.lang] || T.en)[key];
    const args = Array.prototype.slice.call(arguments, 1);
    return typeof v === 'function' ? v.apply(null, args) : v;
  }

  /* ---------------------------------------------------------------- shared bits */
  const USERNAME_RE = /^[A-Za-z0-9._]{6,20}$/;
  const arcs = '<svg class="arcs" viewBox="0 0 300 300" aria-hidden="true">' +
    '<circle cx="300" cy="300" r="250" stroke="rgba(207,224,234,.55)"/><circle cx="300" cy="300" r="212" stroke="rgba(207,224,234,.5)"/>' +
    '<circle cx="300" cy="300" r="174" stroke="rgba(207,224,234,.55)"/><circle cx="300" cy="300" r="136" stroke="#cfe0ea"/>' +
    '<circle cx="300" cy="300" r="98" stroke="rgba(255,255,255,.18)"/></svg>';
  /** EN | SW switch — the same control as on the Unlock screen. */
  const langPill = () => '<div class="lang-switch" role="group" aria-label="Language">' +
    '<button class="' + (S.lang === 'en' ? 'on' : '') + '" data-action="unlockLang" data-lang="en">EN</button>' +
    '<button class="' + (S.lang === 'sw' ? 'on' : '') + '" data-action="unlockLang" data-lang="sw">SW</button></div>';
  const backBtn = (action) => '<button class="auth-back" data-action="' + (action || 'back') + '" aria-label="Back">' + ic('arrowLeft') + '</button>';
  /** Logo as on the original LandingPage: the Exim logo floating on the photo background. */
  const brandHero = '<div class="lp-hero"><img class="lp-logo" src="assets/img/logo.svg" alt="Exim Bank – Innovation is life"></div>';
  /** +255 754 123 678 → +255 75* *** 678 */
  const maskedPhone = (p) => { const d = A.digits(p).replace(/^0/, '255'); return '+255 ' + d.slice(3, 5) + '* *** ' + d.slice(-3); };

  function tf(o) {
    return '<label class="tf" id="tf-' + o.id + '">' +
      '<span class="tf-label">' + esc(o.label) + '</span>' +
      '<span class="tf-box">' + (o.pre ? '<span class="tf-pre">' + o.pre + '</span>' : '') +
      '<input class="tf-input' + (o.mono ? ' mono' : '') + '" id="' + o.id + '" type="' + (o.type || 'text') + '"' +
      (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + ' autocomplete="' + (o.autocomplete || 'off') + '" value="' + esc(o.value || '') + '"' +
      (o.type === 'date' ? ' max="' + new Date().toISOString().slice(0, 10) + '"' : '') + '>' +
      (o.eye ? '<button type="button" class="tf-btn" data-action="authEye" data-for="' + o.id + '" aria-label="Show password">' + ic('eye') + '</button>' : '') +
      '</span>' + '<span class="tf-err" id="err-' + o.id + '"></span></label>';
  }
  function setErr(id, msg) {
    const box = $('#tf-' + id), err = $('#err-' + id);
    if (!box) return !msg;
    box.classList.toggle('error', !!msg);
    err.textContent = msg || '';
    return !msg;
  }
  const val = (id) => { const el = $('#' + id); return el ? el.value.trim() : ''; };
  function ageOn(iso) {
    const b = new Date(iso), n = new Date();
    let age = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
    return age;
  }

  function setLang(l) {
    S.lang = l;
    store.set('lang', l);
    document.documentElement.lang = l;
    renderCurrent();
  }
  function renderCurrent() {
    const cur = Router.current();
    if (renderers[cur]) renderers[cur]();
  }

  /* =====================================================================
     WELCOME
     ===================================================================== */
  function renderWelcome() {
    $('#screen-welcome').innerHTML =
      '<div class="auth-top lp-top"><div class="auth-bar"><span></span>' + langPill() + '</div>' +      '<div class="lp-hero"><img class="lp-logo" src="assets/img/logo.svg" alt="Exim Bank – Innovation is life"></div></div>' +
      '<div class="auth-card">' +
      '<h1 class="auth-title">' + t('welcomeTitle') + '</h1><p class="auth-hint">' + t('welcomeHint') + '</p>' +
      '<div class="choices">' +
      '<button class="choice choice-soft" data-action="goLogin"><span class="ch-ic">' + ic('user') + '</span><span class="ch-txt"><b>' + t('haveTitle') + '</b><span>' + t('haveText') + '</span></span>' + ic('chevronRight') + '</button>' +
      '<button class="choice choice-soft" data-action="openAccount"><span class="ch-ic">' + ic('userPlus') + '</span><span class="ch-txt"><b>' + t('newTitle') + '</b><span>' + t('newText') + '</span></span>' + ic('chevronRight') + '</button>' +
      '<button class="choice choice-soft" data-action="unlockMore" data-title="otherTitle"><span class="ch-ic">' + ic('cards') + '</span><span class="ch-txt"><b>' + t('otherTitle') + '</b><span>' + t('otherText') + '</span></span>' + ic('chevronRight') + '</button>' +
      '</div>' +
      '</div>';
  }

  /* =====================================================================
     SIGN IN
     ===================================================================== */
  function renderLogin() {
    const n = cfg().minPasswordLength;
    $('#screen-login').innerHTML =
      '<div class="auth-top">' + arcs + '<div class="auth-bar">' + backBtn() + langPill() + '</div>' + brandHero + '</div>' +
      '<div class="auth-card"><div class="auth-scroll">' +
      '<h1 class="auth-title">' + t('signInTitle') + '</h1><p class="auth-hint">' + t('signInHint') + '</p>' +
      '<div class="form-gap" style="margin-top:20px">' +
      tf({ id: 'lgUser', label: t('username'), autocomplete: 'username', value: S.loginUser || '' }) +
      tf({ id: 'lgPass', label: t('password'), type: 'password', autocomplete: 'current-password', hint: t('passwordHint', n), eye: true }) +
      '<div class="auth-links"><button data-action="wizard" data-mode="forgotUsername">' + t('forgotUsername') + '</button><button data-action="wizard" data-mode="forgotPassword">' + t('forgotPassword') + '</button></div>' +
      '</div></div>' +
      '<div class="auth-foot"><button class="btn btn-primary btn-block" id="lgGo" data-action="loginGo" disabled>' + t('next') + ic('arrowRight') + '</button></div>' +
      '</div>';
    const u = $('#lgUser'), p = $('#lgPass');
    const check = (field) => {
      if (field === 'u' || field === 'all') setErr('lgUser', u.value.trim() ? '' : t('usernameRequired'));
      if (field === 'p' || field === 'all') setErr('lgPass', !p.value ? t('passwordRequired') : p.value.length < n ? t('passwordTooShort', n) : '');
    };
    const ready = () => { $('#lgGo').disabled = !(u.value.trim() && p.value.length >= n); };
    u.addEventListener('input', () => { if ($('#tf-lgUser').classList.contains('error')) check('u'); ready(); });
    p.addEventListener('input', () => { if ($('#tf-lgPass').classList.contains('error')) check('p'); ready(); });
    u.addEventListener('blur', () => { if (u.value) check('u'); });
    p.addEventListener('blur', () => { if (p.value) check('p'); });
    [u, p].forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loginGo(); } }));
    ready();
  }

  async function loginGo() {
    const u = val('lgUser'), p = $('#lgPass').value, n = cfg().minPasswordLength;
    const ok = setErr('lgUser', u ? '' : t('usernameRequired')) & setErr('lgPass', !p ? t('passwordRequired') : p.length < n ? t('passwordTooShort', n) : '');
    if (!ok) { shake($('#tf-lgUser').classList.contains('error') ? $('#tf-lgUser .tf-box') : $('#tf-lgPass .tf-box')); return; }
    S.loginUser = u;
    A.showLoader(t('signingIn'), '');
    await wait(cfg().loginDelayMs);
    A.hideLoader();
    A.log('signed in as ' + u + ' → SMS code');
    openOtp({ phone: S.user.phone, onVerified: bindDevice });
  }

  /**
   * Existing MyExim customer on a new or reinstalled phone: username + password + SMS code bind this
   * phone, then they sign in on the PIN pad with the mPIN they already have. Fingerprint starts
   * off on a new phone (the PIN pad offers to set it up).
   */
  function bindDevice() {
    S.knownDevice = true;
    store.set('knownUser', true);
    S.user.biometricEnabled = false;
    store.set('bio', false);
    S.pinAttempts = 0;
    A.log('phone bound to ' + (S.loginUser || S.user.username) + ' → PIN pad');
    Router.set(['welcome', 'unlock'], 'fade');
    setTimeout(() => toast(t('phoneVerified')), 350);
  }

  /* =====================================================================
     SMS CODE (used by sign in and by every wizard)
     ===================================================================== */
  let resendTimer = null;
  function otpHtml(phone) {
    return '<div class="otp">' + Array.from({ length: cfg().otpLength }, (_, i) =>
      '<input type="text" inputmode="numeric" maxlength="' + cfg().otpLength + '" aria-label="Digit ' + (i + 1) + '"' + (i ? '' : ' autocomplete="one-time-code"') + '>').join('') + '</div>' +
      '<p class="otp-msg"></p><p class="resend"></p>';
  }
  /** The OTP boxes on the screen being shown (sign-in and the wizards each render their own). */
  const otpScope = () => { const sh = document.querySelector('.sheet-wrap.open .otp'); return sh ? sh.closest('.sheet') : $('#screen-' + Router.current()); };
  const otpEl = (sel) => otpScope().querySelector(sel);
  const otpInputs = () => $$('.otp input', otpScope());
  const otpCode = () => otpInputs().map((i) => i.value).join('');

  /** Wires the OTP boxes inside `root`. onChange(complete) after every change. */
  function bindOtp(onChange, o) {
    o = o || {};
    const inputs = otpInputs();
    const fill = (from, ds) => {
      ds.split('').slice(0, inputs.length - from).forEach((d, i) => { inputs[from + i].value = d; });
      inputs[Math.min(from + ds.length, inputs.length - 1)].focus();
    };
    inputs.forEach((input, i) => {
      input.addEventListener('focus', () => input.select());
      input.addEventListener('input', () => {
        const ds = A.digits(input.value);
        otpEl('.otp').classList.remove('error');
        otpEl('.otp-msg').textContent = '';
        if (ds.length > 1) fill(i, ds);
        else { input.value = ds; if (ds && inputs[i + 1]) inputs[i + 1].focus(); }
        onChange(otpCode().length === inputs.length);
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && inputs[i - 1]) { inputs[i - 1].value = ''; inputs[i - 1].focus(); onChange(false); }
        if (e.key === 'Enter') { e.preventDefault(); onChange(otpCode().length === inputs.length, true); }
      });
      input.addEventListener('paste', (e) => {
        e.preventDefault();
        fill(0, A.digits((e.clipboardData || window.clipboardData).getData('text')));
        onChange(otpCode().length === inputs.length);
      });
    });
    startResend(o.seconds || cfg().otpResendSeconds, o.mmss);
    setTimeout(() => inputs[0] && inputs[0].focus(), 380);
  }
  /** mmss: show the countdown as 01:59 (the open-account sheet). */
  let lastResend = {};
  function startResend(seconds, mmss) {
    clearInterval(resendTimer);
    lastResend = { seconds: seconds, mmss: mmss };
    const el = otpEl('.resend');
    if (!el) return;
    const paint = () => { el.innerHTML = ic('clock') + '<span>' + (mmss ? t('secsLeft', String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')) : t('resendIn', seconds)) + '</span>'; };
    paint();
    resendTimer = setInterval(() => {
      seconds--;
      if (!document.body.contains(el)) { clearInterval(resendTimer); return; }
      if (seconds > 0) { paint(); return; }
      clearInterval(resendTimer);
      el.innerHTML = mmss ? '<button data-action="otpResend">' + t('resendCode') + '</button>' : '<span>' + t('didntGet') + '</span> <button data-action="otpResend">' + t('resend') + '</button>';
    }, 1000);
  }
  function stopResend() { clearInterval(resendTimer); }

  /** Resolves true when the code is accepted; shows the error on the boxes otherwise. */
  async function verifyOtp() {
    const code = otpCode();
    A.showLoader(t('verifying'), '');
    await wait(cfg().otpDelayMs);
    A.hideLoader();
    if (code === cfg().otpRejected) {
      otpEl('.otp').classList.add('error');
      shake(otpEl('.otp'));
      otpEl('.otp-msg').textContent = t('otpWrong');
      otpInputs().forEach((i) => { i.value = ''; });
      otpInputs()[0].focus();
      return false;
    }
    stopResend();
    A.log('SMS code accepted');
    return true;
  }

  function openOtp(o) {
    S.otp = o;
    Router.go('otp');
  }
  function renderOtp() {
    const o = S.otp;
    $('#screen-otp').innerHTML =
      '<div class="auth-top">' + arcs + '<div class="auth-bar">' + backBtn() + '<span></span></div>' + brandHero + '</div>' +
      '<div class="auth-card"><div class="auth-scroll">' +
      '<h1 class="auth-title">' + t('otpTitle') + '</h1><p class="auth-hint">' + t('otpHint') + ' <b style="color:var(--navy-900)">' + maskedPhone(o.phone) + '</b>.</p>' +
      otpHtml() + '</div>' +
      '</div>';
    bindOtp((complete) => { if (complete) otpGo(); });
  }
  /** Every SMS-code screen submits by itself once all the digits are in (no Continue button). */
  let otpBusy = false;
  async function otpGo() {
    if (otpBusy || otpCode().length < cfg().otpLength) return;
    otpBusy = true;
    const ok = await verifyOtp();
    otpBusy = false;
    if (ok) S.otp.onVerified();
  }

  /**
   * Forgot / blocked mPIN on this phone: the customer is already known here, so no account details —
   * one SMS code to the registered number (it submits by itself), then the standard Create PIN screen.
   */
  function resetPin() {
    A.closeAllSheets();
    let busy = false;
    A.openSheet({
      id: 'pinOtp', dismissible: false,
      html: '<div class="sheet-head"><h3>' + t('fpinTitle') + '</h3><button data-action="closeSheet" data-id="pinOtp">' + t('cancel') + '</button></div>' +
        '<p class="oa-otp-text">' + t('fpinHint') + ' <b>' + maskedPhone(S.user.phone) + '</b></p>' + otpHtml(),
      onMount: () => bindOtp(async (complete) => {
        if (!complete || busy) return;
        busy = true;
        const ok = await verifyOtp();
        busy = false;
        if (!ok) return;
        A.closeSheet('pinOtp', true);
        A.log('mPIN reset: phone verified → create PIN');
        startPinSetup('reset');
      }, { seconds: 120, mmss: true }),
      onClose: () => stopResend()
    });
  }

  /* =====================================================================
     CREATE mPIN  (set-up after sign in, or reset after "Forgot PIN")
     ===================================================================== */
  function startPinSetup(mode) {
    S.pinSetup = { mode: mode, first: null, pin: '', busy: false, error: '' };
    Router.go('create-pin');
  }
  function renderCreatePin() {
    const p = S.pinSetup;
    const title = p.first ? t('confirmPin') : (p.mode === 'reset' ? t('newPin') : t('createPin'));
    const sub = p.first ? t('confirmPinHint') : t('createPinHint');
    $('#screen-create-pin').innerHTML =
      '<div class="auth-top">' + arcs + '<div class="auth-bar">' + backBtn('pinSetupBack') + '<span class="wz-step">' + (p.mode === 'reset' ? t('resetPin') : 'MyExim') + '</span></div>' + brandHero + '</div>' +
      '<div class="auth-card"><div class="pin-page"><div class="pin-head">' +
      '<h2>' + title + '</h2><p class="pin-sub2">' + sub + '</p></div>' +
      '<div class="pin-dots" id="setupDots">' + '<span></span>'.repeat(cfg().pinLength) + '</div>' +
      '<p class="pin-msg' + (p.error ? ' error' : '') + '" id="setupMsg">' + esc(p.error) + '</p>' +
      '<div class="keypad" id="setupKeypad"></div></div></div>';
    keypad($('#setupKeypad'), 'bio', setupKey);
  }
  function setupKey(k) {
    const p = S.pinSetup;
    if (!p || p.busy) return;
    if (k === 'bio') {
      if (!S.user.biometricEnabled) { notEnrolled(); return; }
      toast(t('fpUseDigits'));                               // a fingerprint can't create the PIN itself
      return;
    }
    if (k === 'del') p.pin = p.pin.slice(0, -1);
    else if (/^\d$/.test(k) && p.pin.length < cfg().pinLength) { p.pin += k; p.error = ''; $('#setupMsg').textContent = ''; }
    else return;
    $$('#setupDots span').forEach((d, i) => d.classList.toggle('on', i < p.pin.length));
    if (p.pin.length === cfg().pinLength) { p.busy = true; setTimeout(setupComplete, 220); }
  }
  function setupComplete() {
    const p = S.pinSetup;
    p.busy = false;
    if (p.first === null) { p.first = p.pin; p.pin = ''; renderCreatePin(); return; }
    if (p.pin !== p.first) {
      p.first = null; p.pin = ''; p.error = t('pinMismatch');
      renderCreatePin();
      shake($('#setupDots'));
      return;
    }
    S.user.mpin = p.pin;
    store.set('mpin', p.pin);
    S.pinAttempts = 0;
    S.pinBlocked = false;
    A.log('mPIN ' + (p.mode === 'reset' ? 'reset' : 'created'));
    if (p.mode === 'setup' || p.mode === 'register') {
      if (store.get('bio', null) === true) { finishSignIn(); return; }   // fingerprint already enabled from this screen
      Router.go('bio'); return;
    }
    showDialog({
      ring: 'ok', icon: 'check', title: t('pinChanged'), html: t('pinChangedText'), dismissible: false,
      actions: [{ label: t('continue'), kind: 'primary', onClick: () => Router.home('fade') }]
    });
  }

  /* =====================================================================
     BIOMETRICS
     ===================================================================== */
  function renderBio() {
    $('#screen-bio').innerHTML =
      '<div class="auth-top">' + arcs + '<div class="auth-bar"><span></span><span class="wz-step">MyExim</span></div>' +
      brandHero + '<div class="bio-hero-badge"><span class="bio-badge">' + ic('fingerprint') + '</span></div></div>' +
      '<div class="auth-card">' +
      '<div class="bio-hero"><h2>' + t('bioTitle') + '</h2><p>' + t('bioText') + '</p>' +
      '<ul><li>' + ic('check') + t('bio1') + '</li><li>' + ic('check') + t('bio2') + '</li><li>' + ic('check') + t('bio3') + '</li></ul></div>' +
      '<div class="auth-foot"><button class="btn btn-primary btn-block" data-action="bioEnable">' + t('enable') + '</button>' +
      '<button class="btn btn-ghost btn-block" data-action="bioLater">' + t('later') + '</button></div></div>';
  }
  async function bioEnable() {
    const ok = await Pay.fingerprint(t('bioConfirm'));
    if (!ok) return;
    S.user.biometricEnabled = true;
    store.set('bio', true);
    toast(t('bioOn'));
    if (S.bioCtx) { returnFromEnrol(true); return; }
    finishSignIn();
  }

  /**
   * Fingerprint key tapped before a fingerprint is enrolled: explain, then (if accepted) open the
   * Biometric unlock screen. After Enable / Later the customer comes back to the same PIN screen.
   * after(enrolled) runs once back (e.g. reopen the payment PIN sheet).
   */
  function notEnrolled(after) {
    showDialog({
      tone: 'warn', icon: 'fingerprint', title: t('fpNotSetTitle'), html: esc(t('fpNotSetText')),
      actions: [
        { label: t('fpSetUp'), kind: 'primary', onClick: () => { A.closeAllSheets(); S.bioCtx = { after: after || null }; Router.go('bio'); } },
        { label: t('fpNotNow'), kind: 'ghost', onClick: () => { if (after) after(false); } }
      ]
    });
  }
  function returnFromEnrol(enrolled) {
    const ctx = S.bioCtx;
    S.bioCtx = null;
    Router.back();
    if (ctx && ctx.after) setTimeout(() => ctx.after(enrolled), 380);
  }
  function finishSignIn() {
    if (S.pinSetup && S.pinSetup.mode === 'register') {
      S.pinSetup = null;
      S.session = false;
      S.knownDevice = true;
      store.set('knownUser', true);
      A.log('registration complete → mPIN pad');
      Router.set(['welcome', 'unlock'], 'fade');
      setTimeout(() => toast(t('regSignIn')), 400);
      return;
    }
    S.session = true;
    S.knownDevice = true;
    store.set('knownUser', true);
    A.log('session started');
    window.Home.markLogin();
    Router.set(['home'], 'fade');
    setTimeout(() => toast(t('welcomeBack', S.user.firstName)), 400);
  }

  /* =====================================================================
     UNLOCK (returning customer on this device)
     ===================================================================== */
  let unlockPin = '', unlockBusy = false;
  function greetKey() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  function renderUnlock() {
    unlockPin = '';
    $('#screen-unlock').innerHTML =
      '<header class="unlock-head">' + arcs +
      '<div class="unlock-top"><span class="brand-word">EXIM BANK</span>' +
      '<div class="lang-switch" role="group" aria-label="Language"><button class="' + (S.lang === 'en' ? 'on' : '') + '" data-action="unlockLang" data-lang="en">EN</button>' +
      '<button class="' + (S.lang === 'sw' ? 'on' : '') + '" data-action="unlockLang" data-lang="sw">SW</button></div></div>' +
      '<div class="unlock-id"><div class="unlock-av">' + esc(S.user.firstName[0]) + '<span class="unlock-lock">' + ic('lock') + '</span></div>' +
      '<div class="unlock-who"><p class="greet-sm">' + t(greetKey()) + ',</p><p class="name-lg">' + esc(S.user.firstName) + '</p>' +
      '<p class="unlock-sub">' + t('unlockSub') + '</p>' +
      '</div></div></header>' +
      '<div class="unlock-body"><section class="unlock-card"><div class="uc-pin">' +
      '<span class="uc-ic">' + ic('shieldCheck') + '</span><p class="pin-label">' + t('enterPin') + '</p>' +
      '<p class="pin-hint">' + t(S.user.biometricEnabled ? 'pinHintBio' : 'pinHint') + '</p>' +
      '<div class="pin-dots" id="unlockDots">' + '<span></span>'.repeat(cfg().pinLength) + '</div>' +
      '<p class="pin-msg" id="unlockMsg"></p></div>' +
      '<div class="keypad" id="unlockKeypad"></div></section></div>' +
      '<nav class="unlock-dock" aria-label="More options">' +
      '<button class="dock-link" data-action="forgotPin">' + ic('key') + '<span>' + t('forgotPin').replace('?', '') + '</span></button>' +
      '<button class="dock-pay" data-action="unlockScan" aria-label="' + t('scanToPay') + '"><span class="dock-fab">' + ic('scan') + '</span><span>' + t('payLabel') + '</span></button>' +
      '<button class="dock-link" data-action="unlockMore">' + ic('more') + '<span>' + t('more') + '</span></button></nav>';
    keypad($('#unlockKeypad'), 'bio', unlockKey);
    if (S.pinBlocked) { const m = $('#unlockMsg'); m.className = 'pin-msg error'; m.textContent = t('blockedTitle'); }
  }
  function unlockDots(error) {
    const dots = $('#unlockDots');
    if (!dots) return;
    Array.from(dots.children).forEach((d, i) => d.classList.toggle('on', i < unlockPin.length));
    dots.classList.toggle('error', !!error);
  }
  function unlockKey(k) {
    if (unlockBusy) return;
    if (S.pinBlocked) { showUnlockBlocked(); return; }
    if (k === 'bio') { if (S.user.biometricEnabled) unlockBio(); else notEnrolled(); return; }
    if (k === 'del') unlockPin = unlockPin.slice(0, -1);
    else if (/^\d$/.test(k) && unlockPin.length < cfg().pinLength) unlockPin += k;
    else return;
    unlockDots();
    if (unlockPin.length === cfg().pinLength) unlockVerify();
  }
  async function unlockVerify() {
    unlockBusy = true;
    const msg = $('#unlockMsg');
    msg.className = 'pin-msg';
    msg.textContent = '';
    A.showLoader(S.lang === 'sw' ? 'Inathibitisha…' : 'Verifying…', '');
    await wait(600);
    A.hideLoader();
    if (unlockPin === S.user.mpin) {
      unlockBusy = false;
      S.pinAttempts = 0;
      A.log('unlocked with mPIN');
      finishSignIn();
      return;
    }
    const left = Pay.pinFailed();
    unlockDots(true);
    shake($('#unlockDots'));
    await wait(450);
    unlockPin = '';
    unlockDots();
    unlockBusy = false;
    if (left <= 0) { msg.className = 'pin-msg error'; msg.textContent = t('blockedTitle'); showUnlockBlocked(); return; }
    msg.className = 'pin-msg error';
    msg.textContent = t('wrongPin', left);
  }
  function showUnlockBlocked() {
    showDialog({
      tone: 'danger', icon: 'lock', title: t('blockedTitle'), html: t('blockedText'), extra: Pay.attemptMeter(),
      actions: [{ label: t('resetPin'), kind: 'primary', onClick: () => A.actions.forgotPin() }, { label: t('cancel'), kind: 'ghost' }]
    });
  }
  async function unlockBio() {
    unlockBusy = true;
    const ok = await Pay.fingerprint(t('unlockBio'));
    unlockBusy = false;
    if (!ok) return;
    unlockPin = '1234'.slice(0, cfg().pinLength);
    unlockDots();
    S.pinAttempts = 0;
    A.log('unlocked with fingerprint');
    finishSignIn();
  }

  /* =====================================================================
     WIZARDS
     ===================================================================== */
  const WIZARDS = {
    register: { title: 'regTitle', hint: 'regHint', steps: ['identify', 'otp', 'credentials'] },
    forgotUsername: { title: 'fuTitle', hint: 'fuHint', steps: ['identify', 'otp'], done: 'fuDone' },
    forgotPassword: { title: 'fpTitle', hint: 'fpHint', steps: ['identify', 'otp', 'newPassword'], done: 'fpDone' }
  };

  function openWizard(mode, preset) {
    S.wz = { mode: mode, step: 0, data: Object.assign({ idBy: 'account', terms: false }, preset) };
    if (Router.current() === 'wizard') renderWizard(); else Router.go('wizard');
  }

  function stepTexts(name) {
    const w = WIZARDS[S.wz.mode];
    switch (name) {
      case 'otp': return [t('otpTitle'), t('otpHint') + ' ' + maskedPhone(S.user.phone) + '.'];
      case 'identify': return [t(w.title), t(w.hint)];
      case 'credentials': return [t('credTitle'), t('credHint')];
      case 'newPassword': return [t('npTitle'), t('npHint')];
    }
    return ['', ''];
  }

  function renderWizard() {
    const wz = S.wz, w = WIZARDS[wz.mode];
    if (wz.step >= w.steps.length) { renderWizardDone(); return; }
    const name = w.steps[wz.step], tx = stepTexts(name), n = w.steps.length;
    $('#screen-wizard').innerHTML =
      '<div class="auth-top">' + arcs +
      '<div class="auth-bar">' + backBtn('wzBack') + '<span class="wz-step">' + t('stepOf', wz.step + 1, n) + '</span></div>' +
      '<div class="wz-progress">' + Array.from({ length: n }, (_, i) => '<span class="' + (i <= wz.step ? 'on' : '') + '"></span>').join('') + '</div>' +
      brandHero + '</div>' +
      '<div class="auth-card wz-card"><h1 class="auth-title">' + esc(tx[0]) + '</h1><p class="auth-hint">' + esc(tx[1]) + '</p>' +
      '<div class="wz-body" id="wzBody">' + stepBody(name) + '</div>' +
      (name === 'otp' ? '' : '<div class="wz-foot"><button class="btn btn-primary btn-block" id="wzNext" data-action="wzNext">' + stepButton(name) + '</button></div>') + '</div>';
    Icons.hydrate($('#screen-wizard'));
    stepBind(name);
  }

  function stepButton(name) {
    if (name === 'credentials') return t('register');
    if (name === 'newPassword') return t('savePassword');
    return t('next') + ic('arrowRight');
  }

  function segHtml(key, opts) {
    return '<div class="seg" style="margin-bottom:14px">' + opts.map((o) =>
      '<button class="' + (S.wz.data[key] === o[0] ? 'on' : '') + '" data-action="wzSeg" data-key="' + key + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>';
  }
  function termsHtml(label) {
    return '<button class="check-row' + (S.wz.data.terms ? ' on' : '') + '" id="wzTerms" data-action="wzTerms" style="margin-top:14px"><span class="box">' + ic('check') + '</span><span>' + esc(label) + '</span></button>' +
      '<p class="field-err" id="err-terms" style="margin-top:8px"></p>';
  }
  function rulesHtml() {
    return '<ul class="rules" id="pwRules" hidden>' +
      [['length', t('ruleLength', cfg().minPasswordLength)], ['upper', t('ruleUpper')], ['lower', t('ruleLower')], ['digit', t('ruleDigit')]]
        .map((r) => '<li data-rule="' + r[0] + '">' + ic('check') + r[1] + '</li>').join('') + '</ul>';
  }
  const RULES = {
    length: (v) => v.length >= cfg().minPasswordLength, upper: (v) => /[A-Z]/.test(v), lower: (v) => /[a-z]/.test(v), digit: (v) => /\d/.test(v)
  };

  function stepBody(name) {
    const d = S.wz.data;
    switch (name) {
      case 'otp':
        return otpHtml();
      case 'identify':
        return (S.wz.mode === 'forgotPassword' ? '<div style="margin-bottom:14px">' + tf({ id: 'wzUser', label: t('username'), value: d.username || S.loginUser || '' }) + '</div>' : '') +
          segHtml('idBy', [['account', t('byAccount')], ['customer', t('byCustomer')]]) + '<div class="form-gap">' +
          tf({ id: 'wzId', label: d.idBy === 'account' ? t('byAccount') : t('byCustomer'), inputmode: 'numeric', mono: true, max: d.idBy === 'account' ? 10 : 6,
            placeholder: d.idBy === 'account' ? 'e.g. 0011063284' : 'e.g. 011063', hint: d.idBy === 'account' ? t('accountHint') : t('customerHint'), value: d.idNo }) +
          tf({ id: 'wzDob', label: t('dob'), type: 'date', value: d.dob }) + '</div>';
      case 'credentials':
        return '<div class="form-gap">' +
          tf({ id: 'wzNewUser', label: t('username'), hint: t('usernameRule'), value: d.newUser }) +
          tf({ id: 'wzPw', label: t('password'), type: 'password', eye: true, autocomplete: 'new-password' }) + rulesHtml() +
          tf({ id: 'wzPw2', label: t('confirmPassword'), type: 'password', eye: true, autocomplete: 'new-password' }) + '</div>' +
          termsHtml(t('acceptMyExim'));
      case 'newPassword':
        return '<div class="form-gap">' +
          tf({ id: 'wzPw', label: t('newPassword'), type: 'password', eye: true, autocomplete: 'new-password' }) + rulesHtml() +
          tf({ id: 'wzPw2', label: t('confirmNew'), type: 'password', eye: true, autocomplete: 'new-password' }) + '</div>';
    }
    return '';
  }

  /**
   * The rule for each wizard field. Returns the message to show in red, or '' when the value is fine.
   * Used while typing / on leaving a field and again on Next, so both always agree.
   */
  function fieldError(id) {
    const d = S.wz.data, c = cfg(), v = val(id);
    switch (id) {
      case 'wzDob': return !v ? t('required') : ageOn(v) < c.minAge ? t('ageInvalid', c.minAge) : '';
      case 'wzUser': return v ? '' : t('usernameRequired');
      case 'wzId': return d.idBy === 'account' ? (/^\d{10}$/.test(A.digits(v)) ? '' : t('accountInvalid')) : (/^\d{6}$/.test(A.digits(v)) ? '' : t('customerInvalid'));
      case 'wzNewUser': return USERNAME_RE.test(v) ? '' : t('usernameInvalid');
      case 'wzPw2': { const pw2 = $('#wzPw2').value; return pw2 && pw2 !== $('#wzPw').value ? t('passwordsDiffer') : ''; }
    }
    return '';
  }

  /** Errors appear in red only when what was entered breaks a rule: on leaving the field, then live until fixed. */
  function bindFieldChecks() {
    $$('#wzBody .tf-input').forEach((input) => {
      if (input.id === 'wzPw') return;                               // the password shows its rules instead
      input.addEventListener('blur', () => { if (input.value) setErr(input.id, fieldError(input.id)); });
      input.addEventListener('input', () => { if ($('#tf-' + input.id).classList.contains('error')) setErr(input.id, fieldError(input.id)); });
    });
  }

  function stepBind(name) {
    const next = $('#wzNext');
    if (name === 'otp') {
      bindOtp((complete) => { if (complete) wzNext(); });
      return;
    }
    bindFieldChecks();
    if (name === 'credentials' || name === 'newPassword') {
      const upd = () => {
        const pw = $('#wzPw').value, pw2 = $('#wzPw2').value;
        let strong = true;
        $$('#pwRules li').forEach((li) => { const ok = RULES[li.dataset.rule](pw); li.classList.toggle('ok', ok); li.classList.toggle('bad', !ok); strong = strong && ok; });
        $('#pwRules').hidden = !pw || strong;                          // rules show only while the typed password breaks them
        if (pw2) setErr('wzPw2', fieldError('wzPw2'));
        const userOk = !$('#wzNewUser') || USERNAME_RE.test(val('wzNewUser'));
        next.disabled = !(strong && pw2 === pw && userOk && (name !== 'credentials' || S.wz.data.terms));
      };
      $$('#wzBody input').forEach((i) => i.addEventListener('input', upd));
      S.wz.refresh = upd;
      upd();
      return;
    }
    S.wz.refresh = null;
    $$('#wzBody input').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); wzNext(); } }));
    const first = $('#wzBody input');
    if (first && !first.value) setTimeout(() => first.focus(), 380);
  }

  /** Validates the step on screen and stores what was entered. Returns true when it can move on. */
  function stepValid(name) {
    const d = S.wz.data;
    let ok = true;
    const need = (id) => { const good = setErr(id, fieldError(id)); ok = ok && good; };
    switch (name) {
      case 'identify':
        if ($('#wzUser')) { d.username = val('wzUser'); need('wzUser'); }
        d.idNo = A.digits(val('wzId')); d.dob = val('wzDob');
        ['wzId', 'wzDob'].forEach(need);
        return ok;
      case 'credentials':
        d.newUser = val('wzNewUser');
        if (!USERNAME_RE.test(d.newUser)) setErr('wzNewUser', fieldError('wzNewUser'));
        return !$('#wzNext').disabled;
    }
    return true;
  }

  async function wzNext() {
    const wz = S.wz, w = WIZARDS[wz.mode], name = w.steps[wz.step];
    if ($('#wzNext') && $('#wzNext').disabled) return;
    if (name === 'otp') {
      if (otpBusy || otpCode().length < cfg().otpLength) return;
      otpBusy = true;
      const ok = await verifyOtp();
      otpBusy = false;
      if (!ok) return;
    } else if (!stepValid(name)) {
      const bad = $('#wzBody .tf.error .tf-box');
      if (bad) shake(bad);
      return;
    }
    if (name === 'credentials') {
      S.loginUser = wz.data.newUser;
      A.showLoader(t('creating'), '');
      await wait(900);
      A.hideLoader();
      A.log('MyExim login created for ' + wz.data.newUser + ' → create PIN');
      startPinSetup('register');
      setTimeout(() => toast(t('regCreated')), 350);
      return;
    }
    if (name === 'newPassword') {
      A.showLoader(S.lang === 'sw' ? 'Inatuma…' : 'Submitting…', '');
      await wait(900);
      A.hideLoader();
    }
    wz.step++;
    A.log('wizard ' + wz.mode + ' → step ' + (w.steps[wz.step] || 'done'));
    renderWizard();
    $('#wzBody') && ($('#wzBody').scrollTop = 0);
  }

  function renderWizardDone() {
    const wz = S.wz, w = WIZARDS[wz.mode];
    let text = '', actions = '';
    switch (wz.mode) {
      case 'forgotUsername':
        text = esc(t('fuDoneText')) + ' <b>' + maskedPhone(S.user.phone) + '</b>.';
        actions = '<button class="btn btn-primary btn-block" data-action="wzFinish" data-to="login">' + t('backToSignIn') + '</button>' +
          '<button class="btn btn-ghost btn-block" data-action="wizard" data-mode="forgotPassword">' + t('fpToo') + '</button>';
        break;
      case 'forgotPassword':
        text = esc(t('fpDoneText'));
        actions = '<button class="btn btn-primary btn-block" data-action="wzFinish" data-to="login">' + t('backToSignIn') + '</button>';
        break;
    }
    $('#screen-wizard').innerHTML =
      '<div class="wz-done">' + A.ringBadge('ok', 'check') + '<h2>' + esc(t(w.done)) + '</h2><p>' + text + '</p></div>' +
      '<div class="wz-foot">' + actions + '</div>';
  }

  /* =====================================================================
     REGISTER
     ===================================================================== */
  const renderers = {
    welcome: renderWelcome, login: renderLogin, otp: renderOtp, 'create-pin': renderCreatePin,
    bio: renderBio, unlock: renderUnlock, wizard: renderWizard
  };

  A.module({
    screens: {
      welcome: { enter: renderWelcome },
      login: { enter: renderLogin },
      otp: { enter: renderOtp, leave: stopResend },
      'create-pin': { enter: renderCreatePin },
      bio: { enter: renderBio },
      unlock: { enter: () => { renderUnlock(); } },
      wizard: { enter: renderWizard, leave: stopResend }
    },
    actions: {
      // I have an Exim Bank account: this phone already knows them → PIN pad; otherwise ask whether they have MyExim login
      goLogin: () => {
        if (S.knownDevice) { Router.go('unlock'); return; }
        const choice = (action, icon, title, text, accent) => '<button class="choice' + (accent ? ' accent' : '') + '" data-action="' + action + '"><span class="ch-ic">' + ic(icon) + '</span><span class="ch-txt"><b>' + esc(title) + '</b><span>' + esc(text) + '</span></span>' + ic('chevronRight') + '</button>';
        A.openSheet({
          id: 'haveAcc',
          html: '<div class="sheet-head"><h3>' + t('haveSheet') + '</h3><button data-action="closeSheet" data-id="haveAcc">' + t('cancel') + '</button></div>' +
            '<p class="sheet-sub">' + t('haveSheetSub') + '</p><div class="choices have-choices">' +
            choice('haveMyExim', 'key', t('useMyExim'), t('useMyEximText')) +
            choice('noMyExim', 'userPlus', t('noMyExim'), t('noMyEximText'), true) + '</div>'
        });
      },
      haveMyExim: () => { A.closeSheet('haveAcc', true); Router.go('login'); },
      noMyExim: () => { A.closeSheet('haveAcc', true); openWizard('register'); },
      authLang: () => pickSheet({
        id: 'lang', title: S.lang === 'sw' ? 'Lugha' : 'Language',
        items: [{ id: 'en', badge: 'EN', title: 'English', sel: S.lang === 'en' }, { id: 'sw', badge: 'SW', title: 'Kiswahili', sel: S.lang === 'sw' }],
        onPick: (it) => setLang(it.id)
      }),
      unlockLang: (el) => setLang(el.dataset.lang),
      // Scan to Pay from the lock screen: the customer is verified with the mPIN (or fingerprint) first
      unlockScan: () => Pay.verify({
        title: t('verifyTitle'), sub: t('verifyScanSub'), bioText: t('verifyScanBio'),
        onSuccess: (method) => { A.log('verified for Scan to Pay (' + method + ')'); A.openers.scanPay(); },
        onBlocked: () => { renderUnlock(); showUnlockBlocked(); }
      }),
      authEye: (el) => {
        const input = $('#' + el.dataset.for);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        el.innerHTML = ic(show ? 'eyeOff' : 'eye');
        el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      },
      loginGo: () => loginGo(),
      otpResend: () => {
        otpInputs().forEach((i) => { i.value = ''; });
        startResend(lastResend.seconds || cfg().otpResendSeconds, lastResend.mmss);
        toast(t('resent'));
      },
      pinSetupBack: () => {
        const p = S.pinSetup;
        if (p && p.first !== null) { p.first = null; p.pin = ''; renderCreatePin(); return; }
        Router.back();
      },
      bioEnable: () => bioEnable(),
      bioLater: () => {
        if (S.bioCtx) { returnFromEnrol(false); return; }
        S.user.biometricEnabled = false; store.set('bio', false); finishSignIn();
      },
      forgotPin: () => resetPin(),
      resetPin: () => resetPin(),
      // Unlock → More: options for someone not yet signed in
      // Lock screen → More, and Welcome → Other services: the same list
      unlockMore: (el) => {
        const title = el && el.dataset.title ? t(el.dataset.title) : t('more');
        const row = (action, icon, title, sub) => '<button class="hub-item" data-action="' + action + '"><span class="prov">' + ic(icon) + '</span><span class="li-txt">' + esc(title) + '<small>' + esc(sub) + '</small></span>' + ic('chevronRight') + '</button>';
        A.openSheet({
          id: 'unlockMore',
          html: '<div class="sheet-head"><h3>' + title + '</h3><button data-action="closeSheet" data-id="unlockMore">' + t('cancel') + '</button></div><div class="hub-grid">' +
            row('moreCards', 'cards', t('cards'), t('cardsSub')) +
            row('moreCare', 'headset', t('care'), t('careSub')) +
            row('morePrivacy', 'shieldCheck', t('privacy'), t('privacySub')) +
            row('moreCalc', 'chart', t('calc'), t('calcSub')) + '</div>'
        });
      },
      moreCards: () => { A.closeSheet('unlockMore', true); window.Cards.open(); },
      moreCare: () => { A.closeSheet('unlockMore', true); window.Info.contact(); },
      morePrivacy: () => { A.closeSheet('unlockMore', true); Router.go('privacy'); },
      moreCalc: () => { A.closeSheet('unlockMore', true); Router.go('depcalc'); },
      moreSwitch: () => { A.closeSheet('unlockMore', true); A.actions.notMe(); },
      moreReset: () => { A.closeSheet('unlockMore', true); A.actions.resetDemo(); },
      notMe: () => showDialog({
        tone: 'info', icon: 'user', title: t('notMeTitle'), html: t('notMeText'),
        actions: [{ label: t('notMeOk'), kind: 'primary', onClick: forgetDevice }, { label: t('cancel'), kind: 'ghost' }]
      }),
      wizard: (el) => openWizard(el.dataset.mode),
      wzBack: () => {
        stopResend();
        if (S.wz.step > 0) { S.wz.step--; renderWizard(); } else Router.back();
      },
      wzNext: () => wzNext(),
      wzSeg: (el) => {
        const d = S.wz.data;
        if ($('#wzDob')) d.dob = val('wzDob');
        if ($('#wzUser')) d.username = val('wzUser');
        d[el.dataset.key] = el.dataset.v;
        d.idNo = '';
        renderWizard();
        setTimeout(() => { const i = $('#wzId'); if (i) i.focus(); }, 50);
      },
      wzTerms: (el) => {
        S.wz.data.terms = !S.wz.data.terms;
        el.classList.toggle('on', S.wz.data.terms);
        if ($('#err-terms')) $('#err-terms').textContent = '';
        if (S.wz.refresh) S.wz.refresh();
      },
      wzFinish: (el) => {
        const to = el.dataset.to;
        if (S.knownDevice) { Router.set(['unlock'], 'back'); return; }
        Router.set(to === 'login' ? ['welcome', 'login'] : ['welcome'], 'back');
      }
    },
    keys: {
      'create-pin': (k) => setupKey(k),
      unlock: (k) => unlockKey(k)
    }
  });

  function forgetDevice() {
    ['knownUser', 'mpin', 'bio'].forEach((k) => store.remove(k));
    S.knownDevice = false;
    S.session = false;
    S.user.mpin = A.DATA.user.mpin;
    S.user.biometricEnabled = A.DATA.user.biometricEnabled;
    A.log('device forgotten');
    Router.set(['welcome'], 'back');
  }

  window.Auth = {
    t: t, forgetDevice: forgetDevice, openWizard: openWizard, notEnrolled: notEnrolled,
    // shared with the open-account flow (openaccount.js)
    ui: { tf: tf, setErr: setErr, val: val, backBtn: backBtn, brandHero: brandHero, maskedPhone: maskedPhone, otpHtml: otpHtml, bindOtp: bindOtp, otpCode: otpCode, verifyOtp: verifyOtp, stopResend: stopResend }
  };
})();
