/* =========================================================================
   Exim Mobile — Recipients (Favourites | Recent)
   One screen shared by Send to Bank and Send to Wallet (from SendBank and
   SendWallet "All" lists): search, tabs, star to (un)favourite, tap to send.
   ========================================================================= */
(function () {
  'use strict';

  const A = window.App;
  const { $, ic, esc, Router, toast } = A;
  let R = null;     // { title, items(), sub(item), onPick(item), onChange() }

  function render() {
    const q = $('#recSearch').value.trim().toLowerCase();
    Array.from($('#recTabs').children).forEach((b) => b.classList.toggle('on', b.dataset.tab === R.tab));
    const items = R.items().filter((it) => (R.tab === 'favourites' ? it.favourite : !!it.last) &&
      (!q || (it.name + ' ' + R.sub(it) + ' ' + (it.account || it.phone || '')).toLowerCase().indexOf(q) > -1));
    $('#recipientsBody').innerHTML = items.length
      ? '<div class="rec-list">' + items.map((it) =>
        '<div class="rec-row"><button class="rr-main" data-action="recPick" data-id="' + it.id + '"><span class="av">' + A.initials(it.name) + '</span>' +
        '<span class="rr-txt"><b>' + esc(it.name) + '</b><small>' + esc(R.sub(it)) + (it.last && R.tab === 'recent' ? ' · ' + esc(it.last) : '') + '</small></span></button>' +
        '<button class="star-btn' + (it.favourite ? ' on' : '') + '" data-action="recStar" data-id="' + it.id + '" aria-label="' + (it.favourite ? 'Remove from' : 'Add to') + ' favourites">' + ic(it.favourite ? 'starFill' : 'star') + '</button></div>').join('') + '</div>'
      : '<div class="empty"><span class="prov">' + ic(q ? 'search' : R.tab === 'favourites' ? 'star' : 'clock') + '</span><b>' +
        (q ? 'No matches' : R.tab === 'favourites' ? 'No favourites yet' : 'No recent transfers') + '</b>' +
        (q ? 'Try another name, ' + R.what + ' or number.' : R.tab === 'favourites' ? 'Tap the star next to someone to add them here.' : 'People you send money to will show up here.') + '</div>';
  }

  function open(o) {
    R = Object.assign({ tab: 'recent', what: 'bank' }, o);
    $('#recipientsTitle').textContent = R.title || 'Recipients';
    $('#recSearch').value = '';
    $('#recSearch').placeholder = R.placeholder || 'Search';
    render();
    Router.go('recipients');
  }

  A.module({
    actions: {
      recTab: (el) => { R.tab = el.dataset.tab; render(); },
      recStar: (el) => {
        const it = R.items().find((x) => x.id === el.dataset.id);
        it.favourite = !it.favourite;
        toast(it.favourite ? A.firstName(it.name) + ' added to favourites' : A.firstName(it.name) + ' removed from favourites');
        render();
        if (R.onChange) R.onChange();
      },
      recPick: (el) => R.onPick(R.items().find((x) => x.id === el.dataset.id))
    }
  });

  window.Recipients = {
    open: open,
    init() { $('#recSearch').addEventListener('input', () => { if (R) render(); }); }
  };
})();
