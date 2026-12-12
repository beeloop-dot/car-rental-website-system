/* Rent Ride – customer dashboard */
const SESSION_KEYS = ['currentUser', 'loggedInUser', 'user'];

// session saved by auth.js (sessionStorage, or localStorage when "remember me" is ticked)
function authSession() {
  try { return JSON.parse(sessionStorage.getItem('rentride:session') || localStorage.getItem('rentride:session')); }
  catch (e) { return null; }
}

if (!SESSION_KEYS.some(k => localStorage.getItem(k)) && !authSession()) {
  window.location.replace('login.html');
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v))
};

/* ---------- session user ----------
   Reads the account saved by login.js and maps common field names
   (firstName / fname / first_name ...) to the ones the dashboard uses. */
const pick = (o, keys) => { for (const k of keys) if (o[k]) return o[k]; return ''; };
function getUser() {
  const s = authSession();
  if (s) {
    const parts = String(s.name || '').trim().split(/\s+/);
    return { ...s, firstName: parts[0] || '', lastName: parts.slice(1).join(' '),
             email: s.email || '', phone: '', address: '' };
  }
  for (const k of SESSION_KEYS) {
    const u = store.get(k, null);
    if (u && typeof u === 'object') {
      return {
        ...u,
        firstName: pick(u, ['firstName', 'firstname', 'fname', 'first_name']),
        lastName:  pick(u, ['lastName', 'lastname', 'lname', 'last_name']),
        email:     pick(u, ['email', 'emailAddress']),
        phone:     pick(u, ['phone', 'contact', 'contactNumber', 'mobile']),
        address:   pick(u, ['address'])
      };
    }
  }
  return { firstName: 'Guest', lastName: '', email: '', phone: '', address: '' };
}
let user = getUser();

// If the saved login has no address, read it from the signup account
if (!user.address) {
  const acc = (store.get('rentride_users', []) || []).find(a =>
    a.id === user.id || (a.email || '').toLowerCase() === (user.email || '').toLowerCase());
  if (acc) {
    user.address = acc.address || '';
    user.phone = user.phone || acc.contact || '';
  }
}
const fullName = () => `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Guest';

/* ---------- bookings (saved per account, new accounts start empty) ----------
   ONE shared way to build the key. Keep this function identical in booking.js,
   otherwise a saved booking is invisible on this dashboard. */
function resolveBookingsKey(email, id) {
  email = String(email || '').trim().toLowerCase();
  let accounts = [];
  ['rentride_users', 'rentride:users'].forEach(k => {
    try {
      const list = JSON.parse(localStorage.getItem(k));
      if (Array.isArray(list)) accounts = accounts.concat(list);
    } catch (err) { /* ignore */ }
  });
  const account = accounts.find(u =>
    (email && String(u.email || '').toLowerCase() === email) || (id && u.id === id));
  return 'rr_bookings_' + (account ? (account.id || account.email) : (email || id || 'guest'));
}

localStorage.removeItem('rr_bookings');            // remove old demo data
const BOOKINGS_KEY = resolveBookingsKey(user.email, user.id);
let bookings = store.get(BOOKINGS_KEY, []);
const save = () => store.set(BOOKINGS_KEY, bookings);

const days = b => (b.pickup && b.dropoff) ? Math.max(1, Math.round((new Date(b.dropoff) - new Date(b.pickup)) / 864e5) + 1) : 0;
const total = b => b.rate * days(b);
const fmt = d => d ? new Date(d + 'T00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

/* ---------- payment maths ----------
   booking.js saves totalAmount (rental + driver + deposit) and paymentType
   ("down-payment" or full). A down payment is 50% of the total, the rest is the balance.
   paybalance.html sets amountPaid when the balance is paid. */
const DOWN_RATE = 0.5;
const PAY_STATUSES = ['pending', 'confirmed', 'return-requested', 'completed'];   // bookings that have a payment to show
const totalOf = b => Number(b.totalAmount) || total(b);
const isDown = b => b.paymentType === 'down-payment';
const paidOf = b => {
  if (b.amountPaid != null) return Number(b.amountPaid);                    // set when the balance was paid
  return isDown(b) ? Math.round(totalOf(b) * DOWN_RATE) : totalOf(b);       // what was paid when booking
};
const balanceOf = b => Math.max(0, totalOf(b) - paidOf(b));
// "Pay remaining balance" is only for down-payment bookings that still owe money
const canPayBalance = b => isDown(b) && balanceOf(b) > 0 && ['pending', 'confirmed', 'return-requested'].includes(b.status);
const payBadge = b => balanceOf(b) > 0
  ? '<span class="badge b-orange">Balance due</span>'
  : '<span class="badge b-green">Fully paid</span>';

const BADGES = {
  confirmed: ['Confirmed', 'b-green'], pending: ['Pending', 'b-orange'], draft: ['Draft', 'b-grey'],
  'return-requested': ['Return requested', 'b-orange'], completed: ['Completed', 'b-blue'], cancelled: ['Cancelled', 'b-red']
};
const badge = s => BADGES[s] ? `<span class="badge ${BADGES[s][1]}">${BADGES[s][0]}</span>` : '';
const carSvg = `<svg viewBox="0 0 120 56"><path d="M8 38l6-14c2-4 5-6 10-6h50c5 0 8 2 11 5l12 9c3 1 5 3 5 7v3H8z"/><circle cx="32" cy="42" r="7"/><circle cx="90" cy="42" r="7"/><path d="M30 24h20v10H26zM56 24h20l10 10H56z"/></svg>`;

/* ---------- reusable pieces ---------- */
function bookingCard(b, actions = '') {
  return `<article class="card booking">
    <div class="top">${badge(b.status)}<span class="meta">${b.id}</span></div>
    <div class="carpic">${carSvg}</div>
    <div class="meta">${b.type ? b.type + ' | ' : ''}${b.place || ''}</div>
    <div class="row"><div class="name">${b.car}</div>
      <div class="price">${peso(b.rate)} <small>/ day</small></div></div>
    <div class="meta">${b.pickup && b.dropoff ? `${fmt(b.pickup)} – ${fmt(b.dropoff)} (${days(b)} day${days(b) > 1 ? 's' : ''})` : 'Dates not set yet'}</div>
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </article>`;
}
const head = (title, sub, btn = '') => `<div class="page-head"><div><h1>${title}</h1><p class="sub">${sub}</p></div>${btn}</div>`;
const empty = (t, s) => `<div class="card empty"><b>${t}</b>${s}</div>`;
const newBtn = `<a class="btn" href="userCars.html">+ Book a car</a>`;

/* ---------- views ---------- */
const views = {
  overview() {
    const active = bookings.filter(b => ['confirmed', 'pending', 'return-requested'].includes(b.status));
    const done = bookings.filter(b => b.status === 'completed');
    const spent = bookings.filter(b => PAY_STATUSES.includes(b.status)).reduce((s, b) => s + paidOf(b), 0);
    const next = [...active].sort((a, b) => a.pickup.localeCompare(b.pickup))[0];
    return head(`Hello, ${user.firstName || 'there'}`, 'Here is what is happening with your rentals.', newBtn) + `
    <div class="grid g4" style="margin-bottom:20px">
      <div class="card soft stat"><div class="lbl">Active bookings</div><div class="num">${active.length}</div></div>
      <div class="card soft stat"><div class="lbl">Drafts</div><div class="num">${bookings.filter(b => b.status === 'draft').length}</div></div>
      <div class="card soft stat"><div class="lbl">Completed trips</div><div class="num">${done.length}</div></div>
      <div class="card soft stat"><div class="lbl">Total paid</div><div class="num">${peso(spent)}</div></div>
    </div>
    <div class="page-head" style="margin:26px 0 14px"><h1 style="font-size:22px">Upcoming</h1><a class="link" href="#bookings">View all</a></div>
    <div class="grid g2">
      ${next ? bookingCard(next) : empty('No upcoming trips', 'Pick a car and your booking will show up here.')}
      <div class="card promo"><h3>Need a ride soon?</h3><p>Choose from our cars in Cebu and book in a few steps.</p><a class="btn" href="userCars.html">Browse cars</a></div>
    </div>
    <div class="card" style="margin-top:20px"><h3>Recent activity</h3>
      ${bookings.length ? `<div class="list">${bookings.slice(0, 4).map(b => `<div class="item"><div><div class="t">${b.car}</div><div class="s">${b.id} · ${fmt(b.pickup)}</div></div>${badge(b.status)}</div>`).join('')}</div>`
        : `<p class="sub">No activity yet. Your bookings will show up here.</p>`}
    </div>`;
  },

  bookings() {
    const list = bookings.filter(b => ['confirmed', 'pending', 'return-requested'].includes(b.status));
    return head('My Bookings', 'Trips that are confirmed or waiting for approval.', newBtn) +
      (list.length ? `<div class="grid g2">${list.map(b => bookingCard(b,
        `<button class="btn ghost sm" data-act="details" data-id="${b.id}">View details</button>
         ${b.status === 'return-requested' ? '' : '<button class="btn danger sm" data-act="cancel" data-id="' + b.id + '">Cancel booking</button>'}`)).join('')}</div>`
        : empty('No active bookings', 'Book a car to get started.'));
  },

  drafts() {
    const list = bookings.filter(b => b.status === 'draft');
    return head('Draft Bookings', 'Unfinished bookings you can continue or remove.', newBtn) +
      (list.length ? `<div class="grid g2">${list.map(b => bookingCard(b,
        `<a class="btn sm" href="booking.html?car=${encodeURIComponent(b.carId || '')}&draft=${encodeURIComponent(b.id)}">Continue booking</a>
         <button class="btn danger sm" data-act="delete" data-id="${b.id}">Delete draft</button>`)).join('')}</div>`
        : empty('No drafts', 'Use Save as draft on the booking form and it will be kept here.'));
  },

  history() {
    const f = views._hf || 'all';
    const list = bookings.filter(b => ['completed', 'cancelled'].includes(b.status) && (f === 'all' || b.status === f));
    return head('Booking History', 'All your past trips.') +
      `<div class="tabs">${['all', 'completed', 'cancelled'].map(t => `<button class="chip ${t === f ? 'active' : ''}" data-act="hfilter" data-id="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>` +
      (list.length ? `<div class="card table-wrap"><table><thead><tr><th>Booking</th><th>Car</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead><tbody>
        ${list.map(b => `<tr><td>${b.id}</td><td>${b.car}</td><td>${fmt(b.pickup)} – ${fmt(b.dropoff)}</td><td>${peso(totalOf(b))}</td><td>${badge(b.status)}</td></tr>`).join('')}
        </tbody></table></div>` : empty('Nothing here yet', 'Finished and cancelled trips will appear in this list.'));
  },

  payments() {
    const list = bookings.filter(b => PAY_STATUSES.includes(b.status));
    const paid = list.reduce((s, b) => s + paidOf(b), 0);
    const owed = list.filter(b => b.status !== 'completed').reduce((s, b) => s + balanceOf(b), 0);
    return head('Payments & Receipts', 'Your payments, receipts and any remaining balance.') +
      `<div class="grid g3" style="margin-bottom:20px">
        <div class="card soft stat"><div class="lbl">Total paid</div><div class="num">${peso(paid)}</div></div>
        <div class="card soft stat"><div class="lbl">Receipts</div><div class="num">${list.length}</div></div>
        <div class="card soft stat"><div class="lbl">Balance to pay</div><div class="num">${peso(owed)}</div></div>
      </div>` +
      (list.length ? `<div class="card table-wrap"><table><thead><tr><th>Receipt</th><th>Car</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Payment</th><th></th></tr></thead><tbody>
        ${list.map(b => `<tr><td>${b.id}</td><td>${b.car}</td><td>${fmt(b.pickup)}</td><td>${peso(totalOf(b))}</td><td>${peso(paidOf(b))}</td><td>${peso(balanceOf(b))}</td><td>${payBadge(b)}</td>
        <td><div class="actions">
          <button class="btn ghost sm" data-act="receipt" data-id="${b.id}">Download</button>
          ${canPayBalance(b) ? `<a class="btn sm" href="paybalance.html?booking=${encodeURIComponent(b.id)}">Pay remaining balance</a>` : ''}
        </div></td></tr>`).join('')}</tbody></table></div>`
        : empty('No payments yet', 'Your payments and receipts appear here after you book a car.'));
  },

  profile() {
    return head('My Profile', 'Keep your details up to date so pickup goes smoothly.') +
      `<form class="card" id="profileForm" style="max-width:720px">
        <div class="two"><div class="field"><label for="pf1">First name</label><input id="pf1" name="firstName" value="${user.firstName || ''}"></div>
        <div class="field"><label for="pf2">Last name</label><input id="pf2" name="lastName" value="${user.lastName || ''}"></div></div>
        <div class="two"><div class="field"><label for="pf3">Email</label><input id="pf3" type="email" name="email" value="${user.email || ''}"></div>
        <div class="field"><label for="pf4">Contact number</label><input id="pf4" name="phone" value="${user.phone || user.contact || ''}"></div></div>
        <div class="field"><label for="pf5">Address</label><input id="pf5" name="address" value="${user.address || ''}"></div>
        <button class="btn" type="submit">Save changes</button>
      </form>`;
  },

  settings() {
    const s = store.get('rr_settings', { email: true, sms: false, reminders: true });
    const row = (k, t, d) => `<div class="switch"><div><div class="t">${t}</div><div class="s" style="color:var(--muted);font-size:14px">${d}</div></div>
      <button class="tg ${s[k] ? 'on' : ''}" data-act="toggle" data-id="${k}" role="switch" aria-checked="${!!s[k]}" aria-label="${t}"></button></div>`;
    return head('Settings', 'Choose how Rent Ride contacts you.') +
      `<div class="grid g2"><div class="card"><h3>Notifications</h3>
        ${row('email', 'Email updates', 'Booking confirmations and receipts')}
        ${row('sms', 'Text messages', 'Pickup and return alerts')}
        ${row('reminders', 'Trip reminders', 'A reminder one day before pickup')}</div>
      <div class="card"><h3>Appearance</h3><p class="sub" style="margin-bottom:16px">Use the toggle at the top of the page to switch between light and dark mode.</p>
        <button class="btn ghost" data-act="theme">Switch theme</button></div></div>`;
  },

  help() {
    const q = [
      ['How do I book a car?', 'Open Browse cars, choose a car, pick your dates and pickup place, then submit your booking.'],
      ['What do I need at pickup?', 'Bring the driver’s license you registered with and a valid ID.'],
      ['Can I cancel a booking?', 'Yes. Go to My Bookings and select Cancel booking on the trip.'],
      ['Where do I find my receipt?', 'Open Payments & Receipts and download the receipt for any booking.'],
      ['How do I pay the remaining balance?', 'If you chose a down payment, open Payments & Receipts and select Pay remaining balance on that booking.'],
      ['What happens to a draft booking?', 'It stays in Draft Bookings until you submit or delete it.']
    ];
    return head('Help & FAQs', 'Quick answers to common questions.') +
      `<div class="card" style="max-width:820px">${q.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`;
  },

  contact() {
    return head('Contact Support', 'Send us a message and we will reply by email.') +
      `<form class="card" id="contactForm" style="max-width:720px">
        <div class="field"><label for="c1">Topic</label><select id="c1"><option>Booking</option><option>Payment</option><option>Account</option><option>Other</option></select></div>
        <div class="field"><label for="c2">Message</label><textarea id="c2" required placeholder="Tell us what happened"></textarea></div>
        <button class="btn" type="submit">Send message</button></form>`;
  }
};

/* ---------- router ---------- */
function render() {
  const v = (location.hash || '#overview').slice(1);
  const view = views[v] ? v : 'overview';
  const c = $('#content');
  c.innerHTML = views[view]();
  c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap');
  $$('.nav').forEach(n => n.classList.toggle('active', n.dataset.view === view));
  closeMenu();
  window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', render);
window.addEventListener('storage', e => {   // admin confirmed a return / approval in another tab
  if (e.key === BOOKINGS_KEY) { bookings = store.get(BOOKINGS_KEY, []); render(); }
});
// coming back with the Back button: read the latest saved bookings again
window.addEventListener('pageshow', () => { bookings = store.get(BOOKINGS_KEY, []); render(); });

/* ---------- actions ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2400); }

// Confirmation popup: closes with the cancel button, Esc, or a click on the dark background.
function confirmBox(title, text, yes, cb, no = 'Keep it') {
  const m = document.createElement('div'); m.className = 'modal-bg';
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${title}</h3><p>${text}</p>
    <div class="row"><button class="btn ghost" data-x>${no}</button><button class="btn danger" data-ok>${yes}</button></div></div>`;
  const onKey = e => { if (e.key === 'Escape') close(); };
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.dataset.x !== undefined) close();
    if (e.target.dataset.ok !== undefined) { close(); cb(); }
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(m);
  m.querySelector('[data-x]').focus();   // focus the safe button first
}
const byId = id => bookings.find(b => b.id === id);

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const { act, id } = el.dataset, b = byId(id);
  if (act === 'cancel') confirmBox('Cancel this booking?', `${b.car} on ${fmt(b.pickup)} will be cancelled.`, 'Cancel booking',
    () => { b.status = 'cancelled'; save(); render(); toast('Booking cancelled'); });
  if (act === 'delete') confirmBox('Delete this draft?', 'This cannot be undone.', 'Delete draft',
    () => { bookings = bookings.filter(x => x.id !== id); save(); render(); toast('Draft deleted'); });
  if (act === 'details') alert(`${b.car}\nPickup: ${fmt(b.pickup)}${b.place ? ' at ' + b.place : ''}\nReturn: ${fmt(b.dropoff)}\nTotal: ${peso(totalOf(b))}${balanceOf(b) > 0 ? '\nRemaining balance: ' + peso(balanceOf(b)) : ''}`);
  if (act === 'hfilter') { views._hf = id; render(); }
  if (act === 'toggle') { const s = store.get('rr_settings', { email: true, sms: false, reminders: true }); s[id] = !s[id]; store.set('rr_settings', s); render(); }
  if (act === 'theme') setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  if (act === 'receipt') downloadReceipt(b);
});

document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'profileForm') {
    Object.assign(user, Object.fromEntries(new FormData(e.target)));
    const key = SESSION_KEYS.find(k => store.get(k, null)) || 'currentUser';
    store.set(key, user);
    // keep the sign-up account list in sync (same key as signup.js)
    const accounts = store.get('rentride_users', null);
    if (Array.isArray(accounts)) {
      const acc = accounts.find(a => a.id === user.id);
      if (acc) {
        Object.assign(acc, { firstName: user.firstName, lastName: user.lastName, email: (user.email || '').toLowerCase(), contact: user.phone, address: user.address });
        store.set('rentride_users', accounts);
      }
    }
    paintUser(); toast('Profile saved');
  }
  if (e.target.id === 'contactForm') { e.target.reset(); toast('Message sent. We will reply by email.'); }
});

function downloadReceipt(b) {
  const bal = balanceOf(b);
  const txt = `RENT RIDE – RECEIPT\n\nBooking: ${b.id}\nName: ${fullName()}\nCar: ${b.car}\nPickup: ${fmt(b.pickup)}${b.place ? ' (' + b.place + ')' : ''}\nReturn: ${fmt(b.dropoff)}\nDays: ${days(b)}\nRate: ${peso(b.rate)} / day\n\nTotal amount: ${peso(totalOf(b))}\nPayment type: ${isDown(b) ? 'Down payment' : 'Full payment'}\nAmount paid: ${peso(paidOf(b))}\n${bal > 0 ? 'Remaining balance: ' + peso(bal) + '\n' : 'Status: Fully paid\n'}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
  a.download = `receipt-${b.id}.txt`; a.click(); URL.revokeObjectURL(a.href);
}

/* ---------- theme, menu, logout ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t; localStorage.setItem('rr_theme', t);
  $$('#themeToggle button').forEach(x => x.classList.toggle('active', x.dataset.theme === t));
}
$('#themeToggle').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTheme(b.dataset.theme); });
setTheme(localStorage.getItem('rr_theme') || 'dark');

const closeMenu = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('open'); };
$('#menuBtn').onclick = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('open'); };
$('#scrim').onclick = closeMenu;

$('#logoutBtn').onclick = () => confirmBox('Log out?', 'Are you sure you want to log out? You will need to log in again to see your bookings.', 'Yes, log out', () => {
  SESSION_KEYS.forEach(k => localStorage.removeItem(k));
  sessionStorage.removeItem('rentride:session');
  localStorage.removeItem('rentride:session');
  location.href = 'index.html';
}, 'Cancel');

function paintUser() {
  $('#userName').textContent = fullName();
  $('#avatar').textContent = (user.firstName || 'G')[0].toUpperCase();

  const loc = $('#userLocation');
  if (loc) {
    loc.textContent = user.address || '';
    loc.closest('.loc').hidden = !user.address;   // hide the label if there is no address
  }
}
paintUser();
render();