/* Rent Ride - pay the remaining balance of a down-payment booking
   Opened from Payments & Receipts: paybalance.html?booking=B123 */
(function () {
  'use strict';

  var DOWN_RATE = 0.5;
  var MAX_FILE = 5 * 1024 * 1024;   // 5 MB

  // Our InstaPay QR (Gotyme.jpg) works with any e-wallet app, so every wallet uses the same image.
  // If you move the image, change the path here. Leave '' to hide the QR for that wallet.
  var QR_IMAGES = { gcash: 'Gotyme.jpg', gotyme: 'Gotyme.jpg', maya: 'Gotyme.jpg' };

  var $ = function (id) { return document.getElementById(id); };
  var peso = function (n) { return '\u20B1' + Number(n).toLocaleString('en-PH'); };
  var BACK = 'userdashboard.html#payments';

  /* ---------- same bookings key as booking.js and userdashboard.js ---------- */
  function resolveBookingsKey(email, id) {
    email = String(email || '').trim().toLowerCase();
    var accounts = [];
    ['rentride_users', 'rentride:users'].forEach(function (k) {
      try {
        var list = JSON.parse(localStorage.getItem(k));
        if (Array.isArray(list)) { accounts = accounts.concat(list); }
      } catch (err) { /* ignore */ }
    });
    var account = accounts.filter(function (u) {
      return (email && String(u.email || '').toLowerCase() === email) || (id && u.id === id);
    })[0];
    return 'rr_bookings_' + (account ? (account.id || account.email) : (email || id || 'guest'));
  }
  function readList(key) {
    try { var l = JSON.parse(localStorage.getItem(key)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }

  /* ---------- payment maths (same rules as userdashboard.js and admin.js) ---------- */
  function totalOf(b) {
    if (Number(b.totalAmount)) { return Number(b.totalAmount); }
    var d = (b.pickup && b.dropoff) ? Math.max(1, Math.round((new Date(b.dropoff) - new Date(b.pickup)) / 864e5)) : 1;
    return b.rate * d;
  }
  function isDown(b) { return b.paymentType === 'down-payment'; }
  function paidOf(b) {
    if (b.amountPaid != null) { return Number(b.amountPaid); }
    return isDown(b) ? Math.round(totalOf(b) * DOWN_RATE) : totalOf(b);
  }
  function balanceOf(b) { return Math.max(0, totalOf(b) - paidOf(b)); }
  function canPay(b) { return isDown(b) && balanceOf(b) > 0 && ['pending', 'confirmed', 'return-requested'].indexOf(b.status) > -1; }

  /* ---------- find the booking ---------- */
  var me = window.Auth && Auth.current();
  if (!me) { window.location.replace('login.html'); return; }

  var key = resolveBookingsKey(me.email, me.id);
  var bookingId = new URLSearchParams(window.location.search).get('booking');
  var booking = readList(key).filter(function (b) { return b.id === bookingId; })[0];

  if (!booking || !canPay(booking)) {
    alert(booking ? 'This booking has no balance to pay.' : 'We could not find that booking.');
    window.location.replace(BACK);
    return;
  }

  var balance = balanceOf(booking);
  $('s-car').textContent = booking.car;
  $('s-id').textContent = booking.id;
  $('s-total').textContent = peso(totalOf(booking));
  $('s-paid').textContent = peso(paidOf(booking));
  $('s-bal').textContent = peso(balance);
  $('s-now').textContent = peso(balance);
  $('payBtn').textContent = 'Pay ' + peso(balance);

  /* ---------- payment mode ---------- */
  function val(name) { var r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }

  function updateMode() {
    var card = val('mode') === 'card';
    $('ewalletBox').hidden = card;
    $('cardBox').hidden = !card;

    var src = QR_IMAGES[val('wallet')];
    $('qrBox').hidden = card || !src;
    if (src) { $('qrImg').src = src; }
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"], input[name="wallet"]'), function (i) {
    i.addEventListener('change', updateMode);
  });
  updateMode();

  // card formatting: digits only, spaces every 4 digits, MM/YY
  $('cnum').addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = d.replace(/(.{4})/g, '$1 ').trim();
  });
  $('cexp').addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 4);
    e.target.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
  });
  $('ccvc').addEventListener('input', function (e) { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });

  // proof of payment: show the file name and check the size
  var proof = $('proof');
  proof.addEventListener('change', function () {
    var f = proof.files[0];
    $('proofErr').textContent = '';
    $('proofLabel').classList.remove('has-file');
    $('proofText').textContent = 'Upload proof of payment';
    if (!f) { return; }
    if (f.size > MAX_FILE) { $('proofErr').textContent = 'File is too large. Maximum size is 5 MB.'; proof.value = ''; return; }
    $('proofText').textContent = f.name;
    $('proofLabel').classList.add('has-file');
  });

  /* ---------- animated receipt (styles come from receipt.css) ---------- */
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function longDate(d) {
    if (!d) { return '\u2014'; }
    var p = d.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function timeLabel(t) {
    if (!t) { return ''; }
    var p = t.split(':').map(Number);
    return ((p[0] % 12) || 12) + ':' + String(p[1]).padStart(2, '0') + ' ' + (p[0] >= 12 ? 'PM' : 'AM');
  }

  function showReceipt(r) {
    var rows = [
      ['Booking no.', esc(r.id)],
      ['Name', esc(r.name)],
      ['Car', esc(r.car)],
      ['Pick-up', longDate(r.pickup) + (r.time ? ', ' + timeLabel(r.time) : '')],
      ['Return', longDate(r.dropoff)],
      ['Location', esc(r.place || '\u2014')],
      ['Total amount', peso(r.total)],
      ['Paid before', peso(r.before)],
      ['Balance paid now', peso(r.now)],
      ['Payment', esc(r.mode)],
      ['Remaining balance', peso(0)]
    ];

    var overlay = document.createElement('div');
    overlay.className = 'rc-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Payment receipt');
    overlay.innerHTML =
      '<div class="rc-wrap">' +
        '<div class="rc-slot"></div>' +
        '<div class="rc-paper">' +
          '<div class="rc-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div>' +
          '<h2>Balance paid!</h2>' +
          '<p class="rc-sub">Your booking is now fully paid.</p>' +
          '<div class="rc-rows">' +
            rows.map(function (row, i) { return '<div class="rc-row" style="--i:' + i + '"><span>' + row[0] + '</span><span>' + row[1] + '</span></div>'; }).join('') +
          '</div>' +
          '<div class="rc-total"><span>Amount paid now</span><strong id="rc-amount">' + peso(0) + '</strong></div>' +
          '<div class="rc-barcode" aria-hidden="true"></div>' +
          '<p class="rc-thanks">Thank you for choosing Rent Ride!</p>' +
          '<div class="rc-actions"><button type="button" id="rc-done">Done</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    // count the amount up from 0 while the receipt prints
    var amountEl = document.getElementById('rc-amount');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      amountEl.textContent = peso(r.now);
    } else {
      var start = performance.now() + 2100, duration = 900;
      (function tick(now) {
        var t = Math.min(1, Math.max(0, (now - start) / duration));
        amountEl.textContent = peso(Math.round(r.now * (1 - Math.pow(1 - t, 3))));
        if (t < 1) { requestAnimationFrame(tick); }
      })(performance.now());
    }

    var done = document.getElementById('rc-done');
    done.addEventListener('click', function () { window.location.href = BACK; });
    done.focus({ preventScroll: true });
  }

  /* ---------- pay ---------- */

  $('payForm').addEventListener('submit', function (e) {
    e.preventDefault();
    $('proofErr').textContent = ''; $('cardErr').textContent = '';
    var mode = val('mode'), wallet = val('wallet');

    if (mode === 'ewallet') {
      if (!proof.files[0]) { $('proofErr').textContent = 'Upload your proof of payment.'; return; }
    } else {
      var num = $('cnum').value.replace(/\s/g, ''), exp = $('cexp').value, cvc = $('ccvc').value;
      var m = /^(\d{2})\/(\d{2})$/.exec(exp), okExp = false;
      if (m) {
        var mm = +m[1], yy = 2000 + (+m[2]), now = new Date();
        okExp = mm >= 1 && mm <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1));
      }
      if (num.length !== 16) { $('cardErr').textContent = 'Enter a valid 16-digit card number.'; return; }
      if (!okExp) { $('cardErr').textContent = 'Enter a valid expiry date (MM/YY).'; return; }
      if (cvc.length < 3) { $('cardErr').textContent = 'Enter the CVC.'; return; }
    }

    // read the latest saved list again (the admin may have changed it meanwhile)
    var list = readList(key);
    var live = list.filter(function (b) { return b.id === booking.id; })[0];
    if (!live || !canPay(live)) {
      alert('This booking has no balance to pay anymore.');
      window.location.replace(BACK);
      return;
    }

    var before = paidOf(live);         // what was already paid (the down payment)
    live.balanceMode = mode === 'card' ? 'card' : wallet;
    live.balancePaidAt = new Date().toISOString();
    live.amountPaid = totalOf(live);   // down payment + balance = the whole total
    live.balance = 0;
    // the file itself is not stored; the admin only needs to know a proof was sent
    if (mode === 'ewallet') { live.balanceProofName = proof.files[0].name; }

    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (err) {
      alert('Sorry, your payment could not be saved. Please try again.');
      return;
    }
    $('payBtn').disabled = true;
    showReceipt({
      id: live.id,
      name: me.name || '',
      car: live.car,
      pickup: live.pickup,
      dropoff: live.dropoff,
      time: live.pickupTime,
      place: live.place,
      total: totalOf(live),
      before: before,
      now: balance,
      mode: mode === 'card' ? 'Card' : 'E-wallet (' + ({ gcash: 'GCash', gotyme: 'GoTyme', maya: 'Maya' }[wallet] || '') + ')'
    });
  });
})();