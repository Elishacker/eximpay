/* =========================================================================
   Exim Mobile — Scan & Pay  (from SanPay, the style reference)
   Scanner (real camera / demo camera / gallery) or Lipa Namba → merchant lookup
   → Pay merchant (amount) → Review → mPIN → receipt. Reachable from the Pay button on
   the dashboard and from "Scan to Pay" on the lock screen (after the mPIN / fingerprint check).
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, wait, money, fmt0, Router, S, openSheet, closeSheet, toast, shake, vibrate } = A;
  const SP = () => A.DATA.scanPay;
  const lipaFmt = (s) => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');   // 22 222 · 400 218 · 12 345 678
  const log = (m) => A.log('[ScanPay] ' + m);
  const timers = { scan: null };
  let scanToken = 0;          // cancels a QR lookup still running when the scanner pauses or closes
  let PROV = {};

  const qrById = (id) => SP().qrCodes.find((q) => q.id === id) || null;

  /* =====================================================================
      SCANNER
     Real camera on phones (getUserMedia + BarcodeDetector / jsQR); a demo camera that
     "sees" mock merchant QR stands everywhere else. Upload from Gallery reads a QR from a picture.
     A valid QR opens the Lipa Merchant sheet with the Lipa Namba filled in.
     ===================================================================== */
  function setScanState(st, msg) {
    const f = $('#scanFrame');
    f.classList.remove('seeing', 'detected', 'invalid');
    if (st !== 'idle') { void f.offsetWidth; f.classList.add(st); }
    const hint = $('#scanHint');
    hint.textContent = msg || "Point the camera at the merchant's QR code";
    hint.classList.toggle('error', st === 'invalid');
    $('#scanRetry').hidden = st !== 'invalid';
    S.scanState = st;
  }

  /** Real, scannable QR image (falls back to the mock pattern if the library isn't loaded). */
  function qrSvg(text) {
    if (window.qrcode) {
      try {
        const q = window.qrcode(0, 'M');
        q.addData(String(text));
        q.make();
        return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }).replace(/preserveAspectRatio="[^"]*"/, 'preserveAspectRatio="xMidYMid meet"');
      } catch (e) { /* fall back below */ }
    }
    return MockQR.svg(text);
  }

  /* ---------- real camera ---------- */
  let camStream = null, camLoop = null, detector = null, decodeCanvas = null;

  function useRealCamera() {
    const mode = SP().realCamera || 'auto';
    if (mode === 'never' || S.realCamFailed) return false;
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.isSecureContext) return false;
    if (mode === 'always') return true;
    return window.matchMedia && window.matchMedia('(pointer: coarse)').matches;   // phones & tablets
  }

  async function startRealCamera() {
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch (e) {
      log('camera unavailable: ' + e.name);
      S.realCamFailed = true;
      toast('Camera not available · showing demo camera');
      return false;
    }
    if (Router.current() !== 'scan') { stopRealCamera(); return false; }
    const v = $('#camVideo');
    v.srcObject = camStream;
    v.hidden = false;
    try { await v.play(); } catch (e) { /* autoplay is muted, should not fail */ }
    S.live = true;
    $('#screen-scan').classList.add('live');
    if ('BarcodeDetector' in window) {
      try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; }
    }
    applyTorch();
    scanLoop();
    return true;
  }

  function stopRealCamera() {
    clearTimeout(camLoop);
    camLoop = null;
    if (camStream) camStream.getTracks().forEach((t) => t.stop());
    camStream = null;
    S.live = false;
    const v = $('#camVideo');
    v.srcObject = null;
    v.hidden = true;
    $('#screen-scan').classList.remove('live');
  }

  function applyTorch() {
    if (!camStream) return;
    const track = camStream.getVideoTracks()[0];
    const caps = track && track.getCapabilities ? track.getCapabilities() : {};
    if (caps.torch) track.applyConstraints({ advanced: [{ torch: S.flash }] }).catch(() => {});
  }

  function scanLoop() {
    clearTimeout(camLoop);
    camLoop = setTimeout(async () => {
      if (!camStream || Router.current() !== 'scan') return;
      if (S.sheets.length || S.scanState === 'detected' || S.scanState === 'invalid') { scanLoop(); return; }
      const text = await decodeFrom($('#camVideo'), true);
      if (text && camStream && !S.sheets.length) onDecoded(text, 'camera');
      else scanLoop();
    }, 220);
  }

  /** Reads a QR code from a <video> frame or an <img>. Returns the text or null. */
  async function decodeFrom(src, centreCrop) {
    const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
    if (!sw || !sh) return null;
    let sx = 0, sy = 0, cw = sw, ch = sh;
    if (centreCrop) { const side = Math.min(sw, sh) * 0.8; sx = (sw - side) / 2; sy = (sh - side) / 2; cw = ch = side; }
    const scale = Math.min(1, 900 / Math.max(cw, ch));
    const w = Math.round(cw * scale), h = Math.round(ch * scale);
    decodeCanvas = decodeCanvas || document.createElement('canvas');
    decodeCanvas.width = w; decodeCanvas.height = h;
    const g = decodeCanvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, sx, sy, cw, ch, 0, 0, w, h);
    if (detector) {
      try { const codes = await detector.detect(decodeCanvas); if (codes.length) return codes[0].rawValue; } catch (e) { /* fall back to jsQR */ }
    }
    if (window.jsQR) {
      const img = g.getImageData(0, 0, w, h);
      const res = window.jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (res && res.data) return res.data;
    }
    return null;
  }

  /* ---------- scanner lifecycle ---------- */
  function startScanner() {
    $('#screen-scan').classList.toggle('flash-on', !!S.flash);
    setScanState('idle');
    if (useRealCamera()) {
      $('#qrSlot').innerHTML = '';
      startRealCamera().then((ok) => { if (!ok && Router.current() === 'scan') armCamera(); });
    } else {
      armCamera();
    }
  }
  /** Pause detection (sheet open, gallery picker open) without closing the camera. */
  function pauseScanning() {
    scanToken++;
    S.qrBusy = false;
    clearTimeout(timers.scan);
    timers.scan = null;
    clearTimeout(camLoop);
  }
  function stopScanner() {
    pauseScanning();
    stopRealCamera();
  }
  /** Resume after a sheet / picker closes: live camera keeps scanning, demo camera moves to the next merchant. */
  function resumeScanning() {
    if (Router.current() !== 'scan' || S.sheets.length || S.lipaBusy || S.qrBusy) return;
    setScanState('idle');
    if (S.live) scanLoop();
    else { if (!S.camera) S.camera = nextRotationQr(); armCamera(); }
  }

  /**
   * Demo camera: each time the scanner opens it "sees" the next merchant in scanPay.cameraRotation
   * (remembered across reloads). Tap the scan frame to step through every test QR code.
   */
  function nextRotationQr() {
    const list = (SP().cameraRotation || []).filter((id) => qrById(id));
    if (!list.length) return SP().qrCodes[0].id;
    let i = Number(A.store.get('cameraIdx', -1));
    i = (Number.isFinite(i) ? i + 1 : 0) % list.length;
    A.store.set('cameraIdx', i);
    return list[i];
  }

  /** Demo camera: shows the merchant's "Lipa kwa QR" stand inside the frame, then detects it. */
  function armCamera() {
    clearTimeout(timers.scan);
    if (S.live) return;
    const qr = qrById(S.camera);
    const slot = $('#qrSlot');
    slot.className = 'qr-slot';
    setScanState('idle');
    if (!qr) { slot.innerHTML = ''; return; }
    slot.innerHTML = '<div class="stand"><div class="stand-top">' + ic('scan') + 'Lipa kwa QR</div>' +
      '<div class="stand-qr">' + qrSvg(qr.payload) + '</div><div class="stand-name">' + esc(qr.label) + '</div></div>';
    timers.scan = setTimeout(() => {
      if (Router.current() !== 'scan' || S.sheets.length) return;
      setScanState('seeing', 'Hold steady…');
      timers.scan = setTimeout(() => onDecoded(qr.payload, 'camera'), A.DATA.config.scanDetectDelayMs);
    }, 700);
  }

  /** Parses the scanned text. Only EXIMPAY://LIPA?… payloads can be paid. */
  function parseQR(raw) {
    const scheme = SP().qrScheme;
    const s = String(raw || '').trim();
    const bad = { ok: false, reason: 'not_payment', message: "This QR code can't be used to pay" };
    if (s.toUpperCase().indexOf(scheme.toUpperCase() + '?') !== 0) return bad;
    const params = new URLSearchParams(s.slice(scheme.length + 1));
    const lipa = (params.get('n') || '').replace(/\D/g, '');
    const provider = params.get('p');
    if (!lipa || !provider) return bad;
    // Merchant QR codes are static: they only identify the merchant, never an amount.
    return { ok: true, lipa: lipa, provider: provider };
  }

  /**
   * A QR was read (camera, demo camera or gallery). The merchant is looked up straight away:
   * found → Pay merchant; not found / inactive → the error stays on the scanner, where the customer
   * can scan again, upload another picture or enter the Lipa Namba.
   */
  async function onDecoded(payload, via) {
    if (Router.current() !== 'scan') return;
    pauseScanning();
    S.lastCamera = S.camera;
    S.camera = null;
    const parsed = parseQR(payload);
    log('decoded (' + via + '): ' + payload);
    if (!parsed.ok) {
      vibrate([60, 40, 60]);
      setScanState('invalid', parsed.message);
      return;
    }
    vibrate(40);
    const my = ++scanToken;
    S.qrBusy = true;                         // keeps the camera paused while the lookup runs
    setScanState('seeing', 'Verifying merchant…');
    const res = await lookupMerchant(parsed.lipa, parsed.provider);
    if (my === scanToken) S.qrBusy = false;
    if (my !== scanToken || Router.current() !== 'scan') return;
    if (!res.ok) {
      vibrate([60, 40, 60]);
      setScanState('invalid', res.reason === 'inactive'
        ? res.merchant.name + ' can\'t receive payments right now'
        : 'No merchant found for this QR code. Scan another one or enter the Lipa Namba.');
      return;
    }
    setScanState('detected', res.merchant.name + ' · ' + res.provider.name);
    await wait(650);
    if (my !== scanToken || Router.current() !== 'scan') return;
    startPayment({ merchant: res.merchant, provider: res.provider, source: via === 'gallery' ? 'gallery' : 'qr' });
  }

  /** Demo camera: tapping the scan frame points it at the next test QR. Live camera: tap to scan again. */
  function nextCameraQr() {
    if (S.scanState === 'detected' || S.qrBusy || S.sheets.length) return;
    if (S.live) { setScanState('idle'); scanLoop(); return; }
    const list = SP().qrCodes;
    const i = list.findIndex((q) => q.id === (S.camera || S.lastCamera));
    S.camera = list[(i + 1) % list.length].id;
    log('camera → ' + S.camera);
    armCamera();
  }

  /* ---------- upload from gallery ---------- */
  function openGallery() {
    pauseScanning();
    const input = $('#galleryInput');
    input.value = '';
    let picked = false;
    input.onchange = () => { picked = true; if (input.files && input.files[0]) readGalleryImage(input.files[0]); else resumeScanning(); };
    // picker cancelled → no change event; resume when the page gets focus back
    window.addEventListener('focus', function back() {
      window.removeEventListener('focus', back);
      setTimeout(() => { if (!picked) resumeScanning(); }, 900);
    });
    input.click();
  }

  async function readGalleryImage(file) {
    if (Router.current() !== 'scan') return;
    const url = URL.createObjectURL(file);
    const slot = $('#qrSlot');
    slot.className = 'qr-slot photo';
    slot.innerHTML = '<img alt="">';
    setScanState('seeing', 'Reading QR code from picture…');
    const img = slot.querySelector('img');
    const loaded = await new Promise((res) => { img.onload = () => res(true); img.onerror = () => res(false); img.src = url; });
    const text = loaded ? await decodeFrom(img, false) : null;
    await wait(700);
    URL.revokeObjectURL(url);
    if (Router.current() !== 'scan') return;
    if (!loaded) { vibrate([60, 40, 60]); setScanState('invalid', "Couldn't open this picture. Try another one."); return; }
    if (!text) { vibrate([60, 40, 60]); setScanState('invalid', 'No QR code found in this picture. Try another one.'); return; }
    onDecoded(text, 'gallery');
  }

  /* =====================================================================
     MERCHANT LOOKUP (simulated API)
     ===================================================================== */
  async function lookupMerchant(lipa, providerId) {
    await wait(A.DATA.config.lookupDelayMs);
    const m = SP().merchants.find((x) => x.lipaNumber === lipa && (!providerId || x.providerId === providerId));
    if (!m) {
      log('lookup ' + lipa + ' → not found');
      return { ok: false, reason: 'not_found' };
    }
    if (m.status !== 'active') {
      log('lookup ' + lipa + ' → merchant ' + m.status);
      return { ok: false, reason: 'inactive', merchant: m };
    }
    log('lookup ' + lipa + ' → ' + m.name);
    return { ok: true, merchant: m, provider: PROV[m.providerId] };
  }

  /* =====================================================================
     LIPA MERCHANT — enter Lipa Namba (bottom sheet over the scanner)
     The customer types the number and taps the arrow (or Enter) to consent to the lookup:
     found → straight to Pay merchant; not found → error stays on the sheet.
     ===================================================================== */
  const LIPA_MIN = 5, LIPA_MAX = 10;
  let lipaToken = 0;
  const LIPA_HINT = 'Enter the number, then tap the arrow to verify the merchant';

  function openLipaSheet() {
    pauseScanning();
    if (S.scanState === 'seeing') setScanState('idle');
    openSheet({
      id: 'lipa',
      onClose: () => { lipaToken++; S.lipaBusy = false; resumeScanning(); },
      html:
        '<div class="ls-head"><span class="ls-ic">' + ic('bag') + '</span>' +
        '<div class="ls-title"><h3>Lipa Merchant</h3><p>Enter the merchant\'s Lipa Namba</p></div>' +
        '<button class="ls-close" data-action="closeSheet" data-id="lipa" aria-label="Close">' + ic('x') + '</button></div>' +
        '<label class="ls-label" for="lipaInput">Lipa Namba</label>' +
        '<div class="ls-field" id="lipaField">' +
        '<input class="ls-input" id="lipaInput" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="go" maxlength="' + LIPA_MAX + '" placeholder="e.g. 12345678">' +
        '<button class="ls-go" id="lipaGo" data-action="lipaGo" aria-label="Verify Lipa Namba" disabled>' + ic('arrowRight') + '</button>' +
        '</div>' +
        '<p class="ls-status" id="lipaStatus" aria-live="polite"></p>',
      onMount: (w) => {
        const input = w.querySelector('#lipaInput');
        setLipaStatus('hint', LIPA_HINT);
        input.addEventListener('input', () => {
          input.value = input.value.replace(/\D/g, '').slice(0, LIPA_MAX);
          lipaToken++;                       // cancel any lookup still running for the old number
          S.lipaBusy = false;
          setLipaStatus('hint', LIPA_HINT);
        });
        input.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          lipaGo();
        });
        setTimeout(() => input.focus(), 330);
      }
    });
  }

  /** Arrow tapped (or Enter): the customer consents to looking up this Lipa Namba. */
  function lipaGo() {
    const input = $('#lipaInput');
    if (!input || S.lipaBusy) return;
    if (input.value.length < LIPA_MIN) {
      setLipaStatus('error', 'Lipa Namba must have ' + LIPA_MIN + ' – ' + LIPA_MAX + ' digits');
      shake($('#lipaField'));
      input.focus();
      return;
    }
    lipaLookup();
  }

  /** kind: 'hint' | 'loading' | 'error' | 'ok' */
  function setLipaStatus(kind, text) {
    const st = $('#lipaStatus'), field = $('#lipaField'), go = $('#lipaGo'), input = $('#lipaInput');
    if (!st) return;
    st.className = 'ls-status ' + kind;
    st.innerHTML =
      kind === 'loading' ? '<span class="spinner xs"></span>' + esc(text) :
      kind === 'ok' ? ic('check') + esc(text) :
      kind === 'error' ? ic('alert') + esc(text) : ic('info') + esc(text);
    field.classList.toggle('error', kind === 'error');
    field.classList.toggle('ok', kind === 'ok');
    field.classList.toggle('busy', kind === 'loading');
    go.innerHTML = kind === 'loading' ? '<span class="spinner xs"></span>' : ic(kind === 'ok' ? 'check' : 'arrowRight');
    go.disabled = kind === 'loading' || kind === 'ok' || input.value.length < LIPA_MIN;
  }

  async function lipaLookup() {
    const input = $('#lipaInput');
    if (!input) return;
    const digits = input.value;
    const token = ++lipaToken;
    S.lipaBusy = true;
    setLipaStatus('loading', 'Verifying Lipa Namba ' + lipaFmt(digits) + '…');
    const res = await lookupMerchant(digits);
    if (token !== lipaToken || !$('#sheet-lipa')) return;   // number changed or sheet closed meanwhile

    if (res.ok) {
      setLipaStatus('ok', res.merchant.name + ' · ' + res.provider.name);
      vibrate(20);
      await wait(650);
      if (token !== lipaToken || !$('#sheet-lipa')) return;
      closeSheet('lipa');
      startPayment({ merchant: res.merchant, provider: res.provider, source: 'lipa' });
      return;
    }
    S.lipaBusy = false;
    setLipaStatus('error', res.reason === 'inactive'
      ? res.merchant.name + ' can\'t receive payments right now'
      : 'No merchant found with Lipa Namba ' + lipaFmt(digits) + '. Check the number and try again.');
    shake($('#lipaField'));
  }

  /* =====================================================================
     PAY MERCHANT → Review → mPIN → receipt (shared payment flow)
     Lipa merchants don't issue bills: the customer always types the amount.
     ===================================================================== */
  /** Simulated Lipa fee: tier for the amount (incl. VAT) plus the receiving bank / wallet charge. */
  function lipaFee(amount, provider) {
    const tier = SP().feeTiers.find((t) => amount <= t.upTo) || SP().feeTiers[SP().feeTiers.length - 1];
    return tier.fee + (provider.fee || 0);
  }

  function startPayment(o) {
    const m = o.merchant, p = o.provider, sp = SP();
    log('payment started: ' + m.name + ' via ' + o.source);
    Pay.amount({
      title: 'Pay merchant',
      favourite: S.merchantFavs.indexOf(m.lipaNumber) >= 0 ? { disabled: true, disabledLabel: m.name + ' is in your favourites' } : { label: 'Save ' + m.name + ' to favourites' },
      fee: (v) => lipaFee(v, p),
      hideFee: true,                          // the fee is shown on Review
      min: sp.minAmount,
      max: {
        value: sp.lipaLimitPerTxn,
        title: 'Amount above your Lipa limit',
        text: (tried) => 'TZS ' + fmt0(tried) + ' is more than the TZS ' + fmt0(sp.lipaLimitPerTxn) + ' allowed per Lipa payment. ' +
          'Enter TZS ' + fmt0(sp.lipaLimitPerTxn) + ' or less, or split it into more than one payment.'
      },
      topHtml: () =>
        '<section class="pm-merchant">' +
        '<span class="pm-avatar" style="background:' + p.color + '14;color:' + p.color + '">' + A.initials(m.name) + '</span>' +
        '<div class="pm-txt"><small class="pm-to">To</small><div class="pm-name">' + esc(m.name) + (m.verified ? '<span class="vbadge">' + ic('check') + '</span>' : '') + '</div>' +
        '<div class="pm-sub">Lipa Namba ' + lipaFmt(m.lipaNumber) + ' · ' + esc(p.name) + '</div></div>' +
        '</section>',
      button: () => 'Continue',
      onContinue: (r) => Pay.review({
        kicker: 'You are paying', confirmLabel: 'Confirm and Pay',
        reviewRows: [
          { k: 'To', v: esc(m.name), sub: 'Lipa Namba ' + lipaFmt(m.lipaNumber) + ' · ' + esc(p.name) },
          { k: 'From', v: esc(A.accLabel(r.account)) },
          { k: 'Speed', v: 'Instant' },
          { k: 'Fee', v: money(r.fee), sub: esc(sp.feeNote) + (p.fee ? ' · incl. ' + money(p.fee) + ' ' + esc(p.name) + ' charge' : '') },
          { k: 'Total debit', v: money(r.total), cls: 'total' }
        ],
        note: { max: 100 },
        favourite: S.merchantFavs.indexOf(m.lipaNumber) >= 0
          ? { disabled: true, disabledLabel: m.name + ' is in your favourites' }
          : { label: 'Save ' + m.name + ' to favourites' },
        onSuccess: (t) => { if (t.favourite.checked && S.merchantFavs.indexOf(m.lipaNumber) < 0) { S.merchantFavs.push(m.lipaNumber); t.extra.favouriteSaved = m.name; } },
        amount: r.amount, currency: 'TZS', fee: r.fee, total: r.total,
        debit: { accountId: r.account.id, amount: r.total },
        to: { name: m.name, short: p.name },
        failTo: 'Merchant',
        pinSub: money(r.total) + ' to ' + m.name,
        processing: { title: 'Processing payment…', sub: 'Sending ' + money(r.total) + ' to ' + m.name },
        activity: { icon: 'bag', label: 'Lipa merchant' },
        notify: { title: 'Payment sent', text: money(r.total) + ' to ' + m.name },
        submit: () => m.behavior === 'provider_timeout'
          ? { ok: false, title: 'Payment not completed', text: 'The merchant\'s provider did not respond in time. Your money has not left your account.', status: 'provider timeout', code: 'PRV-504' }
          : { ok: true },
        receipt: {
          status: 'Payment successful', lead: 'Paid to', title: 'Payment receipt',
          sections: [{ title: 'Merchant', rows: [['Name', m.name], ['Lipa Namba', lipaFmt(m.lipaNumber)], ['Bank / wallet', p.name]] }]
        }
      })
    });
  }

  /* =====================================================================
     REGISTER
     ===================================================================== */
  function openScanner() {
    A.closeAllSheets();
    S.camera = nextRotationQr();
    Router.open('scan');
  }
  A.module({
    screens: { scan: { enter: startScanner, leave: stopScanner } },
    actions: {
      openScanner: () => openScanner(),
      closeScanner: () => { if (Router.stack.length > 1) Router.back(); else Router.home(); },
      toggleFlash: () => {
        S.flash = !S.flash;
        $('#screen-scan').classList.toggle('flash-on', S.flash);
        $('#flashBtn').innerHTML = ic(S.flash ? 'zapOff' : 'zap');
        applyTorch();
      },
      scanRetry: () => { S.camera = S.live ? null : nextRotationQr(); resumeScanning(); },
      openGallery: () => openGallery(),
      nextQr: () => nextCameraQr(),
      openLipa: () => openLipaSheet(),
      lipaGo: () => lipaGo()
    }
  });

  A.openers.scanPay = openScanner;

  window.ScanPay = {
    init() {
      PROV = {};
      SP().providers.wallets.forEach((p) => { PROV[p.id] = Object.assign({ type: 'wallet' }, p); });
      SP().providers.banks.forEach((p) => { PROV[p.id] = Object.assign({ type: 'bank' }, p); });
    },
    stop: stopScanner
  };
})();
