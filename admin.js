/* Rent Ride - admin dashboard */
(function () {
  const me = window.Auth && Auth.current();
  if (!me || me.role !== 'administrator') { location.replace('login.html'); return; }

  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  const S = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };

  /* ---------- data ---------- */
  /* Fleet matches CARS in cars.js (same brand, model, price, seats, fuel, bags, transmission, engine, photo) */
  const car = (id, brand, model, type, rate, seats, fuel, bags, trans, engine, img) =>
    ({ id, brand, model, name: brand + ' ' + model, type, plate: '', rate, seats, fuel, bags, trans, engine, status: 'Available', img });

  const SEED = [
    /* Sedan */
    car('C1', 'Toyota', 'Vios', 'Sedan', 2000, 5, 'Gasoline', 3, 'Automatic', '1.3L 4-cylinder DOHC Dual VVT-i', 'cars/viossideangle.png'),
    car('C2', 'Honda', 'City', 'Sedan', 2300, 5, 'Gasoline', 3, 'Automatic', '1.5L 4-cylinder DOHC i-VTEC', 'cars/hondacity.png'),
    car('C3', 'Nissan', 'Almera', 'Sedan', 2000, 5, 'Gasoline', 3, 'Automatic', '1.0L 3-cylinder turbocharged', 'cars/almera.png'),
    car('C4', 'Mitsubishi', 'Mirage G4', 'Sedan', 1800, 5, 'Gasoline', 2, 'Automatic', '1.2L 3-cylinder DOHC MIVEC', 'cars/mirage.png'),
    car('C5', 'Hyundai', 'Accent', 'Sedan', 1900, 5, 'Gasoline', 3, 'Automatic', '1.4L 4-cylinder DOHC Gamma', 'cars/accent.png'),
    /* SUV */
    car('C6', 'Toyota', 'Fortuner', 'SUV', 4000, 7, 'Diesel', 4, 'Automatic', '2.8L 4-cylinder turbo diesel (1GD-FTV)', 'cars/fortuner.png'),
    car('C7', 'Mitsubishi', 'Montero Sport', 'SUV', 3800, 7, 'Diesel', 4, 'Automatic', '2.4L 4-cylinder MIVEC turbo diesel', 'cars/montero.png'),
    car('C8', 'Ford', 'Everest', 'SUV', 4200, 7, 'Diesel', 4, 'Automatic', '2.0L 4-cylinder bi-turbo diesel', 'cars/everest.png'),
    car('C9', 'Isuzu', 'mu-X', 'SUV', 3800, 7, 'Diesel', 4, 'Automatic', '1.9L 4-cylinder Ddi Blue Power turbo diesel', 'cars/mux.png'),
    car('C10', 'Nissan', 'Terra', 'SUV', 3800, 7, 'Diesel', 4, 'Automatic', '2.5L 4-cylinder turbo diesel (YD25)', 'cars/terra.png'),
    /* Van */
    car('C11', 'Toyota', 'HiAce', 'Van', 4500, 12, 'Diesel', 6, 'Manual', '2.8L 4-cylinder turbo diesel (1GD-FTV)', 'cars/grandia.png'),
    car('C12', 'Nissan', 'Urvan', 'Van', 4000, 15, 'Diesel', 6, 'Manual', '2.5L 4-cylinder turbo diesel (YD25)', 'cars/urvan.png'),
    car('C13', 'Hyundai', 'Staria', 'Van', 5000, 9, 'Diesel', 5, 'Automatic', '2.2L 4-cylinder CRDi turbo diesel', 'cars/staria.png'),
    car('C14', 'Toyota', 'Granvia', 'Van', 5500, 9, 'Diesel', 5, 'Automatic', '2.8L 4-cylinder turbo diesel (1GD-FTV)', 'cars/granvia.png'),
    car('C15', 'Foton', 'Traveller', 'Van', 3800, 15, 'Diesel', 6, 'Manual', '2.8L 4-cylinder turbo diesel', 'cars/foton.png'),
    /* Pickup Truck */
    car('C16', 'Toyota', 'Hilux', 'Pickup Truck', 3500, 5, 'Diesel', 3, 'Automatic', '2.4L 4-cylinder turbo diesel (2GD-FTV)', 'cars/hilux.png'),
    car('C17', 'Ford', 'Ranger', 'Pickup Truck', 3800, 5, 'Diesel', 3, 'Automatic', '2.0L 4-cylinder bi-turbo diesel', 'cars/ranger.png'),
    car('C18', 'Mitsubishi', 'Triton', 'Pickup Truck', 3300, 5, 'Diesel', 3, 'Automatic', '2.4L 4-cylinder MIVEC turbo diesel', 'cars/triton.png'),
    car('C19', 'Isuzu', 'D-Max', 'Pickup Truck', 3300, 5, 'Diesel', 3, 'Automatic', '1.9L 4-cylinder Ddi Blue Power turbo diesel', 'cars/dmax.png'),
    car('C20', 'Nissan', 'Navara', 'Pickup Truck', 3500, 5, 'Diesel', 3, 'Automatic', '2.5L 4-cylinder turbo diesel (YD25)', 'cars/navara.png'),
    /* Luxury */
    car('C21', 'Mercedes-Benz', 'E-Class', 'Luxury', 8500, 5, 'Gasoline', 3, 'Automatic', '2.0L 4-cylinder turbocharged', 'cars/benz.png'),
    car('C22', 'BMW', '5 Series', 'Luxury', 8500, 5, 'Gasoline', 3, 'Automatic', '2.0L 4-cylinder TwinPower Turbo', 'cars/bmw5.png'),
    car('C23', 'Lexus', 'ES', 'Luxury', 7500, 5, 'Hybrid', 3, 'Automatic', '2.5L 4-cylinder hybrid', 'cars/lexus.png'),
    car('C24', 'Mercedes-Benz', 'GLE', 'Luxury', 10000, 5, 'Diesel', 4, 'Automatic', '2.0L 4-cylinder turbo diesel', 'cars/gle.png'),
    car('C25', 'BMW', 'X5', 'Luxury', 10000, 5, 'Diesel', 4, 'Automatic', '3.0L 6-cylinder TwinPower Turbo diesel', 'cars/x5.png')
  ];

  /* built-in team members (shown in Staff Management) */
  const TEAM = ['Rica Mae Completo', 'Mary Chelsy Garcia', 'Jeeloh Gonzaga', 'Rian Palma', 'Princess Janelle Mayor', 'Precious Rheiane Veran'];

  /* load fleet. First run after this update: rebuild from SEED, but keep plate/status
     of cars with the same name and keep any custom cars the admin added before. */
  let cars = S.get('rr_cars3', null);
  if (!cars) {
    const prev = S.get('rr_cars2', []);
    cars = SEED.map(s => { const o = prev.find(p => p.name === s.name); return o ? { ...s, plate: o.plate || '', status: o.status || s.status } : s; })
      .concat(prev.filter(p => !SEED.some(s => s.name === p.name)).map(p => ({ brand: '', model: p.name, seats: 5, fuel: 'Gasoline', bags: 2, trans: 'Automatic', engine: '', ...p })));
    S.set('rr_cars3', cars);
  }
  const saveCars = () => S.set('rr_cars3', cars);
  const accounts = () => S.get('rentride_users', []);
  const roleOf = u => String(u.role || 'Customer').toLowerCase();
  const customers = () => accounts().filter(u => roleOf(u) === 'customer');
  const staff = () => accounts().filter(u => roleOf(u) === 'staff');
  const demoStaff = () => S.get('cebudrive:users', []).filter(u => u.role === 'staff');

  /* Reads EVERY rr_bookings_* key in localStorage (same way availability.js does), so bookings
     from any account show up, even if the account is not in the customers list (e.g. demo accounts).
     Drafts are skipped. */
  const bookings = () => {
    const out = [], users = accounts();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.indexOf('rr_bookings_') !== 0) continue;
      const owner = k.slice('rr_bookings_'.length);
      const u = users.find(x => String(x.id || x.email) === owner || String(x.email || '').toLowerCase() === owner.toLowerCase());
      const who = u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() : owner;
      S.get(k, []).filter(b => b && b.status !== 'draft')
        .forEach(b => out.push({ ...b, _k: k, _who: who }));
    }
    return out;
  };
  const editBooking = (k, id, fn) => { const l = S.get(k, []), b = l.find(x => x.id === id); if (b) { fn(b); S.set(k, l); } };
  // same rule as booking.js: same-day = 1 day, otherwise the number of days between pick-up and return
  const days = b => Number(b.days) || Math.max(1, Math.round((new Date(b.dropoff) - new Date(b.pickup)) / 864e5));
  const total = b => b.rate * days(b);
  /* What the customer really owes / paid. booking.js saves totalAmount (rental + driver + deposit) and paymentType.
     A down payment is only 50% of the total, so only that part counts as paid until the balance is paid. */
  const totalOf = b => Number(b.totalAmount) || total(b);
  const paidAmt = b => b.amountPaid != null ? Number(b.amountPaid) : (b.paymentType === 'down-payment' ? Math.round(totalOf(b) * 0.5) : totalOf(b));
  const balanceOf = b => Math.max(0, totalOf(b) - paidAmt(b));
  const fmt = d => d ? new Date(d + 'T00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const COL = { confirmed: 'green', pending: 'orange', draft: 'grey', completed: 'blue', cancelled: 'red', Available: 'green', Rented: 'blue', Maintenance: 'orange' };
  const badge = s => `<span class="bd ${COL[s] || 'grey'}">${esc(s)}</span>`;

  /* A car is Rented only after the admin APPROVES the booking (status confirmed / return-requested).
     A pending booking does NOT make it Rented. It goes back to Available once the admin marks it
     returned (completed) or cancels it. Cars under Maintenance are left alone. */
  const slug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  function syncCars() {
    // matches by car id (same slug as cars.js / booking.js), so renamed or custom names can't break it
    const active = new Set(bookings().filter(b => ['confirmed', 'return-requested'].includes(b.status)).map(b => b.carId || slug(b.car)));
    let changed = false;
    cars.forEach(c => {
      if (c.status === 'Maintenance') return;
      if (active.has(slug(c.name))) {
        if (c.status !== 'Rented') { c.status = 'Rented'; c.auto = true; changed = true; }
      } else if (c.auto) {
        c.status = 'Available'; delete c.auto; changed = true;
      }
    });
    if (changed) saveCars();
  }

  /* ---------- pieces ---------- */
  const head = (t, sub, btn = '') => `<div class="ph"><div><h1>${t}</h1><p>${sub}</p></div>${btn}</div>`;
  const empty = t => `<div class="card empty">${t}</div>`;
  const table = (heads, rows) => rows.length ? `<div class="card tw"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : empty('Nothing here yet.');
  const stat = (l, n, s) => `<div class="card"><div class="mu">${l}</div><div class="num">${n}</div><div class="mu sm">${s}</div></div>`;
  const act = (a, id, label, cls = 'g', k = '') => `<button class="btn s ${cls}" data-act="${a}" data-id="${esc(id)}" data-k="${esc(k)}">${label}</button>`;


  /* ---------- charts (plain SVG, no library) ---------- */
  const short = v => v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v));
  function axis(W, H, L, B, T, max, fmtv) {
    return [0, .5, 1].map(t => { const y = H - B - (H - B - T) * t; return `<line x1="${L}" x2="${W - 10}" y1="${y}" y2="${y}" class="gl"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="lbl">${fmtv(max * t)}</text>`; }).join('');
  }
  function barChart(d) {
    const W = 420, H = 230, L = 36, B = 32, T = 16, max = Math.max(1, ...d.map(x => x.v)), bw = (W - L - 10) / d.length;
    return `<svg viewBox="0 0 ${W} ${H}" class="chart">${axis(W, H, L, B, T, max, v => Math.round(v))}${d.map((x, i) => {
      const h = (H - B - T) * x.v / max, bx = L + i * bw + bw * .2, cx = bx + bw * .3;
      return `<rect x="${bx}" y="${H - B - h}" width="${bw * .6}" height="${h}" rx="6" style="fill:${x.c}"><title>${esc(x.l)}: ${x.v}</title></rect><text x="${cx}" y="${H - B - h - 6}" text-anchor="middle" class="lbl">${x.v}</text><text x="${cx}" y="${H - 12}" text-anchor="middle" class="lbl">${esc(x.l)}</text>`;
    }).join('')}</svg>`;
  }
  function lineChart(d) {
    const W = 420, H = 230, L = 44, B = 32, T = 16, max = Math.max(1, ...d.map(x => x.v)), step = (W - L - 16) / (d.length - 1 || 1);
    const pt = d.map((x, i) => [L + i * step, H - B - (H - B - T) * x.v / max]);
    const path = pt.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart">${axis(W, H, L, B, T, max, v => '₱' + short(v))}<path d="${path} L${pt[pt.length - 1][0]} ${H - B} L${pt[0][0]} ${H - B} Z" class="area"/><path d="${path}" class="ln"/>${pt.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" class="dot"><title>${esc(d[i].l)}: ${peso(d[i].v)}</title></circle><text x="${p[0]}" y="${H - 12}" text-anchor="middle" class="lbl">${esc(d[i].l)}</text>`).join('')}</svg>`;
  }
  function donut(d, unit) {
    const T = d.reduce((s, x) => s + x.v, 0), R = 70, C = 2 * Math.PI * R; let off = 0;
    const seg = T ? d.filter(x => x.v).map(x => { const len = x.v / T * C, out = `<circle r="${R}" cx="100" cy="100" fill="none" stroke-width="26" style="stroke:${x.c}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 100 100)"><title>${esc(x.l)}: ${x.v}</title></circle>`; off += len; return out; }).join('') : `<circle r="${R}" cx="100" cy="100" fill="none" stroke-width="26" style="stroke:var(--line)"/>`;
    return `<svg viewBox="0 0 200 200" class="chart donut">${seg}<text x="100" y="104" text-anchor="middle" class="big">${T}</text><text x="100" y="124" text-anchor="middle" class="lbl">${unit}</text></svg><div class="leg">${d.map(x => `<span><i style="background:${x.c}"></i>${esc(x.l)} (${x.v})</span>`).join('')}</div>`;
  }

  /* ---------- views ---------- */
  const views = {
    dashboard() {
      const b = bookings(), rev = b.filter(x => x.paid).reduce((s, x) => s + paidAmt(x), 0), n = s => cars.filter(c => c.status === s).length;
      const recent = b.filter(x => x.status !== 'draft').sort((p, q) => (q.pickup || '').localeCompare(p.pickup || '')).slice(0, 5);
      return head('Admin Dashboard', 'Overview of your car rental business.') +
        `<div class="grid">${stat('Total Cars', cars.length, 'Registered vehicles')}${stat('Total Bookings', b.length, 'All time')}${stat('Total Customers', customers().length, 'Registered accounts')}${stat('Total Revenue', peso(rev), 'Payments received')}</div>
        <h3>At a glance</h3><div class="grid">${stat('Pending Reservations', b.filter(x => x.status === 'pending').length, 'Need approval')}${stat('Available Cars', n('Available'), 'Ready to rent')}${stat('Currently Rented', n('Rented'), 'Approved, on the road')}${stat('Under Maintenance', n('Maintenance'), 'In the shop')}${stat('Awaiting Return', b.filter(x => ['confirmed', 'return-requested'].includes(x.status)).length, 'Approved, not yet returned')}${stat('Staff', TEAM.length + staff().length + demoStaff().length, 'Team members')}</div>
        <h3>Recent bookings</h3><div class="card">${recent.length ? recent.map(x => `<div class="rb"><div><b>${esc(x.car)}</b><div class="mu sm">${esc(x._who)} · ${fmt(x.pickup)}</div></div>${badge(x.status)}</div>`).join('') : '<p class="mu">No bookings yet. They will show up here.</p>'}<a class="btn g s" href="#bookings" style="display:inline-block;margin-top:12px;text-decoration:none">View all</a></div>`;
    },
    cars() {
      return head('Car Management', 'Add, edit and remove vehicles.', `<button class="btn" data-act="car-add">+ Add car</button><button class="btn g" data-act="car-reset" style="margin-left:8px">Reset to site fleet</button>`) +
        table(['', 'Car', 'Type', 'Seats', 'Fuel', 'Trans.', 'Bags', 'Plate', 'Rate / day', 'Status', ''], cars.map(c => [
          c.img ? `<img class="thumb" src="${esc(c.img)}" alt="" onerror="this.style.visibility='hidden'">` : '',
          `<b>${esc(c.name)}</b>` + (c.engine ? `<div class="mu sm">${esc(c.engine)}</div>` : ''),
          esc(c.type), esc(c.seats ?? '—'), esc(c.fuel || '—'), esc(c.trans || '—'), esc(c.bags ?? '—'), esc(c.plate || '—'), peso(c.rate), badge(c.status),
          act('car-edit', c.id, 'Edit') + ' ' + act('car-del', c.id, 'Delete', 'd')]));
    },
    bookings() {
      return head('Booking Management', 'Approve or cancel customer bookings. The car becomes unavailable once you approve, until you mark it returned in Returns.') +
        table(['Booking', 'Customer', 'Car', 'Dates', 'Total', 'Paid by customer', 'Balance', 'Status', ''], bookings().map(b => [esc(b.id), esc(b._who), esc(b.car), fmt(b.pickup) + ' – ' + fmt(b.dropoff), peso(totalOf(b)), peso(paidAmt(b)), peso(balanceOf(b)), badge(b.status),
        (b.status === 'pending' ? act('bk-confirmed', b.id, 'Approve', '', b._k) + ' ' : '') + (['pending', 'confirmed'].includes(b.status) ? act('bk-cancelled', b.id, 'Cancel', 'd', b._k) : '')]));
    },
    returns() {
      const d = new Date(), today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const list = bookings().filter(b => ['confirmed', 'return-requested'].includes(b.status)).sort((p, q) => (p.dropoff || '').localeCompare(q.dropoff || ''));
      return head('Returns', 'Approved bookings waiting for the car to come back. A car can only be marked as returned once the customer has fully paid.') +
        table(['Booking', 'Customer', 'Car', 'Pick-up', 'Return date', 'Return status', 'Payment', ''], list.map(b => [
          esc(b.id), esc(b._who), esc(b.car), fmt(b.pickup), fmt(b.dropoff),
          b.status === 'return-requested' ? '<span class="bd orange">Return requested</span>'
            : b.dropoff && b.dropoff < today ? '<span class="bd red">Overdue</span>'
              : b.dropoff === today ? '<span class="bd orange">Due today</span>'
                : '<span class="bd blue">On rental</span>',
          balanceOf(b) > 0 ? `<span class="bd red">Balance ${peso(balanceOf(b))}</span>` : '<span class="bd green">Fully paid</span>',
          // the car can only be marked returned once the customer has fully paid
          balanceOf(b) > 0
            ? `<button class="btn s g" disabled aria-disabled="true" title="The customer still has a balance to pay" style="opacity:.45;cursor:not-allowed">Mark returned</button>`
            : act('bk-completed', b.id, 'Mark returned', '', b._k)
        ]));
    },
    customers() {
      return head('Customer Management', 'Everyone who signed up as a customer.') +
        table(['Name', 'Email', 'Contact', 'Address', 'License no.', 'Joined'], customers().map(u => [esc(u.firstName + ' ' + u.lastName), esc(u.email), esc(u.contact), esc(u.address), esc(u.license), fmt((u.createdAt || '').slice(0, 10))]));
    },
    payments() {
      const b = bookings().filter(x => x.status !== 'draft'), live = b.filter(x => ['pending', 'confirmed', 'return-requested'].includes(x.status));
      const received = b.filter(x => x.paid).reduce((s, x) => s + paidAmt(x), 0);
      const awaiting = b.filter(x => !x.paid && x.status !== 'cancelled').reduce((s, x) => s + paidAmt(x), 0);
      const due = live.reduce((s, x) => s + balanceOf(x), 0);
      return head('Payment Management', 'Mark a booking as paid once you received what the customer paid. Only the amount the customer really paid is counted.') +
        `<div class="grid" style="margin-bottom:16px">${stat('Received', peso(received), 'Marked as paid')}${stat('Awaiting confirmation', peso(awaiting), 'Paid by customers, not yet marked')}${stat('Balance to collect', peso(due), 'Down payment balances')}</div>` +
        table(['Booking', 'Customer', 'Total', 'Paid by customer', 'Balance', 'Payment', 'Confirmed', ''], b.map(x => [esc(x.id), esc(x._who), peso(totalOf(x)), peso(paidAmt(x)), peso(balanceOf(x)),
        x.paymentType === 'down-payment' ? (balanceOf(x) > 0 ? '<span class="bd orange">Down payment</span>' : '<span class="bd green">Fully paid</span>') : '<span class="bd green">Full payment</span>',
        x.paid ? badge('confirmed').replace('confirmed', 'Paid') : badge('pending').replace('pending', 'Unpaid'), act('pay', x.id, x.paid ? 'Mark unpaid' : 'Mark paid', '', x._k)]));
    },
    staff() {
      const team = TEAM.map(n => [esc(n), '—', '—', badge('Available').replace('Available', 'Active'), '']);
      const real = staff().map(u => [esc(u.firstName + ' ' + u.lastName), esc(u.email), esc(u.contact), badge('Available').replace('Available', 'Active'), act('st-del', u.id, 'Remove', 'd')]);
      const demo = demoStaff().map(u => [esc(u.name), esc(u.email), '', `<span class="bd grey">Demo account</span>`, '']);
      return head('Staff Management', 'Staff you add here can log in with their email and password.', `<button class="btn" data-act="st-add">+ Add staff</button>`) +
        table(['Name', 'Email', 'Contact', 'Status', ''], team.concat(real, demo));
    },
    reports() {
      const b = bookings(), paid = b.filter(x => x.paid), rev = paid.reduce((s, x) => s + paidAmt(x), 0), live = b.filter(x => x.status !== 'draft');
      const months = [], now = new Date();
      for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), l: d.toLocaleString('en', { month: 'short' }), v: 0 }); }
      paid.forEach(x => { const m = months.find(q => q.k === (x.pickup || '').slice(0, 7)); if (m) m.v += paidAmt(x); });
      const st = [['pending', 'var(--warn)'], ['confirmed', 'var(--ok)'], ['completed', '#7da2ff'], ['cancelled', 'var(--bad)']].map(([k, c]) => ({ l: k[0].toUpperCase() + k.slice(1), v: b.filter(x => x.status === k).length, c }));
      const fleet = [['Available', 'var(--ok)'], ['Rented', '#7da2ff'], ['Maintenance', 'var(--warn)']].map(([k, c]) => ({ l: k, v: cars.filter(x => x.status === k).length, c }));
      const byCar = {}; paid.forEach(x => { byCar[x.car] = (byCar[x.car] || 0) + paidAmt(x); });
      const top = Object.entries(byCar).sort((p, q) => q[1] - p[1]).slice(0, 5), topMax = top.length ? top[0][1] : 1;
      const done = live.length ? Math.round(b.filter(x => x.status === 'completed').length / live.length * 100) : 0;
      return head('Reports & Analytics', 'Charts of your bookings, revenue and fleet.') +
        `<div class="grid" style="margin-bottom:16px">${stat('Total revenue', peso(rev), 'Payments received')}${stat('Avg. booking value', peso(paid.length ? rev / paid.length : 0), paid.length + ' paid bookings')}${stat('Completion rate', done + '%', 'Completed vs all bookings')}</div>
        <div class="grid g2"><div class="card"><h3 style="margin-top:0">Revenue (last 6 months)</h3>${lineChart(months)}</div>
        <div class="card"><h3 style="margin-top:0">Bookings by status</h3>${barChart(st)}</div>
        <div class="card"><h3 style="margin-top:0">Fleet status</h3>${donut(fleet, 'cars')}</div>
        <div class="card"><h3 style="margin-top:0">Top cars by revenue</h3>${top.length ? top.map(([n, v]) => `<div>${esc(n)} · ${peso(v)}</div><div class="bar"><i style="width:${v / topMax * 100}%"></i></div>`).join('') : '<p class="mu">No paid bookings yet.</p>'}</div></div>`;
    },
    messages() {
      const m = S.get('rr_messages', []);
      return head('Messages / Inquiries', 'Messages sent from customer support forms.') + (m.length ? table(['From', 'Topic', 'Message'], m.map(x => [esc(x.from), esc(x.topic), esc(x.text)])) : empty('No messages yet.'));
    },
    settings() {
      return head('Settings', 'Appearance and account.') + `<div class="card" style="max-width:520px"><p>Signed in as <b>${esc(me.name)}</b> (${esc(me.email)})</p><button class="btn g" data-act="theme">Switch light / dark</button></div>`;
    }
  };

  /* ---------- modal form ---------- */
  function formModal(title, fields, onSave) {
    const m = document.createElement('div'); m.className = 'mbg';
    m.innerHTML = `<form class="modal"><h3 style="margin-top:0">${title}</h3>${fields.map(f => `<div class="f"><label>${f.l}</label>${f.opts ? `<select name="${f.n}">${f.opts.map(o => `<option${o === f.v ? ' selected' : ''}>${o}</option>`).join('')}</select>` : `<input name="${f.n}" type="${f.t || 'text'}" value="${esc(f.v ?? '')}"${f.t === 'number' ? ' min="0"' : ''}${f.opt ? '' : ' required'}>`}</div>`).join('')}<div class="row"><button type="button" class="btn g" data-x>Cancel</button><button class="btn">Save</button></div></form>`;
    m.addEventListener('click', e => { if (e.target === m || e.target.dataset.x !== undefined) m.remove(); });
    m.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); if (await onSave(Object.fromEntries(new FormData(e.target))) !== false) m.remove(); });
    document.body.appendChild(m);
  }
  const carFields = c => [
    { n: 'brand', l: 'Brand', v: c.brand },
    { n: 'model', l: 'Model', v: c.model },
    { n: 'type', l: 'Type', v: c.type, opts: ['Sedan', 'SUV', 'Van', 'Pickup Truck', 'Luxury'] },
    { n: 'plate', l: 'Plate number (optional)', v: c.plate, opt: true },
    { n: 'rate', l: 'Rate per day (₱)', t: 'number', v: c.rate },
    { n: 'seats', l: 'Seat capacity', t: 'number', v: c.seats },
    { n: 'fuel', l: 'Fuel type', v: c.fuel, opts: ['Gasoline', 'Diesel', 'Hybrid'] },
    { n: 'bags', l: 'Luggage (bags)', t: 'number', v: c.bags },
    { n: 'trans', l: 'Transmission', v: c.trans, opts: ['Automatic', 'Manual'] },
    { n: 'engine', l: 'Engine', v: c.engine, opt: true },
    { n: 'img', l: 'Photo path (e.g. cars/vios.png)', v: c.img, opt: true },
    { n: 'status', l: 'Status', v: c.status, opts: ['Available', 'Rented', 'Maintenance'] }
  ];
  const carData = d => ({ ...d, brand: d.brand.trim(), model: d.model.trim(), name: (d.brand.trim() + ' ' + d.model.trim()).trim(), rate: Number(d.rate), seats: Number(d.seats), bags: Number(d.bags) });

  /* ---------- actions ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const { act: a, id, k } = el.dataset;
    if (a === 'car-add') formModal('Add car', carFields({ type: 'Sedan', status: 'Available', fuel: 'Gasoline', trans: 'Automatic', seats: 5, bags: 3 }), d => { cars.push({ id: 'C' + Date.now(), ...carData(d) }); saveCars(); render(); toast('Car added'); });
    if (a === 'car-edit') { const c = cars.find(x => x.id === id); formModal('Edit car', carFields(c), d => { Object.assign(c, carData(d)); saveCars(); render(); toast('Car updated'); }); }
    if (a === 'car-del' && confirm('Delete this car?')) { cars = cars.filter(x => x.id !== id); saveCars(); render(); toast('Car deleted'); }
    if (a === 'car-reset' && confirm('Reset the fleet to the 25 cars on the website? Cars you added yourself will be removed.')) { cars = JSON.parse(JSON.stringify(SEED)); saveCars(); render(); toast('Fleet reset'); }

    // Two customers can request the same car while it is pending, but only one can be approved at a time
    if (a === 'bk-confirmed') {
      const all = bookings(), target = all.find(x => x.id === id);
      if (target && all.some(x => x.id !== id && x.car === target.car && ['confirmed', 'return-requested'].includes(x.status))) {
        toast(target.car + ' is already approved for another booking. Mark it returned first.');
        return;
      }
    }

    // Block "Mark returned" while the customer still has a balance (also protects against a stale page)
    if (a === 'bk-completed') {
      const bk = bookings().find(x => x.id === id);
      if (bk && balanceOf(bk) > 0) {
        toast('Cannot mark as returned: the customer still has a balance of ' + peso(balanceOf(bk)) + '.');
        return;
      }
    }

    if (a.startsWith('bk-')) {
      const status = a.slice(3);
      // Returns page: ask first, so the admin decides if the car really came back
      if (status === 'completed' && !confirm('Has this car been returned? Click OK to confirm. The car will be available again on the website.')) return;
      editBooking(k, id, b => { b.status = status; });
      render();
      toast(status === 'confirmed' ? 'Approved. The car stays unavailable until you mark it returned (see Returns).'
        : status === 'completed' ? 'Car marked as returned. It is available again.'
          : 'Booking updated');
    }
    if (a === 'pay') { editBooking(k, id, b => { b.paid = !b.paid; }); render(); toast('Payment updated'); }
    if (a === 'st-del' && confirm('Remove this staff account?')) { S.set('rentride_users', accounts().filter(u => String(u.id) !== id)); render(); toast('Staff removed'); }
    if (a === 'st-add') formModal('Add staff', [{ n: 'firstName', l: 'First name' }, { n: 'lastName', l: 'Last name' }, { n: 'email', l: 'Email', t: 'email' }, { n: 'contact', l: 'Contact number' }, { n: 'password', l: 'Password (8+ chars, letters and numbers)', t: 'password' }], async d => {
      const email = d.email.trim().toLowerCase();
      if (accounts().some(u => u.email === email) || S.get('cebudrive:users', []).some(u => u.email === email)) { toast('That email is already registered'); return false; }
      if (d.password.length < 8 || !/[A-Za-z]/.test(d.password) || !/\d/.test(d.password)) { toast('Weak password'); return false; }
      const list = accounts(); list.push({ id: Date.now(), firstName: d.firstName.trim(), lastName: d.lastName.trim(), email, contact: d.contact.trim(), address: '', passwordHash: await sha256(d.password), role: 'Staff', createdAt: new Date().toISOString() });
      S.set('rentride_users', list); render(); toast('Staff added');
    });
    if (a === 'theme') setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  });

  /* ---------- router, theme, logout ---------- */
  function render() {
    syncCars();   // cars with an approved (confirmed) booking show as Rented
    const v = views[(location.hash || '#dashboard').slice(1)] ? (location.hash || '#dashboard').slice(1) : 'dashboard';
    const box = $('#content'); box.innerHTML = views[v]();
    box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');   // fade/slide in on every view change
    document.querySelectorAll('.nav').forEach(n => n.classList.toggle('active', n.getAttribute('href') === '#' + v));
  }
  function setTheme(t) { document.documentElement.dataset.theme = t; localStorage.setItem('rr_admin_theme', t); }
  setTheme(localStorage.getItem('rr_admin_theme') || 'dark');
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', render);   // updates the admin page if a booking is made in another tab
  $('#who').textContent = me.name;
  $('#logoutBtn').onclick = () => { Auth.logout(); location.href = 'index.html'; };
  render();
})();

/* ---------- avatar, phone menu and logout pop-up ---------- */

// first letter of the signed-in name goes in the avatar circle
(function () {
  var n = (document.getElementById('who').textContent || 'A').trim();
  document.getElementById('av').textContent = n.charAt(0).toUpperCase() || 'A';
})();

// name shown at the top of the phone menu (uses the signed-in name if there is one)
(function () {
  var n = (document.getElementById('who').textContent || '').trim();
  if (n) {
    document.getElementById('sideWho').textContent = n;
    document.getElementById('sideAv').textContent = n.charAt(0).toUpperCase();
  }
})();

// open / close the menu on phones and tablets (3-line button)
(function () {
  var btn = document.getElementById('menuBtn');
  function setOpen(open) {
    document.body.classList.toggle('nav-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () {
    setOpen(!document.body.classList.contains('nav-open'));
  });
  document.getElementById('closeNav').addEventListener('click', function () { setOpen(false); });
  document.getElementById('overlay').addEventListener('click', function () { setOpen(false); });
  // close after choosing a page
  document.querySelectorAll('.side .nav').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1000) setOpen(false); });
})();

// "Are you sure you want to log out?" pop-up
(function () {
  var confirmed = false;

  function closeMenu() { document.body.classList.remove('nav-open'); }

  function ask() {
    closeMenu();
    var bg = document.createElement('div');
    bg.className = 'mbg confirm';
    bg.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="lgTitle" style="text-align:center">' +
        '<h3 id="lgTitle" style="margin:0 0 8px">Log out?</h3>' +
        '<p class="mu" style="margin:0">Are you sure you want to log out?</p>' +
        '<div class="row" style="justify-content:center;margin-top:22px">' +
          '<button type="button" class="btn g" data-no>Cancel</button>' +
          '<button type="button" class="btn d" data-yes>Yes, log out</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bg);

    function close() {
      bg.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    bg.addEventListener('click', function (e) {
      if (e.target === bg || e.target.hasAttribute('data-no')) close();
      if (e.target.hasAttribute('data-yes')) {
        close();
        confirmed = true;                          // let the original logout run
        document.getElementById('logoutBtn').click();
        confirmed = false;
      }
    });
    bg.querySelector('[data-no]').focus();
  }

  // capture phase: runs before the existing logout code, so we can stop it first
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#logoutBtn');
    if (!b || confirmed) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    ask();
  }, true);
})();