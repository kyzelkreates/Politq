/**
 * PolitIQ — data.js
 * Backend bridge — ALL Supabase calls isolated here.
 *
 * RULES:
 *  - ONLY this file calls supabase.*
 *  - No UI logic. No DOM manipulation.
 *  - Exposes: window.PolitIQData
 *
 * Tables: profiles, site_settings, intelligence_reports, narrative_tracks,
 *         sentiment_snapshots, influence_networks, admin_logs, api_configs,
 *         alerts, saved_analyses, watchlists
 */

(function (global) {
  'use strict';

  if (typeof global.supabase === 'undefined') {
    console.error('[data.js] Supabase CDN not loaded.');
    return;
  }

  var _sbUrl = global.POLITIQ_SUPABASE_URL;
  var _sbKey = global.POLITIQ_SUPABASE_ANON_KEY;

  if (!_sbUrl || !_sbKey || _sbUrl === 'YOUR_SUPABASE_URL') {
    console.warn('[data.js] Supabase not configured yet. Admin must set credentials.');
  }

  var _client = null;

  function _sb() {
    if (_client) return _client;
    var url = global.POLITIQ_SUPABASE_URL;
    var key = global.POLITIQ_SUPABASE_ANON_KEY;
    if (!url || url === 'YOUR_SUPABASE_URL') return null;
    _client = global.supabase.createClient(url, key, {
      auth: {
        persistSession:     true,
        autoRefreshToken:   true,
        detectSessionInUrl: true,
        storageKey:         'piq_supabase_auth'
      }
    });
    global._piq_supabase_client = _client;
    return _client;
  }

  /* ─── AUTH ──────────────────────────────────────────────────── */

  async function signUpWithEmail(email, password, displayName, role) {
    var sb = _sb(); if (!sb) return { error: { message: 'Supabase not configured' } };
    return await sb.auth.signUp({
      email, password,
      options: { data: { display_name: displayName || '', role: role || 'analyst' } }
    });
  }

  async function signInWithEmail(email, password) {
    var sb = _sb(); if (!sb) return { error: { message: 'Supabase not configured' } };
    return await sb.auth.signInWithPassword({ email, password });
  }

  async function signOut() {
    var sb = _sb(); if (!sb) return;
    return await sb.auth.signOut();
  }

  async function getSession() {
    var sb = _sb(); if (!sb) return { data: { session: null } };
    return await sb.auth.getSession();
  }

  async function sendPasswordReset(email) {
    var sb = _sb(); if (!sb) return { error: { message: 'Supabase not configured' } };
    return await sb.auth.resetPasswordForEmail(email, {
      redirectTo: global.POLITIQ_APP_URL
    });
  }

  /* ─── PROFILES ──────────────────────────────────────────────── */

  async function createProfileIfNotExists(user) {
    var sb = _sb(); if (!sb || !user) return null;
    try {
      var { data: existing } = await sb.from('profiles').select('*').eq('id', user.id).single();
      if (existing) return existing;
      var meta = user.user_metadata || {};
      var { data } = await sb.from('profiles').insert({
        id:           user.id,
        email:        user.email,
        display_name: meta.display_name || user.email.split('@')[0],
        role:         meta.role || 'analyst',
        plan:         'free',
        created_at:   new Date().toISOString()
      }).select().single();
      return data;
    } catch(e) { console.warn('[data] createProfile:', e.message); return null; }
  }

  async function getProfile(userId) {
    var sb = _sb(); if (!sb) return null;
    try {
      var { data } = await sb.from('profiles').select('*').eq('id', userId).single();
      return data;
    } catch(e) { return null; }
  }

  async function updateProfile(userId, updates) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('profiles').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', userId).select().single();
    return data;
  }

  async function getAllProfiles() {
    var sb = _sb(); if (!sb) return [];
    var { data } = await sb.from('profiles').select('*').order('created_at', { ascending: false });
    return data || [];
  }

  /* ─── SITE SETTINGS ─────────────────────────────────────────── */

  async function getSiteSettings() {
    var sb = _sb(); if (!sb) return {};
    try {
      var { data } = await sb.from('site_settings').select('key,value');
      if (!data) return {};
      var obj = {};
      data.forEach(function(r) { obj[r.key] = r.value; });
      return obj;
    } catch(e) { return {}; }
  }

  async function setSiteSetting(key, value, adminId) {
    var sb = _sb(); if (!sb) return null;
    try {
      var { data: existing } = await sb.from('site_settings').select('id').eq('key', key).single();
      var result;
      if (existing) {
        result = await sb.from('site_settings').update({ value, updated_at: new Date().toISOString(), updated_by: adminId }).eq('key', key);
      } else {
        result = await sb.from('site_settings').insert({ key, value, updated_by: adminId, updated_at: new Date().toISOString() });
      }
      await logAdminAction(adminId, null, 'update_setting', null, null, { key, value });
      return result;
    } catch(e) { console.warn('[data] setSiteSetting:', e.message); return null; }
  }

  /* ─── API CONFIGS (encrypted in site_settings) ──────────────── */

  async function getApiConfigs() {
    var settings = await getSiteSettings();
    return {
      supabase_url:      settings['api_supabase_url']      || '',
      supabase_anon_key: settings['api_supabase_anon_key'] || '',
      openai_key:        settings['api_openai_key']        || '',
      newsapi_key:       settings['api_newsapi_key']       || '',
      gnews_key:         settings['api_gnews_key']         || '',
      guardian_key:      settings['api_guardian_key']      || '',
      textbee_api_key:   settings['api_textbee_key']       || '',
      textbee_device_id: settings['api_textbee_device']    || '',
      smtp_host:         settings['smtp_host']             || '',
      smtp_user:         settings['smtp_user']             || '',
      smtp_pass:         settings['smtp_pass']             || '',
    };
  }

  async function saveApiConfig(configs, adminId) {
    var sb = _sb(); if (!sb) return false;
    try {
      for (var [key, value] of Object.entries(configs)) {
        await setSiteSetting('api_' + key, value, adminId);
      }
      // Hot-reload keys into window for immediate use
      if (configs.openai_key)        global.POLITIQ_OPENAI_KEY      = configs.openai_key;
      if (configs.newsapi_key)        global.POLITIQ_NEWSAPI_KEY     = configs.newsapi_key;
      if (configs.textbee_api_key)    global.POLITIQ_TEXTBEE_API_KEY = configs.textbee_api_key;
      if (configs.textbee_device_id)  global.POLITIQ_TEXTBEE_DEVICE_ID = configs.textbee_device_id;
      return true;
    } catch(e) { console.warn('[data] saveApiConfig:', e.message); return false; }
  }

  /* ─── INTELLIGENCE REPORTS ──────────────────────────────────── */

  async function createReport(report) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('intelligence_reports').insert({
      ...report,
      created_at: new Date().toISOString()
    }).select().single();
    return data;
  }

  async function getReports(filters) {
    var sb = _sb(); if (!sb) return [];
    var q = sb.from('intelligence_reports').select('*').order('created_at', { ascending: false });
    if (filters && filters.type)     q = q.eq('type', filters.type);
    if (filters && filters.user_id)  q = q.eq('created_by', filters.user_id);
    if (filters && filters.limit)    q = q.limit(filters.limit);
    var { data } = await q;
    return data || [];
  }

  async function getReport(id) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('intelligence_reports').select('*').eq('id', id).single();
    return data;
  }

  async function deleteReport(id) {
    var sb = _sb(); if (!sb) return;
    await sb.from('intelligence_reports').delete().eq('id', id);
  }

  /* ─── WATCHLISTS ────────────────────────────────────────────── */

  async function getWatchlist(userId) {
    var sb = _sb(); if (!sb) return [];
    var { data } = await sb.from('watchlists').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    return data || [];
  }

  async function addToWatchlist(userId, item) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('watchlists').insert({ user_id: userId, ...item, created_at: new Date().toISOString() }).select().single();
    return data;
  }

  async function removeFromWatchlist(id) {
    var sb = _sb(); if (!sb) return;
    await sb.from('watchlists').delete().eq('id', id);
  }

  /* ─── ALERTS ────────────────────────────────────────────────── */

  async function createAlert(alert) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('alerts').insert({ ...alert, created_at: new Date().toISOString(), read: false }).select().single();
    return data;
  }

  async function getAlerts(userId) {
    var sb = _sb(); if (!sb) return [];
    var { data } = await sb.from('alerts').select('*').eq('user_id', userId).eq('read', false).order('created_at', { ascending: false }).limit(50);
    return data || [];
  }

  async function markAlertRead(id) {
    var sb = _sb(); if (!sb) return;
    await sb.from('alerts').update({ read: true }).eq('id', id);
  }

  /* ─── ADMIN LOGS ────────────────────────────────────────────── */

  async function logAdminAction(adminId, adminEmail, action, targetId, targetEmail, details) {
    var sb = _sb(); if (!sb) return;
    try {
      await sb.from('admin_logs').insert({
        admin_id:     adminId,
        admin_email:  adminEmail,
        action,
        target_id:    targetId,
        target_email: targetEmail,
        details:      JSON.stringify(details || {}),
        created_at:   new Date().toISOString()
      });
    } catch(e) {}
  }

  async function getAdminLogs(limit) {
    var sb = _sb(); if (!sb) return [];
    var { data } = await sb.from('admin_logs').select('*').order('created_at', { ascending: false }).limit(limit || 100);
    return data || [];
  }

  /* ─── SAVED ANALYSES ────────────────────────────────────────── */

  async function saveAnalysis(userId, analysis) {
    var sb = _sb(); if (!sb) return null;
    var { data } = await sb.from('saved_analyses').insert({
      user_id: userId, ...analysis,
      created_at: new Date().toISOString()
    }).select().single();
    return data;
  }

  async function getSavedAnalyses(userId) {
    var sb = _sb(); if (!sb) return [];
    var { data } = await sb.from('saved_analyses').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    return data || [];
  }

  /* ─── TEXTBEE SMS ───────────────────────────────────────────── */

  async function sendSMS(toNumber, message) {
    var apiKey   = global.POLITIQ_TEXTBEE_API_KEY;
    var deviceId = global.POLITIQ_TEXTBEE_DEVICE_ID;
    if (!apiKey || !deviceId) {
      console.warn('[data] TextBee not configured');
      return { error: 'TextBee not configured' };
    }
    try {
      var res = await fetch('https://api.textbee.dev/api/v1/gateway/devices/' + deviceId + '/sendSMS', {
        method: 'POST',
        headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ receivers: [toNumber], message })
      });
      return await res.json();
    } catch(e) { return { error: e.message }; }
  }

  /* ─── EXPOSE ─────────────────────────────────────────────────── */

  global.PolitIQData = {
    supabase: _sb(),
    getSB:    _sb,

    // Auth
    signUpWithEmail, signInWithEmail, signOut, getSession, sendPasswordReset,

    // Profiles
    createProfileIfNotExists, getProfile, updateProfile, getAllProfiles,

    // Settings & API Config
    getSiteSettings, setSiteSetting, getApiConfigs, saveApiConfig,

    // Intelligence
    createReport, getReports, getReport, deleteReport,

    // Watchlists
    getWatchlist, addToWatchlist, removeFromWatchlist,

    // Alerts
    createAlert, getAlerts, markAlertRead,

    // Logs
    logAdminAction, getAdminLogs,

    // Saved
    saveAnalysis, getSavedAnalyses,

    // SMS
    sendSMS
  };

  console.log('[PolitIQ] data.js loaded');

})(window);
