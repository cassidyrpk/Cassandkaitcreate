/* Cass&KaitCreate — site behavior (no libraries needed) */
(function () {
  var BROWN = '#7D6755', LINE = '#D9C9B4';

  /* ---------- header: active tab + slide-out menu ---------- */
  var page = document.body.getAttribute('data-page');
  document.querySelectorAll('[data-tab]').forEach(function (a) {
    if (a.getAttribute('data-tab') === page) { a.style.borderBottomColor = BROWN; a.setAttribute('aria-current', 'page'); }
  });
  var drawer = document.getElementById('menu-drawer');
  function setMenu(open) {
    if (!drawer) return;
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  document.querySelectorAll('[data-open-menu]').forEach(function (b) { b.addEventListener('click', function () { setMenu(true); }); });
  document.querySelectorAll('[data-close-menu]').forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  if (drawer) drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ---------- our work: category filter ---------- */
  var filters = document.querySelectorAll('[data-filter]');
  function applyFilter(cat) {
    filters.forEach(function (b) {
      var on = b.getAttribute('data-filter') === cat;
      b.style.background = on ? BROWN : '#FFFFFF';
      b.style.color = on ? '#FFFFFF' : '#3B2F27';
      b.style.borderColor = on ? BROWN : LINE;
      b.setAttribute('aria-pressed', on);
    });
    document.querySelectorAll('#work-grid [data-cat]').forEach(function (f) {
      f.hidden = !(cat === 'All' || f.getAttribute('data-cat') === cat);
    });
  }
  filters.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); track('work_filter', { category: b.getAttribute('data-filter') }); }); });
  if (filters.length) applyFilter('All');

  /* ---------- helpers ---------- */
  var inPreview = window.self !== window.top;
  function $(id) { return document.getElementById(id); }
  function escHTML(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function toast(html) {
    var t = $('ck-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'ck-toast'; t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;background:#3B2F27;color:#fff;padding:14px 20px;font:15px Jost,sans-serif;display:flex;gap:16px;align-items:center;box-shadow:0 8px 30px rgba(59,47,39,.25);max-width:calc(100vw - 32px)';
      document.body.appendChild(t);
    }
    t.innerHTML = html; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* ---------- analytics (Google Analytics 4) ---------- */
  // Paste your GA4 Measurement ID here (Google Analytics › Admin › Data streams › Web).
  var GA_ID = 'G-XXXXXXXXXX';
  var ADMIN_EMAIL = 'cassidyrpk@gmail.com';
  var gaOn = !inPreview && !/^G-X+$/.test(GA_ID) && !navigator.globalPrivacyControl && !store('ckc_is_admin');
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  if (gaOn) {
    var gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(gs);
    gtag('js', new Date());
    gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  }
  function track(name, params) {
    params = params || {};
    if (gaOn) gtag('event', name, params);
    if (name === 'add_to_cart') stat({ t: 'add', name: (params.items && params.items[0] && params.items[0].item_name) || '' });
    else if (name === 'quiz_complete') stat({ t: 'quiz', who: params.gift_for, occasion: params.occasion });
    else if (name === 'sign_up') stat({ t: 'signup' });
    else if (name === 'generate_lead' && /email/.test(params.lead_type || '')) stat({ t: 'lead', delivery: params.delivery || '' });
  }
  /* ---------- own stats (sent to the site's private backend; anonymous, no names or emails) ---------- */
  var statsOn = !inPreview && !store('ckc_is_admin') && location.protocol === 'https:';
  var PAGE_NAMES = { home: 'Home', services: 'Services', work: 'Our Work', gift: 'Gift Finder', inquire: 'Inquire', cart: 'Cart', account: 'Account', privacy: 'Privacy', admin: 'Admin' };
  var statQueue = [];
  function stat(ev) {
    if (!statsOn) return;
    statQueue.push(ev);
    clearTimeout(stat._t); stat._t = setTimeout(flushStats, 400);
  }
  function flushStats() {
    if (!statQueue.length) return;
    var body = JSON.stringify(statQueue.splice(0, 10));
    try { if (!(navigator.sendBeacon && navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' })))) fetch('/api/track', { method: 'POST', body: body, keepalive: true }); } catch (e) { }
  }
  if (statsOn) {
    var vid = store('ckc_vid'); if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); store('ckc_vid', vid); }
    var newVisit = false; try { newVisit = !sessionStorage.getItem('ckc_sid'); sessionStorage.setItem('ckc_sid', '1'); } catch (e) { }
    var src = 'Direct', qs = new URLSearchParams(location.search), utm = (qs.get('utm_source') || '').toLowerCase(), ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { }
    var hint = utm || ref;
    if (/instagram|^ig$/.test(hint)) src = 'Instagram';
    else if (/tiktok/.test(hint)) src = 'TikTok';
    else if (/facebook|fb\.|^fb$|messenger/.test(hint)) src = 'Facebook';
    else if (/pinterest/.test(hint)) src = 'Pinterest';
    else if (/google/.test(hint)) src = 'Google';
    else if (/bing|yahoo|duckduckgo|ecosia/.test(hint)) src = 'Other search';
    else if (hint && hint !== location.hostname.replace(/^www\./, '')) src = hint.slice(0, 40);
    var w = window.innerWidth, device = w < 768 ? 'Phone' : (w < 1100 && 'ontouchstart' in window ? 'Tablet' : 'Computer');
    stat({ t: 'pv', page: PAGE_NAMES[document.body.getAttribute('data-page')] || 'Other', vid: vid, newVisit: newVisit, source: src, device: device });
    var shownAt = document.visibilityState === 'visible' ? Date.now() : 0;
    var sendTime = function () { if (shownAt) { stat({ t: 'dur', sec: (Date.now() - shownAt) / 1000 }); shownAt = 0; } flushStats(); };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sendTime(); else shownAt = Date.now(); });
    window.addEventListener('pagehide', sendTime);
  }

  function gaItem(name, cat, qty) { return { item_name: name, item_category: cat || '', quantity: qty || 1 }; }
  // outbound social / email / phone clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^mailto:/.test(h)) track('contact_click', { method: 'email' });
    else if (/^tel:/.test(h)) track('contact_click', { method: 'phone' });
    else if (/instagram\.com/.test(h)) track('social_click', { network: 'instagram' });
    else if (/tiktok\.com/.test(h)) track('social_click', { network: 'tiktok' });
  });

  /* ---------- auth: Netlify Identity (GoTrue API at /.netlify/identity) ---------- */
  var ID = '/.netlify/identity';
  var Auth = {
    session: store('ckc_session'),
    user: function () { return this.session && this.session.user; },
    save: function (s) { this.session = s; store('ckc_session', s); store('ckc_is_admin', !!(s && s.user && (s.user.email || '').toLowerCase() === ADMIN_EMAIL) || null); paintAccount(); },
    call: function (path, opts) {
      opts = opts || {};
      var headers = opts.headers || { 'Content-Type': 'application/json' };
      if (opts.auth && this.session) headers.Authorization = 'Bearer ' + this.session.access_token;
      return fetch(ID + path, { method: opts.method || 'GET', headers: headers, body: opts.body }).then(function (r) {
        return r.text().then(function (t) {
          var d = {}; try { d = t ? JSON.parse(t) : {}; } catch (e) { }
          if (!r.ok) throw new Error(d.error_description || d.msg || d.error || 'Something went wrong (' + r.status + ')');
          return d;
        });
      });
    },
    token: function (body) {
      var self = this;
      return this.call('/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body }).then(function (tok) { return self.fromToken(tok); });
    },
    fromToken: function (tok) {
      var self = this;
      self.session = { access_token: tok.access_token, refresh_token: tok.refresh_token, expires_at: Date.now() + (tok.expires_in || 3600) * 1000 };
      return self.call('/user', { auth: true }).then(function (u) { self.session.user = u; self.save(self.session); Cart.mergeFromAccount(); return u; });
    },
    login: function (email, pass) { return this.token('grant_type=password&username=' + encodeURIComponent(email) + '&password=' + encodeURIComponent(pass)); },
    signup: function (email, pass, name) { return this.call('/signup', { method: 'POST', body: JSON.stringify({ email: email, password: pass, data: { full_name: name } }) }); },
    recover: function (email) { return this.call('/recover', { method: 'POST', body: JSON.stringify({ email: email }) }); },
    verify: function (type, token) { var self = this; return this.call('/verify', { method: 'POST', body: JSON.stringify({ type: type, token: token }) }).then(function (tok) { return self.fromToken(tok); }); },
    fresh: function () {
      if (!this.session) return Promise.reject(new Error('Not signed in'));
      if (Date.now() < this.session.expires_at - 60000) return Promise.resolve();
      var self = this, keepUser = this.session.user;
      return this.call('/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(this.session.refresh_token) })
        .then(function (tok) { self.session = { access_token: tok.access_token, refresh_token: tok.refresh_token, expires_at: Date.now() + (tok.expires_in || 3600) * 1000, user: keepUser }; self.save(self.session); })
        .catch(function (e) { self.logout(); throw e; });
    },
    update: function (attrs) {
      var self = this;
      return this.fresh().then(function () { return self.call('/user', { method: 'PUT', auth: true, body: JSON.stringify(attrs) }); })
        .then(function (u) { self.session.user = u; self.save(self.session); return u; });
    },
    logout: function () {
      if (this.session) { try { fetch(ID + '/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + this.session.access_token } }); } catch (e) { } }
      this.session = null; store('ckc_session', null); paintAccount();
    }
  };
  function meta() { var u = Auth.user(); return (u && u.user_metadata) || {}; }
  function paintAccount() {
    var u = Auth.user();
    document.querySelectorAll('[data-signed-in-dot]').forEach(function (d) { d.hidden = !u; });
    document.querySelectorAll('[data-account-link]').forEach(function (a) { a.setAttribute('aria-label', u ? 'My account (signed in)' : 'Sign in or create an account'); });
    document.querySelectorAll('[data-account-text]').forEach(function (a) { a.textContent = u ? 'My Account' : 'Sign In'; });
    var isAdmin = inPreview || !!(u && (u.email || '').toLowerCase() === ADMIN_EMAIL);
    document.querySelectorAll('[data-account-text]').forEach(function (a) {
      var nx = a.nextElementSibling;
      if (isAdmin && !(nx && nx.hasAttribute('data-admin-link'))) a.insertAdjacentHTML('afterend', '<a href="admin.html" data-admin-link style="padding: 10px 0; font-weight: 500">Admin Dashboard</a>');
      if (!isAdmin && nx && nx.hasAttribute('data-admin-link')) nx.remove();
    });
    var al = document.getElementById('acct-admin-link'); if (al) al.hidden = !isAdmin;
  }

  /* ---------- cart (saved in the browser, and to the account when signed in) ---------- */
  var Cart = {
    items: store('ckc_cart') || [],
    count: function () { return this.items.reduce(function (n, i) { return n + (i.qty || 1); }, 0); },
    save: function (skipSync) {
      store('ckc_cart', this.items); paintCartCount();
      if (!skipSync && Auth.user()) { clearTimeout(this._t); var items = this.items; this._t = setTimeout(function () { Auth.update({ data: { cart: items } }).catch(function () { }); }, 600); }
    },
    add: function (name, cat) {
      var hit = this.items.filter(function (i) { return i.name === name; })[0];
      if (hit) hit.qty = (hit.qty || 1) + 1; else this.items.push({ name: name, cat: cat || '', qty: 1, note: '' });
      track('add_to_cart', { items: [gaItem(name, cat)], source_page: document.body.getAttribute('data-page') });
      this.save();
    },
    mergeFromAccount: function () {
      var saved = meta().cart || [], self = this;
      saved.forEach(function (s) { if (!self.items.some(function (i) { return i.name === s.name; })) self.items.push(s); });
      this.save();
    },
    clear: function () { this.items = []; this.save(); }
  };
  function paintCartCount() {
    var n = Cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    document.querySelectorAll('[data-cart-count-text]').forEach(function (b) { b.textContent = n; });
    document.querySelectorAll('[data-cart-link]').forEach(function (a) { a.setAttribute('aria-label', 'Cart, ' + n + (n === 1 ? ' item' : ' items')); });
  }
  paintAccount(); paintCartCount();
  if (Auth.user()) Auth.fresh().then(function () { return Auth.call('/user', { auth: true }); }).then(function (u) { Auth.session.user = u; Auth.save(Auth.session); Cart.mergeFromAccount(); }).catch(function () { });

  // "+ Add" buttons anywhere on the site (Services list, Gift Finder results)
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (!b) return;
    Cart.add(b.getAttribute('data-add'), b.getAttribute('data-cat'));
    var old = b.textContent; b.textContent = 'Added ✓'; setTimeout(function () { b.textContent = old; }, 1400);
    toast('<span>Added <strong style="font-weight:500">' + escHTML(b.getAttribute('data-add')) + '</strong></span><a href="cart.html" style="color:#fff;text-decoration:underline;white-space:nowrap">View cart</a>');
  });

  // email links from Netlify Identity land with a token in the URL hash
  (function handleAuthLink() {
    var h = location.hash.replace(/^#/, ''); if (!h) return;
    var p = new URLSearchParams(h);
    var go = function (msg, recovery) { history.replaceState(null, '', location.pathname); store('ckc_flash', { msg: msg, recovery: !!recovery }); if (!/account\.html$/.test(location.pathname)) location.href = 'account.html'; else showFlash(); };
    if (p.get('confirmation_token')) Auth.verify('signup', p.get('confirmation_token')).then(function () { go('Your email is confirmed and you’re signed in. Welcome!'); }).catch(function (e) { go(e.message); });
    else if (p.get('recovery_token')) Auth.verify('recovery', p.get('recovery_token')).then(function () { go('Choose a new password below.', true); }).catch(function (e) { go(e.message); });
  })();

  /* ---------- account page ---------- */
  function showFlash() {
    var f = store('ckc_flash'); if (!f || !$('auth-msg')) return;
    store('ckc_flash', null); say(f.msg);
    if (f.recovery) { $('newpass-form').hidden = false; $('signed-in').hidden = true; }
  }
  function say(msg) { var m = $('auth-msg'); if (m) { m.textContent = msg; m.hidden = !msg; } }
  function paintAccountPage() {
    var u = Auth.user();
    $('signed-out').hidden = !!u; $('signed-in').hidden = !u;
    if (!u) return;
    var m = meta();
    $('hello-name').textContent = (m.full_name || '').split(' ')[0] || 'there';
    $('acct-email').textContent = u.email;
    $('pf-name').value = m.full_name || ''; $('pf-phone').value = m.phone || ''; $('pf-address').value = m.address || '';
    var n = Cart.count(); $('acct-cart-count').textContent = n + (n === 1 ? ' item' : ' items');
  }
  function busy(form, on) { var b = form.querySelector('[type=submit]'); if (b) { b.disabled = on; b.style.opacity = on ? 0.6 : 1; } }
  if ($('signed-out')) {
    if (inPreview) $('auth-preview').hidden = false;
    paintAccountPage(); showFlash();
    $('login-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this; busy(f, true); say('');
      Auth.login($('si-email').value.trim(), $('si-pass').value).then(function () { track('login', { method: 'email' }); say('You’re signed in.'); paintAccountPage(); })
        .catch(function (err) { say(/invalid|grant/i.test(err.message) ? 'That email and password don’t match. Try again or reset your password.' : err.message); })
        .then(function () { busy(f, false); });
    });
    $('signup-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this; busy(f, true); say('');
      var email = $('ca-email').value.trim(), pass = $('ca-pass').value;
      Auth.signup(email, pass, $('ca-name').value.trim()).then(function (u) {
        track('sign_up', { method: 'email' });
        if (u.confirmed_at) return Auth.login(email, pass).then(function () { say('Welcome! Your account is ready.'); paintAccountPage(); });
        say('Almost done! Check your email and click the link to confirm your account.'); f.reset();
      }).catch(function (err) { say(err.message); }).then(function () { busy(f, false); });
    });
    $('forgot-toggle').addEventListener('click', function () { $('login-form').hidden = true; $('forgot-form').hidden = false; $('fp-email').value = $('si-email').value; });
    $('forgot-back').addEventListener('click', function () { $('login-form').hidden = false; $('forgot-form').hidden = true; });
    $('forgot-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this; busy(f, true);
      Auth.recover($('fp-email').value.trim()).then(function () { say('If that email has an account, a reset link is on its way.'); }).catch(function (err) { say(err.message); }).then(function () { busy(f, false); });
    });
    $('newpass-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this; busy(f, true);
      Auth.update({ password: $('np-pass').value }).then(function () { say('Your new password is saved.'); f.hidden = true; paintAccountPage(); }).catch(function (err) { say(err.message); }).then(function () { busy(f, false); });
    });
    $('profile-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this; busy(f, true);
      Auth.update({ data: { full_name: $('pf-name').value.trim(), phone: $('pf-phone').value.trim(), address: $('pf-address').value.trim() } })
        .then(function () { say('Your details are saved.'); paintAccountPage(); }).catch(function (err) { say(err.message); }).then(function () { busy(f, false); });
    });
    $('logout-btn').addEventListener('click', function () { Auth.logout(); say('You’re signed out.'); paintAccountPage(); });
  }

  /* ---------- cart page ---------- */
  function encodeForm(form) { return new URLSearchParams(new FormData(form)).toString(); }
  function cartSummary() {
    return Cart.items.map(function (i, n) { return (n + 1) + '. ' + i.name + (i.cat ? ' (' + i.cat + ')' : '') + ' × ' + i.qty + (i.note ? ' | Personalization: ' + i.note : ''); }).join('\n');
  }
  function renderCart() {
    var list = $('cart-list'); if (!list) return;
    var IMG = { 'Personalized Iron-On': 'images/ironon.webp', 'Beaded Accessories': 'images/beaded.webp', 'Custom Glass Etching': 'images/glass.webp', 'Cardstock Creations': 'images/cardstock.webp' };
    $('cart-empty').hidden = Cart.items.length > 0;
    list.innerHTML = Cart.items.map(function (i, n) {
      var img = IMG[i.cat] ? '<img src="' + IMG[i.cat] + '" alt="" style="width: 110px; height: 130px; object-fit: cover; flex: none">' : '<div style="width: 110px; height: 130px; background: #F3EADD; flex: none"></div>';
      return '<div style="display: flex; gap: 24px; align-items: flex-start; padding: 24px 0; border-bottom: 1px solid #EFE6DA; flex-wrap: wrap">' + img +
        '<div style="flex: 1 1 220px; display: flex; flex-direction: column; gap: 8px">' +
        '<div style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6E5E52">' + escHTML(i.cat) + '</div>' +
        '<div style="font-family: \'Cormorant Garamond\', Georgia, serif; font-size: 26px; font-weight: 500; line-height: 1.15">' + escHTML(i.name) + '</div>' +
        '<label for="note-' + n + '" style="margin-top: 4px">Personalization (names, colors, wording)</label>' +
        '<input id="note-' + n + '" data-note="' + n + '" type="text" value="' + escHTML(i.note) + '" placeholder="e.g. “Emma” in brown script">' +
        '<button type="button" data-remove-item="' + n + '" style="align-self: flex-start; background: none; border: 0; padding: 8px 0; font-family: Jost, sans-serif; font-size: 13px; color: #5E4E42; text-decoration: underline; cursor: pointer">Remove</button></div>' +
        '<div style="display: flex; align-items: center; border: 1px solid #D9C9B4">' +
        '<button type="button" data-step="' + n + '" data-by="-1" aria-label="Decrease quantity" style="width: 44px; height: 44px; border: 0; background: #FFFFFF; font-size: 18px; color: #3B2F27; cursor: pointer">−</button>' +
        '<span aria-live="polite" style="width: 32px; text-align: center; font-size: 15px">' + i.qty + '</span>' +
        '<button type="button" data-step="' + n + '" data-by="1" aria-label="Increase quantity" style="width: 44px; height: 44px; border: 0; background: #FFFFFF; font-size: 18px; color: #3B2F27; cursor: pointer">+</button></div></div>';
    }).join('');
  }
  if ($('cart-list')) {
    var params0 = new URLSearchParams(location.search);
    renderCart();
    if (Cart.items.length) track('view_cart', { items: Cart.items.map(function (i) { return gaItem(i.name, i.cat, i.qty); }) });
    $('cart-list').addEventListener('click', function (e) {
      var s = e.target.closest('[data-step]'), r = e.target.closest('[data-remove-item]');
      if (s) { var it = Cart.items[+s.getAttribute('data-step')]; it.qty = Math.max(1, it.qty + +s.getAttribute('data-by')); Cart.save(); renderCart(); }
      if (r) { var gone = Cart.items.splice(+r.getAttribute('data-remove-item'), 1)[0]; track('remove_from_cart', { items: [gaItem(gone.name, gone.cat, gone.qty)] }); Cart.save(); renderCart(); }
    });
    $('cart-list').addEventListener('input', function (e) { var n = e.target.getAttribute('data-note'); if (n !== null) { Cart.items[+n].note = e.target.value; Cart.save(); } });
    var form = $('cart-form');
    function syncAddress() { var ship = form.querySelector('input[name=delivery]:checked').value === 'Ship to me'; $('ci-address-wrap').hidden = !ship; $('ci-address').required = ship; }
    form.querySelectorAll('input[name=delivery]').forEach(function (r) { r.addEventListener('change', syncAddress); });
    var u = Auth.user();
    if (u) { var m = meta(); $('cart-signin-hint').hidden = true; $('ci-name').value = m.full_name || ''; $('ci-email').value = u.email || ''; $('ci-phone').value = m.phone || ''; $('ci-address').value = m.address || ''; }
    function orderText() {
      var delivery = form.querySelector('input[name=delivery]:checked').value;
      var lines = ['Hi Cass & Kait! I’d like to order:', '', cartSummary(), ''];
      if ($('ci-name').value.trim()) lines.push('Name: ' + $('ci-name').value.trim());
      if ($('ci-phone').value.trim()) lines.push('Phone: ' + $('ci-phone').value.trim());
      if ($('ci-date').value) lines.push('Needed by: ' + $('ci-date').value);
      lines.push('Delivery: ' + delivery);
      if (delivery === 'Ship to me' && $('ci-address').value.trim()) lines.push('Ship to: ' + $('ci-address').value.trim());
      if ($('ci-notes').value.trim()) lines.push('', 'Notes: ' + $('ci-notes').value.trim());
      return lines.join('\n');
    }
    $('cart-mailto').addEventListener('click', function () {
      this.href = 'mailto:' + ADMIN_EMAIL + '?subject=' + encodeURIComponent('Order inquiry' + ($('ci-name').value.trim() ? ' from ' + $('ci-name').value.trim() : '')) + '&body=' + encodeURIComponent(orderText());
      track('generate_lead', { lead_type: 'cart_email', item_count: Cart.count() });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('cart-form-msg');
      if (!Cart.items.length) { msg.textContent = 'Add at least one item to your cart first.'; msg.hidden = false; return; }
      msg.hidden = true;
      $('cart-items-field').value = cartSummary();
      $('cart-account-field').value = Auth.user() ? 'Signed in: ' + Auth.user().email : 'Guest';
      var sentItems = Cart.items.map(function (i) { return gaItem(i.name, i.cat, i.qty); });
      var delivery = form.querySelector('input[name=delivery]:checked').value;
      var done = function () { track('generate_lead', { lead_type: 'cart_form', item_count: Cart.count(), delivery: delivery, signed_in: !!Auth.user(), items: sentItems }); Cart.clear(); $('cart-main').hidden = true; $('cart-sent').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); };
      if (inPreview) return done();
      busy(form, true);
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: encodeForm(form) })
        .then(function (r) { if (!r.ok) throw new Error(); done(); })
        .catch(function () { msg.innerHTML = 'Sorry, that didn’t send. Please try again, or <a href="mailto:' + ADMIN_EMAIL + '" style="color:inherit;text-decoration:underline">email us</a>.'; msg.hidden = false; })
        .then(function () { busy(form, false); });
    });
  }

  /* ---------- inquire: form, prefilled from Gift Finder and account ---------- */
  var params = new URLSearchParams(location.search);
  if ($('inquiry-form')) {
    if (params.get('sent') === '1') { $('inquiry-form').hidden = true; $('inquiry-sent').hidden = false; }
    var idea = params.get('idea'), forWho = params.get('for'), svc = params.get('service');
    if (idea || forWho || svc) {
      var brief = []; if (svc) brief.push('Service: ' + svc); if (forWho) brief.push('For: ' + forWho); if (idea) brief.push(idea);
      $('gift-brief-text').textContent = brief.join('\n'); $('gift-brief').hidden = params.get('sent') === '1';
      if (idea) $('iq-idea').value = idea + '\n\n';
      if (forWho) $('iq-who').value = forWho;
      if (svc) $('iq-type').value = svc;
    }
    if (Auth.user()) { $('iq-name').value = meta().full_name || ''; $('iq-email').value = Auth.user().email || ''; $('iq-phone').value = meta().phone || ''; }
    $('inquiry-form').addEventListener('submit', function (e) {
      track('generate_lead', { lead_type: 'custom_form', service: $('iq-type').value, from_gift_finder: !!idea });
      if (inPreview) { e.preventDefault(); $('inquiry-form').hidden = true; $('inquiry-sent').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    $('email-idea').addEventListener('click', function () {
      var body = ['Hi Cass & Kait! I have a custom project in mind:', '', $('iq-idea').value.trim()];
      this.href = 'mailto:' + ADMIN_EMAIL + '?subject=' + encodeURIComponent('Custom project idea') + '&body=' + encodeURIComponent(body.join('\n'));
      track('generate_lead', { lead_type: 'custom_email', from_gift_finder: !!idea });
    });
  }

  /* ---------- admin numbers ---------- */
  var Dash = {
    days: 30,
    init: function () {
      var self = this;
      document.querySelectorAll('[data-range]').forEach(function (b) { b.addEventListener('click', function () { self.days = +b.getAttribute('data-range'); self.load(); }); });
      this.load();
    },
    load: function () {
      var self = this, days = this.days;
      document.querySelectorAll('[data-range]').forEach(function (b) { var on = +b.getAttribute('data-range') === days; b.style.background = on ? '#7D6755' : '#FFFFFF'; b.style.color = on ? '#FFFFFF' : '#3B2F27'; b.setAttribute('aria-pressed', on); });
      var empty = function (why) { self.note(why); self.render({}); };
      if (inPreview) return empty('This is a preview inside Claude. Your real numbers show here on the live site.');
      self.note('Loading your numbers…');
      Auth.fresh().then(function () {
        return fetch('/api/admin-stats?days=' + days, { headers: { Authorization: 'Bearer ' + Auth.session.access_token }, cache: 'no-store' });
      }).then(function (r) {
        if (r.status === 404) throw new Error('off');
        if (r.status === 401 || r.status === 403) throw new Error('auth');
        if (!r.ok) throw new Error('err');
        return r.json();
      }).then(function (d) {
        var anything = d.kpis && (d.kpis.visits || d.kpis.pageviews || d.kpis.inquiries);
        self.note(anything ? '' : 'No visits recorded in this period yet. Numbers start counting from the moment the stats backend went live.');
        self.render(d);
      }).catch(function (e) {
        empty(e.message === 'off' ? 'Live stats aren’t switched on yet. They start once the site deploys from GitHub (see the setup steps Claude gave you).'
          : e.message === 'auth' ? 'Please sign in again with the admin account to see your numbers.'
          : 'Couldn’t load your numbers right now. Try again in a minute.');
      });
    },
    note: function (t) { $('stats-note').textContent = t; $('stats-note').hidden = !t; },
    render: function (d) {
      var k = d.kpis || {}, c = d.change || {};
      var fmt = function (n) { return (n || 0).toLocaleString(); };
      var tiles = [
        ['Visitors', fmt(k.visitors), 'visitors'], ['Visits', fmt(k.visits), 'visits'],
        ['Avg. time on site', Math.floor((k.avgTimeSec || 0) / 60) + 'm ' + String((k.avgTimeSec || 0) % 60).padStart(2, '0') + 's', 'avgTimeSec'],
        ['Page views', fmt(k.pageviews), 'pageviews'], ['Added to cart', fmt(k.addToCarts), 'addToCarts'],
        ['Inquiries', fmt(k.inquiries), 'inquiries'],
        ['Inquiry rate', k.visits ? (100 * k.inquiries / k.visits).toFixed(1) + '%' : '—', null],
        ['Gift Finder finished', fmt(k.quizCompletes), 'quizCompletes'], ['New accounts', fmt(k.signups), 'signups']
      ];
      $('kpis').innerHTML = tiles.map(function (t) {
        var ch = t[2] && c[t[2]] != null ? c[t[2]] : null;
        var chip = ch == null ? '' : '<span style="font-size: 13px; color: ' + (ch >= 0 ? '#3F6B45' : '#8A2F1E') + '">' + (ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch) + '% vs previous</span>';
        return '<div style="background: #F8F1E7; padding: 20px 22px; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: #5E4E42">' + t[0] + '</span><span style="font-family: \'Cormorant Garamond\', Georgia, serif; font-size: 40px; font-weight: 500; line-height: 1">' + escHTML(t[1]) + '</span>' + chip + '</div>';
      }).join('');
      function bars(id, rows, unit) {
        var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
        var total = rows.reduce(function (a, r) { return a + r[1]; }, 0);
        $(id).innerHTML = rows.length ? rows.map(function (r) {
          var label = unit === '%' ? Math.round(100 * r[1] / (total || 1)) + '%' : fmt(r[1]);
          return '<div style="margin-bottom: 12px"><div style="display: flex; justify-content: space-between; gap: 12px; font-size: 14px; margin-bottom: 5px"><span>' + escHTML(r[0]) + '</span><span style="color: #5E4E42; white-space: nowrap">' + label + '</span></div><div style="height: 8px; background: #F3ECE2"><div style="height: 8px; width: ' + (100 * r[1] / max) + '%; background: #7D6755"></div></div></div>';
        }).join('') : '<p style="margin: 0; font-size: 14px; color: #6E5E52">No data yet</p>';
      }
      bars('list-items', d.items || []); bars('list-pages', d.pages || []); bars('list-who', d.who || []); bars('list-occasion', d.occasion || []);
      bars('list-sources', d.sources || []); bars('list-cities', d.cities || []); bars('list-devices', d.devices || [], '%'); bars('list-delivery', d.delivery || [], '%');
      $('recent-inquiries').innerHTML = (d.recent || []).map(function (r) {
        return '<tr style="border-bottom: 1px solid #EFE6DA"><td style="padding: 10px 16px 10px 0; white-space: nowrap">' + escHTML(r.date) + '</td><td style="padding: 10px 16px 10px 0">' + escHTML(r.name) + '</td><td style="padding: 10px 16px 10px 0; white-space: nowrap">' + escHTML(r.type) + '</td><td style="padding: 10px 16px 10px 0; color: #5E4E42">' + escHTML(r.what) + '</td><td style="padding: 10px 0">' + escHTML(r.delivery) + '</td></tr>';
      }).join('') || '<tr><td colspan="5" style="padding: 12px 0; color: #6E5E52">No inquiries yet</td></tr>';
      this.daily = d.daily || []; this.chart();
      if (!this._ro) { var self = this; this._ro = new ResizeObserver(function () { self.chart(); }); this._ro.observe($('daily-chart')); }
    },
    chart: function () {
      var el = $('daily-chart'), data = this.daily || []; if (!el) return;
      if (!data.length) { el.innerHTML = '<p style="margin: 0; padding-top: 100px; text-align: center; font-size: 14px; color: #6E5E52">No data yet</p>'; return; }
      var W = el.clientWidth, H = el.clientHeight, pl = 36, pr = 8, pt = 10, pb = 28, iw = W - pl - pr, ih = H - pt - pb;
      var maxV = Math.max.apply(null, data.map(function (x) { return x.visits; }).concat([1]));
      var nice = Math.ceil(maxV / 10) * 10, n = data.length, step = iw / n;
      var y = function (v) { return pt + ih - (v / nice) * ih; };
      var svg = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="Daily visits and inquiries">';
      for (var g = 0; g <= 4; g++) { var gv = nice * g / 4; svg += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(gv) + '" y2="' + y(gv) + '" stroke="#F0E8DD"/><text x="' + (pl - 8) + '" y="' + (y(gv) + 4) + '" text-anchor="end" font-size="11" fill="#6E5E52" font-family="Jost, sans-serif">' + Math.round(gv) + '</text>'; }
      data.forEach(function (x, i) { var bh = (x.inquiries / nice) * ih; svg += '<rect x="' + (pl + i * step + step * 0.2) + '" y="' + (pt + ih - bh) + '" width="' + Math.max(1, step * 0.6) + '" height="' + bh + '" fill="#D4A373"><title>' + x.date + ': ' + x.inquiries + ' inquiries</title></rect>'; });
      var pts = data.map(function (x, i) { return (pl + i * step + step / 2).toFixed(1) + ',' + y(x.visits).toFixed(1); }).join(' ');
      svg += '<polyline points="' + pts + '" fill="none" stroke="#7D6755" stroke-width="2" stroke-linejoin="round"/>';
      var every = Math.max(1, Math.ceil(n / (W < 520 ? 4 : 8)));
      data.forEach(function (x, i) { if (i % every === 0 || i === n - 1) { var p = x.date.split('-'); svg += '<text x="' + (pl + i * step + step / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="#6E5E52" font-family="Jost, sans-serif">' + (+p[1]) + '/' + (+p[2]) + '</text>'; } });
      el.innerHTML = svg + '</svg>';
    }
  };

  /* ---------- admin dashboard ---------- */
  if ($('admin-root')) {
    var au = Auth.user(), ok = inPreview || !!(au && (au.email || '').toLowerCase() === ADMIN_EMAIL);
    if (au && !ok) $('admin-locked-msg').textContent = 'This page is only for the Cass&Kait team.';
    $('admin-locked').hidden = ok; $('admin-root').hidden = !ok;
    if (ok) {
      $('admin-name').textContent = (meta().full_name || 'Cass').split(' ')[0];
      Dash.init();
    }
  }

  /* ---------- gift finder quiz ---------- */
  var root = document.getElementById('quiz-root');
  if (!root) return;

  function o(label, tags) { return { label: label, tags: tags || [] }; }
  var QS = [
    { id: 'who', title: 'Who is the gift for?', hint: 'Pick one.', opts: [o('Mom', ['mom']), o('Dad', ['dad']), o('Partner', ['partner']), o('Friend', ['friend']), o('Grandparent', ['grand']), o('Kid or teen', ['kid']), o('Teacher or coworker', ['teacher']), o('Bride or couple', ['wedding']), o('Someone else')] },
    { id: 'occasion', title: 'What’s the occasion?', hint: 'Pick one.', opts: [o('Birthday', ['birthday']), o('Holiday', ['holiday']), o('Wedding or engagement', ['wedding', 'event']), o('Bridal or baby shower', ['shower', 'event']), o('Graduation or back to school', ['school']), o('Party or event', ['event', 'party']), o('Thank you', ['thanks']), o('Just because', ['justbecause'])] },
    { id: 'use', title: 'What would they use most?', hint: 'Pick as many as you like.', multi: true, opts: [o('Something to wear', ['wear']), o('Something to carry', ['carry']), o('Something for their home', ['home']), o('Something for drinks & toasts', ['drinks']), o('Something for a table or party', ['table', 'event']), o('Paper goods & notes', ['paper'])] },
    { id: 'likes', title: 'What do they love?', hint: 'Pick as many as you like.', multi: true, opts: [o('Fashion & style', ['fashion']), o('Cozy loungewear', ['cozy', 'wear']), o('Cute accessories', ['accessories']), o('Wine & cocktails', ['drinks', 'wine']), o('Flowers & plants', ['flowers']), o('Hosting & entertaining', ['table', 'hosting']), o('School & staying organized', ['school', 'paper']), o('Sports & teams', ['sports', 'wear']), o('Pets', ['pets']), o('Travel', ['travel', 'carry'])] },
    { id: 'style', title: 'What’s their style?', hint: 'Pick one.', opts: [o('Simple & neutral'), o('Warm & rustic'), o('Bright & colorful'), o('Elegant & classic'), o('Not sure')] },
    { id: 'personal', title: 'Make it personal', hint: 'Add a name, initials or date to customize it.', text: true }
  ];
  var I = 'Personalized Iron-On', B = 'Beaded Accessories', G = 'Custom Glass Etching', C = 'Cardstock Creations';
  var IMG = {}; IMG[I] = 'images/ironon.webp'; IMG[B] = 'images/beaded.webp'; IMG[G] = 'images/glass.webp'; IMG[C] = 'images/cardstock.webp';
  var CATALOG = [
    { cat: I, name: 'Custom tees & sweatshirts', tags: ['wear', 'cozy', 'sports', 'pets', 'kid', 'dad', 'friend', 'birthday', 'school', 'holiday', 'fashion'] },
    { cat: I, name: 'Tote bags & purses', tags: ['carry', 'travel', 'fashion', 'mom', 'teacher', 'thanks', 'shower', 'wedding'] },
    { cat: I, name: 'Fabric napkins', tags: ['home', 'table', 'hosting', 'holiday', 'grand', 'mom'] },
    { cat: I, name: 'Wedding welcome linens', tags: ['wedding', 'event', 'table', 'hosting'] },
    { cat: I, name: 'Custom apparel & accessories', tags: ['wear', 'fashion', 'sports', 'pets', 'partner', 'accessories'] },
    { cat: B, name: 'Bag charms & chains', tags: ['carry', 'accessories', 'fashion', 'friend', 'birthday', 'travel'] },
    { cat: B, name: 'Keychains', tags: ['carry', 'accessories', 'kid', 'teacher', 'school', 'thanks', 'pets', 'travel'] },
    { cat: B, name: 'Custom beaded accessories', tags: ['accessories', 'fashion', 'wear', 'friend', 'partner', 'justbecause'] },
    { cat: B, name: 'Personalized beaded designs', tags: ['accessories', 'kid', 'justbecause', 'birthday'] },
    { cat: G, name: 'Vases', tags: ['home', 'flowers', 'mom', 'grand', 'thanks', 'wedding'] },
    { cat: G, name: 'Wine glasses', tags: ['drinks', 'wine', 'partner', 'wedding', 'shower', 'birthday', 'hosting'] },
    { cat: G, name: 'Shot glasses', tags: ['drinks', 'party', 'dad', 'friend', 'birthday', 'school'] },
    { cat: G, name: 'Personalized glassware', tags: ['drinks', 'home', 'wedding', 'holiday', 'hosting', 'grand'] },
    { cat: C, name: 'Notebook dividers', tags: ['paper', 'school', 'teacher', 'kid'] },
    { cat: C, name: 'Place cards', tags: ['table', 'event', 'wedding', 'party', 'hosting', 'shower'] },
    { cat: C, name: 'Custom cards & tags', tags: ['paper', 'thanks', 'holiday', 'birthday', 'justbecause'] },
    { cat: C, name: 'Event details & stationery', tags: ['paper', 'event', 'wedding', 'shower', 'party'] }
  ];

  var st = { step: 0, a: {}, pName: '', pDate: '', pNote: '' };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var BTN = 'font-family: Jost, sans-serif; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; cursor: pointer';
  var SERIF = "font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500";

  function recommend() {
    var chosen = [];
    QS.forEach(function (q) {
      if (q.text) return;
      var v = st.a[q.id];
      var labels = q.multi ? (v || []) : (v ? [v] : []);
      labels.forEach(function (l) { q.opts.forEach(function (op) { if (op.label === l) chosen.push(op); }); });
    });
    var scored = CATALOG.map(function (it, idx) {
      var hits = chosen.filter(function (op) { return op.tags.some(function (t) { return it.tags.indexOf(t) >= 0; }); });
      return { cat: it.cat, name: it.name, score: hits.length, idx: idx, hits: hits.map(function (h) { return h.label; }) };
    }).sort(function (x, y) { return y.score - x.score || x.idx - y.idx; });
    var out = [];
    scored.forEach(function (it) {
      if (out.length < 3 && out.filter(function (p) { return p.cat === it.cat; }).length < 2) out.push(it);
    });
    return out;
  }

  function inquireLink(extra) {
    var who = st.a.who && st.a.who !== 'Someone else' ? st.a.who : '';
    var lines = [];
    if (extra) lines.push('I’m interested in: ' + extra);
    if (st.a.occasion) lines.push('Occasion: ' + st.a.occasion);
    if ((st.a.use || []).length) lines.push('They would use: ' + st.a.use.join(', '));
    if ((st.a.likes || []).length) lines.push('They love: ' + st.a.likes.join(', '));
    if (st.a.style) lines.push('Style: ' + st.a.style);
    if (st.pName) lines.push('Personalize with: ' + st.pName);
    if (st.pDate) lines.push('Special date: ' + st.pDate);
    if (st.pNote) lines.push('Notes: ' + st.pNote);
    var p = new URLSearchParams();
    if (who) p.set('for', who);
    if (extra) {
      var cat = CATALOG.filter(function (c) { return c.name === extra; })[0];
      if (cat) p.set('service', cat.cat);
    }
    if (lines.length) p.set('idea', lines.join('\n'));
    return 'inquire.html?' + p.toString();
  }

  function render() {
    var done = st.step >= QS.length;
    var html = '';
    if (!done) {
      var q = QS[st.step], cur = st.a[q.id];
      var answered = q.text || (q.multi ? (cur || []).length > 0 : !!cur);
      var pct = Math.round(((st.step + 1) / QS.length) * 100);
      html += '<div style="display: flex; flex-direction: column; gap: 32px">' +
        '<div style="display: flex; flex-direction: column; gap: 10px"><div style="font-size: 13px; letter-spacing: 0.12em; text-transform: uppercase; color: #6E5E52">Question ' + (st.step + 1) + ' of ' + QS.length + '</div>' +
        '<div style="height: 3px; background: #EFE6DA"><div style="height: 3px; width: ' + pct + '%; background: ' + BROWN + '; transition: width .3s"></div></div></div>' +
        '<div style="display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; ' + SERIF + '; font-size: 36px">' + esc(q.title) + '</h2><p style="margin: 0; font-size: 15px; color: #5E4E42">' + esc(q.hint) + '</p></div>';
      if (q.text) {
        html += '<div style="display: flex; flex-direction: column; gap: 18px">' +
          '<div style="display: flex; flex-direction: column; gap: 8px"><label for="gq-name">Their name or initials</label><input id="gq-name" type="text" value="' + esc(st.pName) + '"></div>' +
          '<div style="display: flex; flex-direction: column; gap: 8px"><label for="gq-date">A special date (optional)</label><input id="gq-date" type="text" value="' + esc(st.pDate) + '"></div>' +
          '<div style="display: flex; flex-direction: column; gap: 8px"><label for="gq-note">Anything else we should know? (optional)</label><input id="gq-note" type="text" value="' + esc(st.pNote) + '"></div></div>';
      } else {
        html += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px">';
        q.opts.forEach(function (op, i) {
          var on = q.multi ? (cur || []).indexOf(op.label) >= 0 : cur === op.label;
          html += '<button type="button" data-opt="' + i + '" aria-pressed="' + on + '" style="min-height: 64px; padding: 16px 20px; text-align: left; border: 1px solid ' + (on ? BROWN : LINE) + '; background: ' + (on ? '#F8F1E7' : '#FFFFFF') + '; color: #3B2F27; font-family: Jost, sans-serif; font-size: 16px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 12px">' +
            '<span>' + esc(op.label) + '</span><span style="width: 18px; height: 18px; border-radius: ' + (q.multi ? '3px' : '9px') + '; border: 1px solid ' + BROWN + '; background: ' + (on ? BROWN : '#FFFFFF') + '; flex: none"></span></button>';
        });
        html += '</div>';
      }
      html += '<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; border-top: 1px solid #EFE6DA; padding-top: 24px">' +
        '<button type="button" data-back style="min-height: 48px; padding: 0 8px; background: none; border: 0; ' + BTN + '; color: ' + (st.step === 0 ? '#B8A898' : '#3B2F27') + '">← Back</button>' +
        '<button type="button" data-next style="min-height: 52px; padding: 0 36px; border: 0; background: ' + (answered ? BROWN : '#B8A898') + '; color: #FFFFFF; ' + BTN + '">' + (st.step === QS.length - 1 ? 'See My Gift' : 'Next') + '</button></div>' +
        '<p style="margin: 0; text-align: center; font-size: 14px; color: #5E4E42">Already know what you want? <a href="inquire.html" style="text-decoration: underline">Send us an inquiry</a></p></div>';
      root.innerHTML = html;
      root.querySelectorAll('[data-opt]').forEach(function (b) {
        b.addEventListener('click', function () {
          var label = q.opts[+b.getAttribute('data-opt')].label;
          if (q.multi) {
            var arr = (st.a[q.id] || []).slice(), i = arr.indexOf(label);
            if (i >= 0) arr.splice(i, 1); else arr.push(label);
            st.a[q.id] = arr;
          } else st.a[q.id] = label;
          render();
        });
      });
      ['Name', 'Date', 'Note'].forEach(function (k) {
        var el = document.getElementById('gq-' + k.toLowerCase());
        if (el) el.addEventListener('input', function () { st['p' + k] = el.value; });
      });
      root.querySelector('[data-back]').addEventListener('click', function () { st.step = Math.max(0, st.step - 1); render(); });
      root.querySelector('[data-next]').addEventListener('click', function () { if (answered) {
        if (st.step === 0) track('quiz_start', {});
        if (!q.text) track('quiz_answer', { question: q.id, answer: [].concat(st.a[q.id]).join(', ') });
        st.step++;
        if (st.step >= QS.length) { var picks = recommend(); track('quiz_complete', { gift_for: st.a.who || '', occasion: st.a.occasion || '', would_use: (st.a.use || []).join(', '), they_love: (st.a.likes || []).join(', '), style: st.a.style || '', top_pick: picks[0] ? picks[0].name : '', top_category: picks[0] ? picks[0].cat : '', personalized: !!st.pName }); }
        render(); window.scrollTo({ top: root.offsetTop - 160, behavior: 'smooth' }); } });
      return;
    }

    var a = st.a;
    var who = a.who && a.who !== 'Someone else' ? 'your ' + a.who.toLowerCase() : 'someone special';
    var headline = 'A custom ' + (a.occasion ? a.occasion.toLowerCase() + ' ' : '') + 'gift for ' + who;
    var summary = [['For', a.who || '—'], ['Occasion', a.occasion || '—'], ['Would use', (a.use || []).join(', ') || '—'], ['They love', (a.likes || []).join(', ') || '—'], ['Style', a.style || '—'], ['Personalization', [st.pName, st.pDate].filter(Boolean).join(' · ') || 'None yet']];
    html = '<div style="display: flex; flex-direction: column; gap: 32px">' +
      '<div style="background: #F8F1E7; padding: 40px; display: flex; flex-direction: column; gap: 20px"><div style="font-size: 13px; letter-spacing: 0.2em; text-transform: uppercase; color: #6E5E52">Your gift profile</div>' +
      '<h2 style="margin: 0; ' + SERIF + '; font-size: 36px; line-height: 1.2">' + esc(headline) + '</h2>' +
      '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px 32px">';
    summary.forEach(function (s) {
      html += '<div style="display: flex; flex-direction: column; gap: 4px; border-top: 1px solid #E5D8C6; padding-top: 12px"><span style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6E5E52">' + s[0] + '</span><span style="font-size: 16px">' + esc(s[1]) + '</span></div>';
    });
    html += '</div></div><div><h3 style="margin: 0 0 8px; ' + SERIF + '; font-size: 32px">Our top picks for them</h3>' +
      '<p style="margin: 0 0 24px; font-size: 15px; color: #5E4E42">Based on your answers, here’s what we’d make. Every piece can be personalized.</p>' +
      '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px">';
    recommend().forEach(function (p, n) {
      var why = p.hits.length ? 'Picked for: ' + p.hits.slice(0, 3).join(', ').toLowerCase() + '.' : 'A favorite gift we love to personalize.';
      html += '<div style="display: flex; flex-direction: column; gap: 10px; border: 1px solid ' + (n === 0 ? BROWN : '#EFE6DA') + '; padding: 16px">' +
        '<div style="position: relative; aspect-ratio: 1; overflow: hidden; background: #F3EADD"><img src="' + IMG[p.cat] + '" alt="' + esc(p.cat) + ' example" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">' +
        (n === 0 ? '<span style="position: absolute; top: 12px; left: 12px; background: ' + BROWN + '; color: #FFFFFF; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; padding: 6px 10px">Best match</span>' : '') + '</div>' +
        '<span style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #6E5E52">' + esc(p.cat) + '</span>' +
        '<span style="' + SERIF + '; font-size: 26px; line-height: 1.15">' + esc(p.name) + '</span>' +
        '<span style="font-size: 14px; line-height: 1.6; color: #5E4E42">' + esc(why) + '</span>' +
        '<div style="margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap"><button type="button" data-add="' + esc(p.name) + '" data-cat="' + esc(p.cat) + '" style="flex: 1 1 120px; min-height: 44px; border: 0; background: ' + BROWN + '; color: #FFFFFF; ' + BTN + '; font-size: 12px">Add to Cart</button>' +
        '<a href="' + esc(inquireLink(p.name)) + '" style="flex: 1 1 120px; display: flex; align-items: center; justify-content: center; min-height: 42px; border: 1px solid ' + BROWN + '; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase">Ask About It</a></div></div>';
    });
    html += '</div></div>' +
      '<div style="background: #F8F1E7; padding: 40px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px"><div style="display: flex; flex-direction: column; gap: 8px; flex: 1 1 300px">' +
      '<h3 style="margin: 0; ' + SERIF + '; font-size: 30px">Still not sure?</h3><p style="margin: 0; font-size: 15px; line-height: 1.7; color: #5E4E42">Tell us exactly what you’re looking for and we’ll help you dream it up.</p></div>' +
      '<a href="' + esc(inquireLink('')) + '" style="background: ' + BROWN + '; color: #FFFFFF; padding: 16px 32px; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase">Tell Us What You Want</a></div>' +
      '<div><button type="button" data-restart style="min-height: 48px; padding: 0 24px; border: 1px solid ' + BROWN + '; background: #FFFFFF; color: #3B2F27; ' + BTN + '">Start Over</button></div></div>';
    root.innerHTML = html;
    root.querySelector('[data-restart]').addEventListener('click', function () { st = { step: 0, a: {}, pName: '', pDate: '', pNote: '' }; render(); });
  }
  render();
})();
