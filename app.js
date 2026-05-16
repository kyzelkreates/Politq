/**
 * PolitIQ — app.js
 * Master router + screen manager.
 *
 * LOAD ORDER (last):
 *   config.js → data.js → auth.js → intelligence.js → portal.js → admin.js → app.js
 */

;(function (W) {
  'use strict';

  /* ─── ROUTES ──────────────────────────────────────────── */
  var ROUTES = {
    // Public
    'home':           { auth: null },
    'pricing':        { auth: null },

    // Auth
    'signin':         { auth: null },
    'register':       { auth: null },
    'admin_login':    { auth: null },

    // User (analyst+)
    'dashboard':      { auth: 'analyst', onEnter: _onDashboard },
    'intelligence':   { auth: 'analyst', onEnter: _onIntelligence },
    'briefings':      { auth: 'analyst', onEnter: _onBriefings },
    'watchlist':      { auth: 'analyst', onEnter: _onWatchlist },
    'alerts':         { auth: 'analyst', onEnter: _onAlerts },
    'debate_prep':    { auth: 'analyst', onEnter: _onDebatePrep },
    'influence_map':  { auth: 'analyst', onEnter: _onInfluenceMap },
    'sentiment':      { auth: 'analyst', onEnter: _onSentiment },
    'crisis':         { auth: 'analyst', onEnter: _onCrisis },
    'settings':       { auth: 'analyst' },

    // Admin
    'admin':          { auth: 'admin',   onEnter: _onAdmin },
  };

  /* ─── SHOW SCREEN ────────────────────────────────────── */
  function showScreen(id) {
    var route = ROUTES[id];
    if (!route) { console.warn('[app] Unknown screen:', id); return; }

    // Auth check
    if (route.auth) {
      var user = W.currentPolitIQUser;
      if (!user) { showScreen('signin'); return; }
      if (route.auth === 'admin' && (!W.currentPolitIQProfile || W.currentPolitIQProfile.role !== 'admin')) {
        showScreen('dashboard'); return;
      }
    }

    // Hide all screens
    document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });

    // Show target
    var el = document.getElementById('screen-' + id);
    if (!el) { console.warn('[app] Screen element not found:', id); return; }
    el.classList.add('active');

    // Update nav
    document.querySelectorAll('.nav-link').forEach(function(l) {
      l.classList.toggle('active', l.dataset.screen === id);
    });

    // Update URL hash
    history.pushState(null, '', '#' + id);

    // onEnter callback
    if (route.onEnter) {
      try { route.onEnter(); } catch(e) { console.warn('[app] onEnter error:', e); }
    }
  }

  /* ─── SCREEN CALLBACKS ───────────────────────────────── */
  function _onDashboard() {
    if (W.PolitIQDashboard && W.PolitIQDashboard.init) W.PolitIQDashboard.init();
  }
  function _onIntelligence() {
    if (W.PolitIQIntelligenceUI && W.PolitIQIntelligenceUI.init) W.PolitIQIntelligenceUI.init();
  }
  function _onBriefings() {
    if (W.PolitIQBriefings && W.PolitIQBriefings.init) W.PolitIQBriefings.init();
  }
  function _onWatchlist() {
    if (W.PolitIQWatchlist && W.PolitIQWatchlist.init) W.PolitIQWatchlist.init();
  }
  function _onAlerts() {
    if (W.PolitIQAlerts && W.PolitIQAlerts.init) W.PolitIQAlerts.init();
  }
  function _onDebatePrep() {
    if (W.PolitIQDebatePrep && W.PolitIQDebatePrep.init) W.PolitIQDebatePrep.init();
  }
  function _onInfluenceMap() {
    if (W.PolitIQInfluence && W.PolitIQInfluence.init) W.PolitIQInfluence.init();
  }
  function _onSentiment() {
    if (W.PolitIQSentimentUI && W.PolitIQSentimentUI.init) W.PolitIQSentimentUI.init();
  }
  function _onCrisis() {
    if (W.PolitIQCrisisUI && W.PolitIQCrisisUI.init) W.PolitIQCrisisUI.init();
  }
  function _onAdmin() {
    if (W.PolitIQAdmin && W.PolitIQAdmin.init) W.PolitIQAdmin.init();
  }

  /* ─── AUTH CHANGE HANDLER ────────────────────────────── */
  function onAuthChange(user, profile) {
    var current = (location.hash || '#home').slice(1);
    if (!user && ROUTES[current] && ROUTES[current].auth) {
      showScreen('home');
    } else if (user && (current === 'home' || current === 'signin' || current === 'register')) {
      showScreen('dashboard');
    }
    _updateNavForUser(user, profile);
  }

  function _updateNavForUser(user, profile) {
    var authLinks   = document.querySelectorAll('.nav-auth-only');
    var guestLinks  = document.querySelectorAll('.nav-guest-only');
    var adminLinks  = document.querySelectorAll('.nav-admin-only');
    var userInfo    = document.getElementById('nav-user-info');

    authLinks.forEach(function(l) { l.style.display = user ? '' : 'none'; });
    guestLinks.forEach(function(l) { l.style.display = user ? 'none' : ''; });
    adminLinks.forEach(function(l) { l.style.display = (profile && profile.role === 'admin') ? '' : 'none'; });

    if (userInfo && user) {
      var name = (profile && profile.display_name) || user.email.split('@')[0];
      var plan = (profile && profile.plan) || 'free';
      userInfo.innerHTML = '<span class="nav-username">' + _esc(name) + '</span>'
        + '<span class="nav-plan nav-plan-' + plan + '">' + plan.toUpperCase() + '</span>';
    }
  }

  function _esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  /* ─── NAV CLICK HANDLER ──────────────────────────────── */
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-screen]');
    if (el) { e.preventDefault(); showScreen(el.dataset.screen); }

    var signout = e.target.closest('#btn-signout');
    if (signout) { e.preventDefault(); if (W.PolitIQAuth) W.PolitIQAuth.signOut(); }
  });

  /* ─── HASH ROUTING ───────────────────────────────────── */
  window.addEventListener('hashchange', function() {
    var id = (location.hash || '#home').slice(1);
    if (ROUTES[id]) showScreen(id);
  });

  /* ─── EXPOSE ─────────────────────────────────────────── */
  W.showScreen   = showScreen;
  W.PolitIQApp   = { showScreen, onAuthChange };

  /* ─── BOOT ───────────────────────────────────────────── */
  var _attempts = 0;
  function _boot() {
    if (typeof W.PolitIQAuth === 'undefined') {
      if (++_attempts < 50) return setTimeout(_boot, 200);
      console.error('[app] PolitIQAuth not found');
      return;
    }
    W.PolitIQAuth.onAuthReady(function(user, profile) {
      _updateNavForUser(user, profile);
      var hash = (location.hash || '#home').slice(1);
      var startScreen = ROUTES[hash] ? hash : 'home';
      if (user && (startScreen === 'home' || startScreen === 'signin')) {
        showScreen('dashboard');
      } else {
        showScreen(startScreen);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', _boot);
  console.log('[PolitIQ] app.js loaded');

})(window);
