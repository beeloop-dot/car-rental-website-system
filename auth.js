(function () {
  'use strict';

  var USERS = 'rentride:users', SESSION = 'rentride:session', FLASH = 'rentride:flash';
 
  var SITE_USERS = 'rentride_users';
  var ROLES = { customer: 'Customer', staff: 'Staff', administrator: 'Administrator' };

  var HOME = { customer: 'userHome.html', staff: 'staffdashboard.html', administrator: 'admin.html' };
  function homeFor(role) { return HOME[role] || 'index.html'; }
  
  var ACCESS_CODES = { staff: 'CHANGE-ME-STAFF', administrator: 'CHANGE-ME-ADMIN' };

  var DEMO = [
    { name: 'Demo Customer',      email: 'customer@rentride.test', role: 'customer',      password: 'Customer123' },
    { name: 'Demo Staff',         email: 'staff@rentride.test',    role: 'staff',         password: 'Staff123' },
    { name: 'Demo Administrator', email: 'admin@rentride.test',    role: 'administrator', password: 'Admin123' }
  ];

  function read(store, key) { try { return JSON.parse(store.getItem(key)); } catch (e) { return null; } }
  function write(store, key, val) { try { store.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function drop(store, key) { try { store.removeItem(key); } catch (e) {} }
  function storageOK() { try { localStorage.setItem('rentride:t', '1'); localStorage.removeItem('rentride:t'); return true; } catch (e) { return false; } }

  function hex(bytes) { return Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function newSalt() {
    var a = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(a); } else { for (var i = 0; i < 16; i++) { a[i] = Math.floor(Math.random() * 256); } }
    return hex(a);
  }
  var canPbkdf2 = !!(window.crypto && crypto.subtle && window.TextEncoder);
  function hashPassword(pw, salt, algo) {
    algo = algo || (canPbkdf2 ? 'pbkdf2' : 'weak');
    if (algo === 'pbkdf2') {
      if (!canPbkdf2) { return Promise.resolve(null); }   // stored with PBKDF2 but this page is not a secure context
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
        .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, k, 256); })
        .then(function (b) { return 'pbkdf2:' + hex(new Uint8Array(b)); });
    }
    var h = 5381, s = salt + pw;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    return Promise.resolve('weak:' + (h >>> 0).toString(16));
  }
  function sha256(text) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) { return Promise.resolve(null); }
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (b) { return hex(new Uint8Array(b)); });
  }
  function makeUser(name, email, role, password) {
    var salt = newSalt();
    return hashPassword(password, salt).then(function (hash) {
      return { id: 'u' + Date.now().toString(36) + salt.slice(0, 4), name: name, email: email, role: role, salt: salt, hash: hash, created: new Date().toISOString() };
    });
  }

  /* ---------- accounts ---------- */
  var ready = null;
  function init() {
    if (ready) { return ready; }
    ready = Promise.resolve().then(function () {
      var list = read(localStorage, USERS);
      if (list && list.length) { return; }
      return DEMO.reduce(function (p, d) {
        return p.then(function (acc) { return makeUser(d.name, d.email, d.role, d.password).then(function (u) { acc.push(u); return acc; }); });
      }, Promise.resolve([])).then(function (acc) { write(localStorage, USERS, acc); });
    });
    return ready;
  }
  function users() { return read(localStorage, USERS) || []; }
  function siteUser(email) {
    var list = read(localStorage, SITE_USERS);
    if (!Array.isArray(list)) { return null; }
    return list.filter(function (x) { return x && String(x.email || '').toLowerCase() === email; })[0] || null;
  }
  function clean(s) { return String(s || '').trim(); }
  function normEmail(s) { return clean(s).toLowerCase(); }

  function register(d) {
    var role = d.role, email = normEmail(d.email);
    return init().then(function () {
      if (!storageOK()) { return { ok: false, message: 'Your browser is blocking storage, so an account can\u2019t be saved. Turn off private mode and try again.' }; }
      if (!ROLES[role]) { return { ok: false, field: 'role', message: 'Choose a role.' }; }
      if (role !== 'customer' && clean(d.code) !== ACCESS_CODES[role]) { return { ok: false, field: 'code', message: 'That access code is not valid for the ' + ROLES[role].toLowerCase() + ' role.' }; }
      if (users().some(function (u) { return u.email === email; }) || siteUser(email)) { return { ok: false, field: 'email', message: 'An account with this email already exists. Try logging in.' }; }
      return makeUser(clean(d.name), email, role, d.password).then(function (u) {
        var list = users(); list.push(u);
        return write(localStorage, USERS, list) ? { ok: true, user: u } : { ok: false, message: 'Could not save the account. Please try again.' };
      });
    });
  }

  function startSession(s, remember) {
    drop(sessionStorage, SESSION); drop(localStorage, SESSION);
    write(remember ? localStorage : sessionStorage, SESSION, s);
  }
  function login(email, password, role, remember) {
    email = normEmail(email);
    return init().then(function () {
      var u = users().filter(function (x) { return x.email === email; })[0];
      var bad = { ok: false, message: 'Incorrect email or password.' };

      if (!u) {
        var old = siteUser(email);
        if (!old || !old.passwordHash) { return hashPassword(password, 'x').then(function () { return bad; }); }   // similar timing whether or not the email exists
        return sha256(password).then(function (h) {
          if (h === null) { return { ok: false, message: 'Secure login needs this site opened over https:// or localhost.' }; }
          if (h !== old.passwordHash) { return bad; }
          var r = String(old.role || 'customer').toLowerCase();
          if (!ROLES[r]) { r = 'customer'; }
          if (role && r !== role) { return { ok: false, field: 'role', message: 'This account is registered as ' + ROLES[r] + '. Choose that role to log in.' }; }
          var nm = (clean(old.firstName) + ' ' + clean(old.lastName)).trim() || clean(old.name) || old.email;
          var s2 = { id: old.id, name: nm, email: old.email, role: r, at: Date.now() };
          startSession(s2, remember);
          return { ok: true, user: s2 };
        });
      }

      return hashPassword(password, u.salt, u.hash.split(':')[0]).then(function (h) {
        if (h === null) { return { ok: false, message: 'Secure login needs this site opened over https:// or localhost.' }; }
        if (h !== u.hash) { return bad; }
        if (role && u.role !== role) { return { ok: false, field: 'role', message: 'This account is registered as ' + ROLES[u.role] + '. Choose that role to log in.' }; }
        var s = { id: u.id, name: u.name, email: u.email, role: u.role, at: Date.now() };
        startSession(s, remember);
        return { ok: true, user: s };
      });
    });
  }

  function current() { return read(sessionStorage, SESSION) || read(localStorage, SESSION); }
  function logout() { drop(sessionStorage, SESSION); drop(localStorage, SESSION); }
  function hasRole() { var c = current(), a = Array.prototype.slice.call(arguments); return !!c && a.indexOf(c.role) !== -1; }

  /* ---------- own profile ---------- */
  function mine() {
    var s = current(); if (!s) { return null; }
    var list = users();
    for (var i = 0; i < list.length; i++) { if (list[i].id === s.id) { return { list: list, i: i, u: list[i] }; } }
    return null;
  }
  function updateProfile(name, email) {
    return init().then(function () {
      var m = mine();
      if (!m) { return { ok: false, message: 'Session expired. Please log in again.' }; }
      name = clean(name); email = normEmail(email);
      if (name.length < 2) { return { ok: false, message: 'Enter your full name.' }; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { return { ok: false, message: 'Enter a valid email address.' }; }
      if (m.list.some(function (x, j) { return j !== m.i && x.email === email; })) { return { ok: false, message: 'That email is already used by another account.' }; }
      m.u.name = name; m.u.email = email;
      if (!write(localStorage, USERS, m.list)) { return { ok: false, message: 'Could not save your details.' }; }
      var s = current(), store = read(sessionStorage, SESSION) ? sessionStorage : localStorage;
      s.name = name; s.email = email; write(store, SESSION, s);
      return { ok: true, user: s };
    });
  }
  function changePassword(oldPw, newPw) {
    return init().then(function () {
      var m = mine();
      if (!m) { return { ok: false, message: 'Session expired. Please log in again.' }; }
      return hashPassword(oldPw, m.u.salt, m.u.hash.split(':')[0]).then(function (h) {
        if (h === null) { return { ok: false, message: 'Secure password change needs https:// or localhost.' }; }
        if (h !== m.u.hash) { return { ok: false, message: 'Your current password is incorrect.' }; }
        var salt = newSalt();
        return hashPassword(newPw, salt).then(function (nh) {
          m.u.salt = salt; m.u.hash = nh;
          return write(localStorage, USERS, m.list) ? { ok: true } : { ok: false, message: 'Could not save the new password.' };
        });
      });
    });
  }

  window.Auth = { current: current, logout: logout, hasRole: hasRole, register: register, login: login, roles: ROLES, homeFor: homeFor, updateProfile: updateProfile, changePassword: changePassword };

  /* ---------- page helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function showMsg(el, kind, text) { el.className = 'msg show ' + kind; el.textContent = text; }
  function hideMsg(el) { el.className = 'msg'; el.textContent = ''; }
  function fieldErr(form, name, text) {
    var input = form.elements[name], p = $('err-' + name);
    if (p) { p.textContent = text || ''; }
    if (input && input.tagName === 'INPUT' && input.type !== 'checkbox') { if (text) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); } }
  }
  function clearErrs(form) { Array.prototype.forEach.call(form.querySelectorAll('.err'), function (p) { p.textContent = ''; }); Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (i) { i.removeAttribute('aria-invalid'); }); }
  function selectedRole(form) { var r = form.querySelector('input[name="role"]:checked'); return r ? r.value : ''; }
  function setRole(form, role) { var r = form.querySelector('input[name="role"][value="' + role + '"]'); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
  function busy(btn, on, label) { btn.disabled = on; if (label) { btn.textContent = label; } }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  Array.prototype.forEach.call(document.querySelectorAll('[data-toggle]'), function (b) {
    b.addEventListener('click', function () {
      var i = $(b.getAttribute('data-toggle')), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', show ? 'true' : 'false');
    });
  });

  /* ---------- login.html ---------- */
  var lf = $('loginForm');
  if (lf) {
    var lmsg = $('loginMsg'), lbtn = $('loginBtn'), signed = $('signedIn');
    init();

    function showSigned() {
      var c = current(); if (!c) { return; }
      $('signedName').textContent = c.name; $('signedRole').textContent = ROLES[c.role];
      var go = signed.querySelector('a.btn');
      if (go) { go.setAttribute('href', homeFor(c.role)); go.textContent = c.role === 'customer' ? 'Continue to home' : 'Continue to dashboard'; }
      signed.hidden = false; lf.hidden = true; $('loginSwitch').hidden = true; $('demoBox').hidden = true;
    }
    showSigned();
    $('logoutBtn').addEventListener('click', function () { logout(); signed.hidden = true; lf.hidden = false; $('loginSwitch').hidden = false; $('demoBox').hidden = false; });

    var flash = read(sessionStorage, FLASH);
    if (flash) { drop(sessionStorage, FLASH); lf.elements.email.value = flash.email || ''; setRole(lf, flash.role); showMsg(lmsg, 'ok', 'Account created. Log in to continue.'); }

    // Demo buttons: tap one and its email and password are filled in automatically.
    Array.prototype.forEach.call(document.querySelectorAll('[data-demo]'), function (b) {
      b.addEventListener('click', function () {
        var d = DEMO.filter(function (x) { return x.role === b.getAttribute('data-demo'); })[0];
        if (!d) { return; }
        setRole(lf, d.role); lf.elements.email.value = d.email; lf.elements.password.value = d.password; clearErrs(lf); hideMsg(lmsg);
        lf.elements.password.type = 'password';
        var t = lf.querySelector('.pw-toggle'); if (t) { t.textContent = 'Show'; t.setAttribute('aria-pressed', 'false'); }
        lbtn.focus();
      });
    });

    lf.addEventListener('submit', function (e) {
      e.preventDefault(); clearErrs(lf); hideMsg(lmsg);
      var email = lf.elements.email.value, pw = lf.elements.password.value, bad = false;
      if (!EMAIL.test(clean(email))) { fieldErr(lf, 'email', 'Enter a valid email address.'); bad = true; }
      if (!pw) { fieldErr(lf, 'password', 'Enter your password.'); bad = true; }
      if (bad) { var f = lf.querySelector('[aria-invalid]'); if (f) { f.focus(); } return; }
      busy(lbtn, true, 'Logging in\u2026');
      login(email, pw, selectedRole(lf), lf.elements.remember.checked).then(function (r) {
        if (r.ok) {
          showMsg(lmsg, 'ok', 'Welcome back, ' + r.user.name + '. Redirecting\u2026');
          setTimeout(function () { window.location.href = homeFor(r.user.role); }, 900);
        } else {
          busy(lbtn, false, 'Log in');
          if (r.field === 'role') { fieldErr(lf, 'role', r.message); showMsg(lmsg, 'bad', r.message); } else { showMsg(lmsg, 'bad', r.message); }
        }
      }).catch(function () { busy(lbtn, false, 'Log in'); showMsg(lmsg, 'bad', 'Something went wrong. Please try again.'); });
    });
  }

  /* ---------- signup.html ---------- */
  var sf = $('signupForm');
  if (sf) {
    var smsg = $('signupMsg'), sbtn = $('signupBtn'), codeBox = $('codeField'), pwIn = sf.elements.password;
    init();
    if (current()) { window.location.replace('login.html'); }   // already signed in: the login page offers Continue / Log out

    function syncRole() {
      var role = selectedRole(sf), need = role !== 'customer';
      codeBox.hidden = !need; sf.elements.code.required = need;
      if (!need) { sf.elements.code.value = ''; fieldErr(sf, 'code', ''); }
      $('codeLabel').textContent = (ROLES[role] || 'Staff') + ' access code';
    }
    Array.prototype.forEach.call(sf.querySelectorAll('input[name="role"]'), function (r) { r.addEventListener('change', syncRole); });
    syncRole();

    var meter = $('meterBar'), meterText = $('meterText');
    function strength(p) {
      var s = 0; if (p.length >= 8) { s++; } if (p.length >= 12) { s++; } if (/[a-z]/.test(p) && /[A-Z]/.test(p)) { s++; } if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) { s++; }
      return p ? Math.max(1, s) : 0;
    }
    pwIn.addEventListener('input', function () {
      var s = strength(pwIn.value), L = ['', 'Weak', 'Fair', 'Good', 'Strong'], C = ['transparent', '#f87171', '#fbbf24', '#7da2ff', '#4ade80'];
      meter.style.width = (s * 25) + '%'; meter.style.background = C[s]; meterText.textContent = s ? 'Password strength: ' + L[s] : '';
    });

    sf.addEventListener('submit', function (e) {
      e.preventDefault(); clearErrs(sf); hideMsg(smsg);
      var name = clean(sf.elements.name.value), email = clean(sf.elements.email.value), role = selectedRole(sf), pw = pwIn.value, pw2 = sf.elements.confirm.value, code = sf.elements.code.value, bad = false;
      function no(field, text) { fieldErr(sf, field, text); bad = true; }
      if (name.length < 2) { no('name', 'Enter your full name.'); } else if (name.length > 60) { no('name', 'Keep your name under 60 characters.'); }
      if (!EMAIL.test(email)) { no('email', 'Enter a valid email address.'); }
      if (!ROLES[role]) { no('role', 'Choose a role.'); }
      if (role && role !== 'customer' && !clean(code)) { no('code', 'Enter the ' + ROLES[role].toLowerCase() + ' access code.'); }
      if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) { no('password', 'Use at least 8 characters with a letter and a number.'); }
      if (pw2 !== pw) { no('confirm', 'Passwords do not match.'); }
      if (bad) { var f = sf.querySelector('[aria-invalid]'); if (f) { f.focus(); } return; }
      busy(sbtn, true, 'Creating account\u2026');
      register({ name: name, email: email, role: role, code: code, password: pw }).then(function (r) {
        if (r.ok) {
          write(sessionStorage, FLASH, { email: email.toLowerCase(), role: role });
          showMsg(smsg, 'ok', 'Account created. Taking you to log in\u2026');
          setTimeout(function () { window.location.href = 'login.html'; }, 800);
        } else {
          busy(sbtn, false, 'Create account');
          if (r.field) { fieldErr(sf, r.field, r.message); var el = sf.elements[r.field]; if (el && el.focus && el.type !== 'radio') { el.focus(); } } else { showMsg(smsg, 'bad', r.message); }
        }
      }).catch(function () { busy(sbtn, false, 'Create account'); showMsg(smsg, 'bad', 'Something went wrong. Please try again.'); });
    });
  }
})();