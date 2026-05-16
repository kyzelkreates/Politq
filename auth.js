/**
 * PolitIQ — auth.js
 * Supabase-only authentication.
 *
 * Exposes: window.PolitIQAuth
 *   getCurrentUser()    → Supabase user or null
 *   getCurrentProfile() → profiles row or null
 *   getRole()           → 'admin'|'analyst'|'journalist'|'lobbyist'|'guest'
 *   isAdmin()           → boolean
 *   signOut()           → logs out + redirects
 *   onAuthReady(fn)     → deferred callback once auth resolves
 *   refreshProfile()    → force-fetch profile
 */

;(function (global) {
  'use strict';

  function _sb() {
    if (global.PolitIQData && global.PolitIQData.getSB) return global.PolitIQData.getSB();
    if (global._piq_supabase_client) return global._piq_supabase_client;
    return null;
  }

  /* ─── STATE ──────────────────────────────────────────────── */
  var _user    = null;
  var _profile = null;
  var _ready   = false;
  var _queue   = [];

  function _flush() {
    _ready = true;
    _queue.forEach(function(fn) { try { fn(_user, _profile); } catch(e){} });
    _queue = [];
  }

  function _setUser(u) {
    _user = u || null;
    global.currentPolitIQUser = _user;
  }

  /* ─── PROFILE FETCH ─────────────────────────────────────── */
  async function refreshProfile() {
    if (!_user) { _profile = null; return null; }
    _profile = await global.PolitIQData.getProfile(_user.id);
    if (!_profile) {
      _profile = await global.PolitIQData.createProfileIfNotExists(_user);
    }
    global.currentPolitIQProfile = _profile;
    // Inject role into user object
    if (_profile) _user.role = _profile.role || 'analyst';
    return _profile;
  }

  /* ─── INIT ───────────────────────────────────────────────── */
  async function _init() {
    var sb = _sb();
    if (!sb) {
      _flush();
      return;
    }

    // Restore existing session
    try {
      var { data: { session } } = await sb.auth.getSession();
      if (session && session.user) {
        _setUser(session.user);
        await refreshProfile();
      }
    } catch(e) { console.warn('[auth] getSession error:', e.message); }

    // Listen for auth changes
    sb.auth.onAuthStateChange(async function(event, session) {
      if (session && session.user) {
        _setUser(session.user);
        await refreshProfile();
      } else {
        _setUser(null);
        _profile = null;
        global.currentPolitIQProfile = null;
      }
      if (!_ready) _flush();
      // Trigger app re-render
      if (global.PolitIQApp && global.PolitIQApp.onAuthChange) {
        global.PolitIQApp.onAuthChange(_user, _profile);
      }
    });

    _flush();
  }

  /* ─── PUBLIC API ─────────────────────────────────────────── */

  function getCurrentUser()    { return _user; }
  function getCurrentProfile() { return _profile; }

  function getRole() {
    if (!_user) return 'guest';
    if (_profile && _profile.role) return _profile.role;
    return _user.role || 'analyst';
  }

  function isAdmin()    { return getRole() === 'admin'; }
  function isAnalyst()  { return ['admin','analyst'].includes(getRole()); }
  function isPremium()  { return _profile && ['premium','pro','enterprise'].includes(_profile.plan); }

  function onAuthReady(fn) {
    if (_ready) { try { fn(_user, _profile); } catch(e){} }
    else _queue.push(fn);
  }

  async function signOut() {
    var sb = _sb();
    if (sb) await sb.auth.signOut();
    _setUser(null);
    _profile = null;
    global.currentPolitIQProfile = null;
    if (global.showScreen) global.showScreen('home');
  }

  global.PolitIQAuth = {
    getCurrentUser, getCurrentProfile, getRole,
    isAdmin, isAnalyst, isPremium,
    onAuthReady, signOut, refreshProfile
  };

  // Boot
  var _attempts = 0;
  function _boot() {
    if (typeof global.PolitIQData === 'undefined') {
      if (++_attempts < 40) return setTimeout(_boot, 200);
      console.error('[auth] PolitIQData not found. Load data.js first.');
      return;
    }
    _init();
  }
  _boot();

  console.log('[PolitIQ] auth.js loaded');

})(window);
