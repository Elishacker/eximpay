/* =========================================================================
   Exim Mobile — core
   Shared helpers every module uses: formatting, the screen router, bottom
   sheets, dialogs, loader, toast, keypad, ring badge and the session state.
   Taken from the Scan & Pay mockup (the style and coding reference) and
   opened up so each module can register its own screens, actions and keys.
   Exposes window.App.
   ========================================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- utils */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ic = (n, c) => Icons.svg(n, c);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const r2 = (n) => Math.round(n * 100) / 100;
  const fmt2 = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  const money = (n, cur) => (cur || 'TZS') + ' ' + fmt2(n);
  const last4 = (s) => String(s).slice(-4);
  const digits = (s) => String(s == null ? '' : s).replace(/\D/g, '');
  const groupDigits = (s) => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');     // 22 222 · 400 218
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const firstName = (name) => String(name || '').split(/\s+/)[0];
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  /** 0754123678 → 0754 123 678 */
  function fmtPhone(p) {
    const d = digits(p);
    if (d.length === 10) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    if (d.length === 12 && d.indexOf('255') === 0) return '+255 ' + d.slice(3, 6) + ' ' + d.slice(6, 9) + ' ' + d.slice(9);
    return p;
  }
  /** 0754123678 → 0754 ••• 678 (lists show masked numbers) */
  function maskPhone(p) {
    const d = digits(p);
    return d.length >= 7 ? d.slice(0, 4) + ' ••• ' + d.slice(-3) : p;
  }

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good Morning!' : h < 17 ? 'Good Afternoon!' : 'Good Evening!';
  }
  function fmtDate(d) {
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtShortDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  /** Bank-style transaction reference, e.g. MBB37C4D174E */
  function makeRef(prefix) {
    let h = '';
    for (let i = 0; i < 9; i++) h += '0123456789ABCDEF'[Math.floor(Math.random() * 16)];
    return (prefix || 'MBB') + h;
  }
  function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not supported */ } }

  /* ---------------------------------------------------------------- device storage (mockup conveniences only) */
  const KEY = 'eximapp.';
  const store = {
    get(k, fallback) {
      try { const v = localStorage.getItem(KEY + k); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    remove(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* storage unavailable */ } },
    clear() {
      try { Object.keys(localStorage).filter((k) => k.indexOf(KEY) === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage unavailable */ }
    }
  };

  /* ---------------------------------------------------------------- state */
  const App = window.App = {};
  App.DATA = null;          // pristine copy of mock-data.json
  const S = App.S = {};     // runtime state shared by every module

  /* ---------------------------------------------------------------- log (browser console) */
  function log(msg) { if (window.console) console.debug('[Exim] ' + msg); }

  /* ---------------------------------------------------------------- router */
  const hooks = { enter: {}, leave: {} };

  const Router = {
    stack: [],
    current() { return this.stack[this.stack.length - 1]; },
    _show(to, from, mode) {
      const el = $('#screen-' + to);
      const old = from ? $('#screen-' + from) : null;
      if (!el) { log('unknown screen ' + to); return; }
      if (old === el) { if (hooks.enter[to]) hooks.enter[to](); return; }
      if (from && hooks.leave[from]) hooks.leave[from]();
      if (old) {
        old.classList.remove('active', 'in-fwd', 'in-back', 'in-fade');
        old.classList.add('leaving');
        if (mode !== 'fade') old.classList.add(mode === 'back' ? 'out-back' : 'out-fwd');
        setTimeout(() => old.classList.remove('leaving', 'out-fwd', 'out-back'), 360);
      }
      el.classList.remove('leaving', 'out-fwd', 'out-back');
      el.classList.add('active', mode === 'back' ? 'in-back' : mode === 'fade' ? 'in-fade' : mode === 'none' ? 'x' : 'in-fwd');
      setTimeout(() => el.classList.remove('in-fwd', 'in-back', 'in-fade', 'x'), 360);
      if (hooks.enter[to]) hooks.enter[to]();
      log('screen → ' + to);
    },
    go(to, mode) { const from = this.current(); this.stack.push(to); this._show(to, from, mode || 'fwd'); },
    back() { if (this.stack.length < 2) return; const from = this.stack.pop(); this._show(this.current(), from, 'back'); },
    set(stack, mode) { const from = this.current(); this.stack = stack.slice(); this._show(this.current(), from, mode || 'back'); },
    /** go to `id`, reusing it if it is already in the history */
    open(id, mode) {
      const i = this.stack.lastIndexOf(id);
      if (i >= 0) this.set(this.stack.slice(0, i + 1), 'back');
      else this.go(id, mode);
    },
    /** first screen of the session: the dashboard once signed in, the lock screen before */
    root() { return S.session ? 'home' : (S.knownDevice ? 'unlock' : 'welcome'); },
    home(mode) { this.set([this.root()], mode || 'back'); },
    has(id) { return this.stack.indexOf(id) >= 0; }
  };

  /* ---------------------------------------------------------------- overlays */
  S.sheets = [];
  let sheetZ = 0;
  function openSheet(opts) {
    const id = opts.id;
    closeSheet(id, true);
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap ' + (opts.kind === 'dialog' ? 'dialog' : 'bottom');
    wrap.id = 'sheet-' + id;
    wrap.style.zIndex = 50 + (++sheetZ);
    wrap.innerHTML = '<div class="backdrop"></div><div class="sheet" role="dialog" aria-modal="true">' +
      (opts.kind === 'dialog' ? '' : '<span class="grabber"></span>') + opts.html + '</div>';
    wrap.dataset.dismissible = opts.dismissible === false ? '0' : '1';
    $('#phone').appendChild(wrap);
    Icons.hydrate(wrap);
    S.sheets.push(id);
    if (opts.dismissible !== false) wrap.querySelector('.backdrop').addEventListener('click', () => closeSheet(id));
    wrap._onClose = opts.onClose;
    void wrap.offsetHeight;          // commit the closed state so the open transition runs
    wrap.classList.add('open');
    if (opts.onMount) opts.onMount(wrap);
    return wrap;
  }
  function closeSheet(id, instant) {
    const w = document.getElementById('sheet-' + id);
    S.sheets = S.sheets.filter((s) => s !== id);
    if (!w) return;
    w.id = '';
    w.classList.remove('open');
    if (w._onClose) w._onClose();
    if (instant) w.remove(); else setTimeout(() => w.remove(), 320);
  }
  function closeAllSheets() { S.sheets.slice().forEach((id) => closeSheet(id, true)); }
  const topSheet = () => S.sheets[S.sheets.length - 1] || null;

  /** Centered message dialog. actions: [{label, kind:'primary'|'outline'|'ghost', onClick}] */
  function showDialog(o) {
    const id = o.id || 'dialog';
    const actions = o.actions && o.actions.length ? o.actions : [{ label: 'OK', kind: 'primary' }];
    openSheet({
      id: id, kind: 'dialog', dismissible: o.dismissible !== false,
      // ring: 'ok' shows the app's common success badge instead of the small icon
      html: (o.ring ? '<div class="dlg-ring">' + ringBadge(o.ring, o.icon || 'check') + '</div>' : o.icon ? '<span class="dlg-ic ' + (o.tone || 'info') + '">' + ic(o.icon) + '</span>' : '') +
        '<h3>' + esc(o.title) + '</h3>' +
        (o.html ? '<p>' + o.html + '</p>' : '') + (o.extra || '') +
        '<div class="dlg-actions">' + actions.map((a, i) =>
          '<button class="btn btn-' + (a.kind || 'primary') + ' btn-block" data-dlg="' + i + '">' + esc(a.label) + '</button>').join('') + '</div>',
      onMount: (w) => {
        w.querySelectorAll('[data-dlg]').forEach((b) => b.addEventListener('click', () => {
          const a = actions[Number(b.dataset.dlg)];
          closeSheet(id);
          if (a.onClick) a.onClick();
        }));
      }
    });
  }

  /**
   * Bottom sheet with a list to pick from (accounts, banks, wallets, currencies, contacts…).
   * items: [{ id, icon | badge | avatar, title, sub, right, sel, disabled }]
   * search: { placeholder, match(item, query) } adds a search field above the list.
   */
  function pickSheet(o) {
    const id = o.id || 'pick';
    const row = (it) =>
      '<button class="list-item' + (it.sel ? ' sel' : '') + (it.disabled ? ' disabled' : '') + '" data-pick="' + esc(it.id) + '"' + (it.disabled ? ' disabled' : '') + '>' +
      (it.avatar ? '<span class="av" style="width:34px;height:34px;font-size:11.5px">' + esc(it.avatar) + '</span>'
        : '<span class="prov"' + (it.color ? ' style="background:' + it.color + '14;color:' + it.color + '"' : '') + '>' + (it.icon ? ic(it.icon) : esc(it.badge || '')) + '</span>') +
      '<span class="li-txt">' + esc(it.title) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' +
      (it.right ? '<span class="li-right">' + esc(it.right) + '</span>' : '') +
      (it.sel ? '<span class="li-check">' + ic('check') + '</span>' : '') + '</button>';
    const list = (q) => {
      const items = o.search && q ? o.items.filter((it) => o.search.match(it, q.toLowerCase())) : o.items;
      return items.length ? items.map(row).join('') : '<div class="empty"><span class="prov">' + ic('search') + '</span><b>' + esc(o.emptyTitle || 'Nothing found') + '</b>' + esc(o.emptyText || 'Try another name or number.') + '</div>';
    };
    openSheet({
      id: id,
      onClose: o.onClose,
      html: '<div class="sheet-head"><h3>' + esc(o.title) + '</h3><button data-action="closeSheet" data-id="' + id + '">Close</button></div>' +
        (o.sub ? '<p class="sheet-sub">' + esc(o.sub) + '</p>' : '') +
        (o.note ? '<div class="sheet-note">' + ic('info') + '<span>' + esc(o.note) + '</span></div>' : '') +
        (o.search ? '<label class="search sheet-search">' + ic('search') + '<input type="search" autocomplete="off" placeholder="' + esc(o.search.placeholder || 'Search') + '"></label>' : '') +
        '<div class="sheet-list">' + list('') + '</div>',
      onMount: (w) => {
        const listEl = w.querySelector('.sheet-list');
        listEl.addEventListener('click', (e) => {
          const b = e.target.closest('[data-pick]');
          if (!b || b.disabled) return;
          const it = o.items.find((x) => String(x.id) === b.dataset.pick);
          closeSheet(id);
          if (it && o.onPick) o.onPick(it);
        });
        const input = w.querySelector('.sheet-search input');
        if (input) input.addEventListener('input', () => { listEl.innerHTML = list(input.value.trim()); });
      }
    });
  }

  function showLoader(text, sub) {
    // spinning ring around the Exim "EB" monogram
    $('#loaderIcon').innerHTML = '<div class="rb rb-load rb-logo" aria-hidden="true"><span class="rb-r3"></span><span class="rb-r2"></span>' +
      '<span class="rb-r1"></span><span class="rb-core"><img src="assets/img/logo-mark.svg" alt=""></span></div>';
    $('#loaderText').textContent = text;
    $('#loaderSub').textContent = sub || '';
    $('#loader').hidden = false;
  }
  function hideLoader() { $('#loader').hidden = true; }

  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2300);
  }

  /** Numeric keypad. left: '' | '000' | '.' | 'bio' */
  function keypad(el, left, onKey) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', left || '', '0', 'del'];
    el.innerHTML = keys.map((k) => {
      if (!k) return '<span></span>';
      if (k === 'del') return '<button class="key key-fn" data-k="del" aria-label="Delete">' + ic('backspace') + '</button>';
      if (k === 'bio') return '<button class="key key-bio" data-k="bio" aria-label="Use fingerprint">' + ic('fingerprint') + '</button>';
      return '<button class="key' + (k.length > 1 ? ' key-txt' : '') + '" data-k="' + k + '">' + k + '</button>';
    }).join('');
    el.onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) { vibrate(8); onKey(b.dataset.k); }
    };
  }

  /** Ring badge used for success / failure / loading states. kind: 'ok' | 'bad' | 'load' */
  function ringBadge(kind, icon) {
    return '<div class="rb rb-' + kind + '" aria-hidden="true"><span class="rb-r3"></span><span class="rb-r2"></span>' +
      '<span class="rb-r1"></span><span class="rb-core">' + ic(icon) + '</span></div>';
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    vibrate([40, 30, 40]);
  }

  function dRow(k, v, cls) { return '<div class="d-row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><span>' + v + '</span></div>'; }

  /* ---------------------------------------------------------------- accounts */
  const accById = (id) => S.accounts.find((a) => a.id === id);
  const accLabel = (a) => a.label + ' •••• ' + last4(a.number);
  const isActive = (a) => a.status === 'ACTIVE' && a.online;
  /** Accounts that can fund a TZS payment (Bills, Send to Bank, Send to Wallet, Lipa). */
  const tzsAccounts = () => S.accounts.filter((a) => isActive(a) && a.currency === 'TZS');
  const primaryAcc = () => tzsAccounts().find((a) => a.primary) || tzsAccounts()[0];

  function addNotification(title, text) {
    S.notifications.unshift({ title: title, text: text, time: 'Just now', read: false });
  }

  /* ---------------------------------------------------------------- actions + keyboard (filled in by modules) */
  const actions = {
    back: () => Router.back(),
    home: () => { closeAllSheets(); Router.home(); },
    closeSheet: (el) => closeSheet(el.dataset.id)
  };
  /** Keyboard handlers keyed by screen id or sheet id: fn(key) where key is 0-9 | '.' | 'del' | 'enter' */
  const keys = {};

  /** Each module calls App.module({ screens: { id: { enter, leave } }, actions: {}, keys: {} }) */
  function module(def) {
    Object.keys(def.screens || {}).forEach((id) => {
      if (def.screens[id].enter) hooks.enter[id] = def.screens[id].enter;
      if (def.screens[id].leave) hooks.leave[id] = def.screens[id].leave;
    });
    Object.assign(actions, def.actions || {});
    Object.assign(keys, def.keys || {});
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      const top = topSheet();
      const w = top && document.getElementById('sheet-' + top);
      if (w && w.dataset.dismissible === '1') closeSheet(top);
      return;
    }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;   // real text fields handle their own keys
    let k = null;
    if (/^[0-9]$/.test(e.key)) k = e.key;
    else if (e.key === '.' || e.key === ',') k = '.';
    else if (e.key === 'Backspace') k = 'del';
    else if (e.key === 'Enter') k = 'enter';
    if (!k) return;
    const top = topSheet();
    const fn = top ? keys[top] : keys[Router.current()];
    if (fn) { e.preventDefault(); fn(k); }
  }

  function onClick(e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const fn = actions[t.dataset.action];
    if (fn) { e.preventDefault(); fn(t, e); }
  }

  /** Desktop: shrink the 390×844 device evenly so it always fits the window (never squashed). */
  function fitPhone() {
    const frame = 24;
    const s = window.innerWidth <= 600 ? 1
      : Math.min(1, (window.innerHeight - 2 * frame) / (844 + 2 * frame), (window.innerWidth - 2 * frame) / (390 + 2 * frame));
    document.documentElement.style.setProperty('--phone-scale', s.toFixed(3));
  }

  Object.assign(App, {
    $, $$, ic, wait, esc, clone, pad, r2, fmt2, fmt0, money, last4, digits, groupDigits, initials, firstName, plural,
    fmtPhone, maskPhone, greeting, fmtDate, fmtShortDate, makeRef, vibrate, MONTHS,
    store, log, Router, hooks,
    openSheet, closeSheet, closeAllSheets, topSheet, showDialog, pickSheet, showLoader, hideLoader, toast,
    keypad, ringBadge, shake, dRow,
    accById, accLabel, isActive, tzsAccounts, primaryAcc, addNotification,
    actions, keys, module, onKeyDown, onClick, fitPhone,
    /** Entry points of each business module, e.g. App.openers.sendBank(options) — filled in by the modules. */
    openers: {}
  });
})();
