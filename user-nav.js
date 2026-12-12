/* ---------- logout popup ---------- */
document.addEventListener('click', function (e) {
  const btn = e.target.closest('a, button');
  if (!btn || !/^log\s?out$/i.test(btn.textContent.trim())) return;
  e.preventDefault();
  e.stopImmediatePropagation();

  // don't open two popups
  if (document.getElementById('logoutPopup')) return;

  const box = document.createElement('div');
  box.id = 'logoutPopup';
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.65)';
  box.innerHTML = `
    <div role="dialog" aria-modal="true" aria-labelledby="logoutTitle" style="width:100%;max-width:380px;padding:30px 28px;text-align:center;background:#0f131c;border:1px solid #262b36;border-radius:24px;font-family:Poppins,sans-serif">
      <h3 id="logoutTitle" style="margin:0 0 12px;font-size:26px;color:#fff">Log out?</h3>
      <p style="margin:0 0 22px;color:#9aa0b4">Are you sure you want to log out?</p>
      <button type="button" data-no style="padding:14px 30px;margin:4px;border-radius:999px;border:1px solid #333947;background:transparent;color:#fff;font-weight:700;cursor:pointer">Cancel</button>
      <button type="button" data-yes style="padding:14px 30px;margin:4px;border-radius:999px;border:0;background:#ff4949;color:#fff;font-weight:700;cursor:pointer">Yes, log out</button>
    </div>`;
  document.body.appendChild(box);

  const onKey = function (ev) { if (ev.key === 'Escape') close(); };
  const close = function () {
    box.remove();
    document.removeEventListener('keydown', onKey);
  };
  document.addEventListener('keydown', onKey);
  box.querySelector('[data-no]').focus();   // focus the safe button first

  box.onclick = function (ev) {
    if (ev.target === box || ev.target.closest('[data-no]')) close();
    if (ev.target.closest('[data-yes]')) {
      ['currentUser', 'loggedInUser', 'user', 'rentride:session']
        .forEach(k => localStorage.removeItem(k));
      sessionStorage.removeItem('rentride:session');
      if (window.Auth && typeof Auth.logout === 'function') { try { Auth.logout(); } catch (err) { /* ignore */ } }
      location.href = 'index.html';
    }
  };
}, true);

(function () {
  function run() {
    if (!window.Auth) { console.warn('[user-nav] auth.js is not loaded on this page'); return; }
    var me = Auth.current();
    if (!me || String(me.role || '').toLowerCase() === 'administrator') { return; }

    var header = document.querySelector('.topbar'), brand = document.querySelector('.topbar .brand');
    if (!header || !brand) { console.warn('[user-nav] .topbar / .brand not found'); return; }

    /* 1. remove Log in + Sign up */
    var auth = document.querySelector('.topbar .auth');
    if (auth) { auth.style.display = 'none'; }

    /* 2. menu button beside the logo */
    var left = document.createElement('div'); left.className = 'un-left';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'un-btn'; btn.setAttribute('aria-label', 'Open my menu'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    header.insertBefore(left, brand); left.appendChild(btn); left.appendChild(brand);

    /* 3. the side menu (same sections as the user dashboard) */
    var D = 'userdashboard.html';
    var items = [
      ['Main menu'],
      ['Home', 'userHome.html', '<path d="M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>'],
      ['Overview', D + '#overview', '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'],
      ['My Bookings', D + '#bookings', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
      ['Draft Bookings', D + '#drafts', '<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16z"/>'],
      ['Booking History', D + '#history', '<path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.4M3 4v4h4M12 8v5l3 2"/>'],
      ['Account'],
      ['Payments & Receipts', D + '#payments', '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M3 11h18"/>'],
      ['My Profile', D + '#profile', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'],
      ['Settings', D + '#settings', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'],
      ['Support'],
      ['Help & FAQs', 'userFaq.html', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 3.5M12 17h.01"/>'],
      ['Contact Support', D + '#contact', '<path d="M4 5h16v11H9l-5 4z"/>']
    ];
    var name = me.name || 'My account';
    var h = '<div class="un-top"><span class="un-av">' + name.charAt(0).toUpperCase() + '</span><span class="un-name"></span><button type="button" class="un-x" aria-label="Close menu">&times;</button></div>';
    items.forEach(function (it) {
      h += it.length === 1 ? '<div class="un-g">' + it[0] + '</div>'
        : '<a href="' + it[1] + '"><svg viewBox="0 0 24 24">' + it[2] + '</svg>' + it[0].replace('&', '&amp;') + '</a>';
    });
    h += '<button type="button" class="un-out"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>Logout</button>';

    var drawer = document.createElement('aside'); drawer.className = 'un-drawer'; drawer.innerHTML = h;
    drawer.querySelector('.un-name').textContent = name;
    var shade = document.createElement('div'); shade.className = 'un-shade';
    document.body.appendChild(shade); document.body.appendChild(drawer);

    function toggle(open) {
      document.body.classList.toggle('un-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { toggle(!document.body.classList.contains('un-open')); });
    shade.addEventListener('click', function () { toggle(false); });
    drawer.querySelector('.un-x').addEventListener('click', function () { toggle(false); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) { toggle(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggle(false); } });
    // The Logout button in this drawer is handled by the confirmation popup at the top of this file.
  }

  /* styles */
  var css = '\
.un-left{display:flex;align-items:center;gap:14px}\
.un-btn{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:transparent;color:#fff;cursor:pointer;display:grid;place-items:center;transition:background .25s,border-color .25s}\
.un-btn:hover{background:rgba(47,91,255,.18);border-color:#2f5bff}\
.un-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}\
.un-shade{position:fixed;inset:0;background:rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:opacity .3s;z-index:1900}\
.un-drawer{position:fixed;top:0;left:0;bottom:0;width:300px;max-width:86vw;z-index:2000;background:#070a11;border-right:1px solid #1b2130;padding:22px 16px;display:flex;flex-direction:column;overflow-y:auto;font-family:Poppins,system-ui,sans-serif;transform:translateX(-100%);transition:transform .3s ease}\
body.un-open .un-drawer{transform:none}\
body.un-open .un-shade{opacity:1;pointer-events:auto}\
.un-top{display:flex;align-items:center;gap:12px;margin-bottom:14px;padding:0 6px}\
.un-av{width:46px;height:46px;border-radius:50%;background:#2f5bff;color:#fff;display:grid;place-items:center;font-weight:700}\
.un-name{color:#f1f4fb;font-weight:600;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\
.un-x{background:none;border:0;color:#98a1b5;font-size:26px;cursor:pointer;line-height:1}\
.un-g{font-size:13px;color:#98a1b5;margin:18px 0 8px 14px}\
.un-drawer a,.un-out{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:99px;color:#98a1b5;text-decoration:none;font:500 15px Poppins,system-ui,sans-serif;margin-bottom:3px;transition:background .25s,color .25s,transform .25s}\
.un-drawer a:hover{background:rgba(47,91,255,.14);color:#f1f4fb;transform:translateX(4px)}\
.un-drawer svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}\
.un-out{margin-top:auto;background:none;border:0;color:#ef4444;cursor:pointer;text-align:left}\
.un-out:hover{background:rgba(239,68,68,.12)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', run); } else { run(); }
})();