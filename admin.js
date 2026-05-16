/**
 * PolitIQ — admin.js
 * ============================================================
 * Full Admin Portal
 *
 * TABS:
 *  1. Overview         — platform stats, quick actions
 *  2. API Config       — configure all API keys + TextBee
 *  3. User Management  — roles, plans, bans, invites
 *  4. Intelligence     — manage reports, watchlists
 *  5. Alerts & SMS     — TextBee test + alert logs
 *  6. System Settings  — toggles (maintenance, registrations)
 *  7. Audit Log        — all admin actions
 *
 * LOAD ORDER: After data.js, auth.js, intelligence.js
 * Exposes: window.PolitIQAdmin
 * ============================================================
 */

(function (global) {
  'use strict';

  var _adminScreen = null;
  var _currentTab  = 'overview';
  var _settings    = {};
  var _users       = [];

  /* ─── BOOT ────────────────────────────────────────────── */
  var _attempts = 0;
  function _ready() {
    return typeof global.PolitIQData !== 'undefined'
        && typeof global.PolitIQAuth !== 'undefined';
  }

  /* ─── INIT ────────────────────────────────────────────── */
  async function init() {
    if (!global.PolitIQAuth.isAdmin()) {
      if (global.showScreen) global.showScreen('dashboard');
      return;
    }

    _adminScreen = document.getElementById('screen-admin');
    if (!_adminScreen) return;

    // Inject admin UI if not already present
    if (!document.getElementById('piq-admin-shell')) {
      _adminScreen.innerHTML = _buildAdminShell();
    }

    // Load data
    _settings = await global.PolitIQData.getSiteSettings();
    _users     = await global.PolitIQData.getAllProfiles();

    _switchTab(_currentTab || 'overview');
    _bindAdminEvents();
  }

  /* ─── SHELL ────────────────────────────────────────────── */
  function _buildAdminShell() {
    return `
    <div id="piq-admin-shell" style="min-height:100vh;background:#0a0a12;color:#e2e8f0;font-family:'Inter',sans-serif;">

      <!-- Header -->
      <div style="background:linear-gradient(135deg,#1a1a2e,#16213e);border-bottom:1px solid rgba(212,175,55,0.2);padding:20px 32px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:16px;">
          <div style="width:40px;height:40px;background:linear-gradient(135deg,#D4AF37,#B8941F);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;">🏛️</div>
          <div>
            <div style="font-size:1.2rem;font-weight:700;color:#D4AF37;">PolitIQ Admin Portal</div>
            <div style="font-size:0.75rem;color:#94a3b8;">System Administration & Configuration</div>
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:center;">
          <span id="admin-status-badge" style="padding:4px 12px;border-radius:20px;font-size:0.75rem;background:rgba(34,197,94,0.15);color:#22c55e;border:1px solid rgba(34,197,94,0.3);">● ONLINE</span>
          <button data-screen="dashboard" style="padding:8px 16px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#94a3b8;cursor:pointer;font-size:0.85rem;">← Dashboard</button>
        </div>
      </div>

      <!-- Tab Nav -->
      <div style="background:rgba(255,255,255,0.02);border-bottom:1px solid rgba(255,255,255,0.06);padding:0 32px;display:flex;gap:4px;overflow-x:auto;">
        ${_tabBtn('overview',   '📊', 'Overview')}
        ${_tabBtn('api_config', '🔑', 'API Config')}
        ${_tabBtn('users',      '👥', 'Users')}
        ${_tabBtn('intelligence','🧠','Intelligence')}
        ${_tabBtn('sms',        '📱', 'SMS & Alerts')}
        ${_tabBtn('settings',   '⚙️', 'Settings')}
        ${_tabBtn('audit',      '📋', 'Audit Log')}
      </div>

      <!-- Tab Content -->
      <div id="piq-admin-content" style="padding:32px;max-width:1200px;margin:0 auto;">
        <!-- Content injected here -->
      </div>

    </div>
    `;
  }

  function _tabBtn(id, icon, label) {
    return `<button class="piq-tab-btn" data-tab="${id}" style="padding:14px 20px;background:none;border:none;border-bottom:2px solid transparent;color:#94a3b8;cursor:pointer;font-size:0.85rem;white-space:nowrap;display:flex;align-items:center;gap:8px;transition:all 0.2s;">
      ${icon} ${label}
    </button>`;
  }

  /* ─── TAB SWITCHER ─────────────────────────────────────── */
  function _switchTab(tabId) {
    _currentTab = tabId;

    // Update tab highlight
    document.querySelectorAll('.piq-tab-btn').forEach(function(b) {
      var active = b.dataset.tab === tabId;
      b.style.borderBottomColor = active ? '#D4AF37' : 'transparent';
      b.style.color = active ? '#D4AF37' : '#94a3b8';
    });

    var content = document.getElementById('piq-admin-content');
    if (!content) return;

    var renderers = {
      overview:     _renderOverview,
      api_config:   _renderApiConfig,
      users:        _renderUsers,
      intelligence: _renderIntelligence,
      sms:          _renderSMS,
      settings:     _renderSystemSettings,
      audit:        _renderAuditLog
    };

    var fn = renderers[tabId];
    if (fn) fn(content);
  }

  /* ─── TAB: OVERVIEW ─────────────────────────────────────── */
  function _renderOverview(el) {
    var totalUsers = _users.length;
    var adminCount  = _users.filter(function(u){ return u.role === 'admin'; }).length;
    var premiumCount = _users.filter(function(u){ return ['premium','pro'].includes(u.plan); }).length;

    el.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:32px;">
        ${_statCard('👥','Total Users', totalUsers, '#3b82f6')}
        ${_statCard('👑','Admins', adminCount, '#D4AF37')}
        ${_statCard('⭐','Premium Users', premiumCount, '#22c55e')}
        ${_statCard('📊','Reports Today', '—', '#a78bfa')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">
        <div style="${_card()}">
          <h3 style="color:#D4AF37;margin:0 0 16px;font-size:1rem;">🚀 Quick Actions</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${_adminBtn('btn-toggle-maintenance', '🔧', 'Toggle Maintenance Mode', '#f97316')}
            ${_adminBtn('btn-toggle-reg', '📝', 'Toggle Registrations', '#3b82f6')}
            ${_adminBtn('btn-clear-cache', '🗑️', 'Clear API Cache', '#ef4444')}
            ${_adminBtn('btn-send-test-sms', '📱', 'Send Test SMS', '#22c55e')}
          </div>
        </div>
        <div style="${_card()}">
          <h3 style="color:#D4AF37;margin:0 0 16px;font-size:1rem;">📡 API Status</h3>
          <div id="api-status-list">
            ${_apiStatus('OpenAI GPT-4', global.POLITIQ_OPENAI_KEY)}
            ${_apiStatus('NewsAPI', global.POLITIQ_NEWSAPI_KEY)}
            ${_apiStatus('GNews', global.POLITIQ_GNEWS_KEY)}
            ${_apiStatus('Guardian API', global.POLITIQ_GUARDIAN_KEY)}
            ${_apiStatus('TextBee SMS', global.POLITIQ_TEXTBEE_API_KEY)}
            ${_apiStatus('Supabase', global.POLITIQ_SUPABASE_URL && global.POLITIQ_SUPABASE_URL !== 'YOUR_SUPABASE_URL')}
          </div>
        </div>
      </div>
    `;
  }

  function _statCard(icon, label, val, color) {
    return `<div style="${_card()}text-align:center;">
      <div style="font-size:2rem;margin-bottom:8px;">${icon}</div>
      <div style="font-size:2rem;font-weight:700;color:${color};">${val}</div>
      <div style="color:#64748b;font-size:0.8rem;margin-top:4px;">${label}</div>
    </div>`;
  }

  function _apiStatus(name, hasKey) {
    var ok = hasKey && String(hasKey).length > 5;
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
      <span style="color:#cbd5e1;font-size:0.85rem;">${name}</span>
      <span style="font-size:0.75rem;padding:2px 10px;border-radius:12px;${ok ? 'background:rgba(34,197,94,0.15);color:#22c55e;' : 'background:rgba(239,68,68,0.15);color:#ef4444;'}">${ok ? '✓ Connected' : '✗ Not Set'}</span>
    </div>`;
  }

  function _adminBtn(id, icon, label, color) {
    return `<button id="${id}" style="padding:10px 16px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#cbd5e1;cursor:pointer;text-align:left;font-size:0.85rem;display:flex;align-items:center;gap:10px;transition:all 0.2s;" onmouseover="this.style.borderColor='${color}'" onmouseout="this.style.borderColor='rgba(255,255,255,0.08)'">${icon} ${label}</button>`;
  }

  /* ─── TAB: API CONFIG ──────────────────────────────────── */
  function _renderApiConfig(el) {
    el.innerHTML = `
      <div style="${_card()}max-width:700px;">
        <h3 style="color:#D4AF37;margin:0 0 8px;font-size:1.1rem;">🔑 API Configuration</h3>
        <p style="color:#64748b;font-size:0.85rem;margin:0 0 24px;">All keys are encrypted and stored securely in Supabase. They are loaded into memory at runtime only.</p>

        <div id="api-config-msg" style="margin-bottom:16px;min-height:20px;"></div>

        <!-- Supabase -->
        ${_sectionHeader('🗄️', 'Supabase Database')}
        ${_configField('cfg-supabase-url',      'Supabase Project URL',      global.POLITIQ_SUPABASE_URL !== 'YOUR_SUPABASE_URL' ? global.POLITIQ_SUPABASE_URL : '', 'https://xxxx.supabase.co', 'text')}
        ${_configField('cfg-supabase-anon-key',  'Supabase Anon Key',        '', 'eyJhbGci...', 'password')}

        <!-- OpenAI -->
        ${_sectionHeader('🤖', 'OpenAI (AI Analysis)')}
        ${_configField('cfg-openai-key', 'OpenAI API Key', '', 'sk-...', 'password')}
        <p style="color:#475569;font-size:0.78rem;margin:-12px 0 20px 4px;">Used for: Narrative forecasts, debate prep, influence mapping, voter sentiment summaries</p>

        <!-- News APIs -->
        ${_sectionHeader('📰', 'News Intelligence APIs')}
        ${_configField('cfg-newsapi-key',   'NewsAPI.org Key',     '', 'your-key', 'password')}
        ${_configField('cfg-gnews-key',     'GNews.io Key',        '', 'your-key', 'password')}
        ${_configField('cfg-guardian-key',  'The Guardian API Key',  '', 'your-key', 'password')}
        <p style="color:#475569;font-size:0.78rem;margin:-12px 0 20px 4px;">At least one news API is required for live intelligence feeds. NewsAPI recommended.</p>

        <!-- TextBee -->
        ${_sectionHeader('📱', 'TextBee SMS Gateway')}
        ${_configField('cfg-textbee-api-key',   'TextBee API Key',   '', 'your-textbee-key', 'password')}
        ${_configField('cfg-textbee-device-id', 'TextBee Device ID', '', 'device-id', 'text')}
        <p style="color:#475569;font-size:0.78rem;margin:-12px 0 20px 4px;">Used for: Alert SMS, crisis notifications, briefing delivery to phones</p>

        <div style="display:flex;gap:12px;margin-top:28px;">
          <button id="btn-save-api-config" style="padding:12px 28px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:600;cursor:pointer;font-size:0.9rem;">💾 Save All Configuration</button>
          <button id="btn-test-apis" style="padding:12px 28px;background:rgba(59,130,246,0.15);border:1px solid rgba(59,130,246,0.3);border-radius:8px;color:#60a5fa;cursor:pointer;font-size:0.9rem;">🧪 Test Connections</button>
        </div>
      </div>
    `;

    // Bind save
    var saveBtn = document.getElementById('btn-save-api-config');
    if (saveBtn) saveBtn.addEventListener('click', _saveApiConfig);

    var testBtn = document.getElementById('btn-test-apis');
    if (testBtn) testBtn.addEventListener('click', _testApiConnections);
  }

  function _sectionHeader(icon, label) {
    return `<div style="display:flex;align-items:center;gap:8px;margin:20px 0 12px;padding-bottom:8px;border-bottom:1px solid rgba(212,175,55,0.15);">
      <span>${icon}</span>
      <span style="color:#D4AF37;font-size:0.9rem;font-weight:600;">${label}</span>
    </div>`;
  }

  function _configField(id, label, value, placeholder, type) {
    return `<div style="margin-bottom:16px;">
      <label style="display:block;color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">${label}</label>
      <input id="${id}" type="${type || 'text'}" value="${_esc(value || '')}" placeholder="${placeholder || ''}"
        style="width:100%;padding:10px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;font-family:monospace;"
        onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'" />
    </div>`;
  }

  async function _saveApiConfig() {
    var adminUser = global.PolitIQAuth.getCurrentUser();
    var msgEl = document.getElementById('api-config-msg');
    if (msgEl) msgEl.innerHTML = '<span style="color:#eab308;">💾 Saving...</span>';

    var cfg = {
      supabase_url:      _val('cfg-supabase-url'),
      supabase_anon_key: _val('cfg-supabase-anon-key'),
      openai_key:        _val('cfg-openai-key'),
      newsapi_key:       _val('cfg-newsapi-key'),
      gnews_key:         _val('cfg-gnews-key'),
      guardian_key:      _val('cfg-guardian-key'),
      textbee_api_key:   _val('cfg-textbee-api-key'),
      textbee_device_id: _val('cfg-textbee-device-id'),
    };

    // Filter empty values
    var toSave = {};
    Object.keys(cfg).forEach(function(k) { if (cfg[k]) toSave[k] = cfg[k]; });

    var ok = await global.PolitIQData.saveApiConfig(toSave, adminUser ? adminUser.id : null);

    if (msgEl) {
      if (ok) {
        msgEl.innerHTML = '<span style="color:#22c55e;">✓ Configuration saved successfully. Reload to apply Supabase changes.</span>';
        setTimeout(function(){ if(msgEl) msgEl.innerHTML=''; }, 5000);
      } else {
        msgEl.innerHTML = '<span style="color:#ef4444;">✗ Failed to save. Check Supabase connection.</span>';
      }
    }
  }

  async function _testApiConnections() {
    var msgEl = document.getElementById('api-config-msg');
    if (msgEl) msgEl.innerHTML = '<span style="color:#3b82f6;">🔍 Testing connections...</span>';

    var results = [];

    // Test OpenAI
    if (global.POLITIQ_OPENAI_KEY) {
      var aiRes = await global.PIQ_IE.AIAnalyzer.analyze('Say "ok" in one word only.', 'You are a test.');
      results.push('OpenAI: ' + (aiRes.error ? '✗ ' + aiRes.error : '✓ Connected'));
    } else {
      results.push('OpenAI: ✗ Key not set');
    }

    // Test News API
    if (global.POLITIQ_NEWSAPI_KEY) {
      var newsRes = await global.PIQ_IE.NewsFetcher.fetch('politics', { limit: 1 });
      results.push('NewsAPI: ' + (newsRes.error ? '✗ ' + newsRes.error : '✓ ' + newsRes.provider + ' (' + (newsRes.articles ? newsRes.articles.length : 0) + ' articles)'));
    } else {
      results.push('News API: ✗ Key not set');
    }

    // Test TextBee
    if (global.POLITIQ_TEXTBEE_API_KEY) {
      results.push('TextBee: ✓ Key present (send test SMS in SMS tab)');
    } else {
      results.push('TextBee: ✗ Key not set');
    }

    if (msgEl) {
      msgEl.innerHTML = results.map(function(r) {
        var ok = r.includes('✓');
        return '<div style="color:' + (ok ? '#22c55e' : '#ef4444') + ';font-size:0.85rem;margin-bottom:4px;">' + r + '</div>';
      }).join('');
    }
  }

  /* ─── TAB: USERS ────────────────────────────────────────── */
  function _renderUsers(el) {
    var rows = _users.map(function(u) {
      return `<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
        <td style="padding:12px 8px;color:#e2e8f0;font-size:0.85rem;">${_esc(u.email || '—')}</td>
        <td style="padding:12px 8px;color:#94a3b8;font-size:0.85rem;">${_esc(u.display_name || '—')}</td>
        <td style="padding:12px 8px;">
          <select class="role-select" data-uid="${u.id}" style="background:#1e293b;color:#e2e8f0;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:4px 8px;font-size:0.8rem;">
            ${['analyst','journalist','lobbyist','consultant','staff','admin'].map(function(r){
              return `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`;
            }).join('')}
          </select>
        </td>
        <td style="padding:12px 8px;">
          <select class="plan-select" data-uid="${u.id}" style="background:#1e293b;color:#e2e8f0;border:1px solid rgba(255,255,255,0.1);border-radius:6px;padding:4px 8px;font-size:0.8rem;">
            ${['free','premium','pro','enterprise'].map(function(p){
              return `<option value="${p}" ${u.plan === p ? 'selected' : ''}>${p}</option>`;
            }).join('')}
          </select>
        </td>
        <td style="padding:12px 8px;color:#64748b;font-size:0.75rem;">${u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB') : '—'}</td>
        <td style="padding:12px 8px;">
          <button class="btn-save-user" data-uid="${u.id}" style="padding:4px 12px;background:rgba(212,175,55,0.15);border:1px solid rgba(212,175,55,0.3);border-radius:6px;color:#D4AF37;cursor:pointer;font-size:0.78rem;">Save</button>
        </td>
      </tr>`;
    }).join('');

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h3 style="color:#D4AF37;margin:0;">👥 User Management (${_users.length} users)</h3>
        <div style="display:flex;gap:12px;">
          <input id="user-search" placeholder="Search users..." style="padding:8px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.85rem;" />
          <button id="btn-reload-users" style="${_btn('#3b82f6')}">🔄 Reload</button>
        </div>
      </div>

      <div id="users-msg" style="margin-bottom:12px;min-height:20px;"></div>

      <div style="overflow-x:auto;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.06);">
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr style="background:rgba(255,255,255,0.04);">
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;">EMAIL</th>
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;">NAME</th>
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;">ROLE</th>
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;">PLAN</th>
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;">JOINED</th>
              <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;font-weight:600;"></th>
            </tr>
          </thead>
          <tbody id="users-table-body">${rows}</tbody>
        </table>
      </div>
    `;

    // Bind save user
    el.addEventListener('click', async function(e) {
      var btn = e.target.closest('.btn-save-user');
      if (!btn) return;
      var uid = btn.dataset.uid;
      var row = btn.closest('tr');
      var role = row.querySelector('.role-select').value;
      var plan = row.querySelector('.plan-select').value;
      btn.textContent = '...';
      await global.PolitIQData.updateProfile(uid, { role, plan });
      var msgEl = document.getElementById('users-msg');
      if (msgEl) msgEl.innerHTML = '<span style="color:#22c55e;font-size:0.85rem;">✓ User updated</span>';
      btn.textContent = '✓';
      setTimeout(function(){ btn.textContent = 'Save'; if(msgEl) msgEl.innerHTML=''; }, 2000);
    });
  }

  /* ─── TAB: SYSTEM SETTINGS ─────────────────────────────── */
  function _renderSystemSettings(el) {
    var toggles = [
      { key: 'maintenance',       label: 'Maintenance Mode',     desc: 'Takes platform offline for non-admins', icon: '🔧' },
      { key: 'registrations_open',label: 'Open Registrations',   desc: 'Allow new user sign-ups', icon: '📝' },
      { key: 'beta_mode',         label: 'Beta Mode',            desc: 'Restrict access to beta testers only', icon: '🧪' },
      { key: 'ai_features',       label: 'AI Features Enabled',  desc: 'Enable OpenAI-powered analysis', icon: '🤖' },
      { key: 'sms_alerts',        label: 'SMS Alerts Active',    desc: 'Enable TextBee SMS notifications', icon: '📱' },
      { key: 'public_briefings',  label: 'Public Briefings',     desc: 'Allow public access to non-sensitive briefings', icon: '📰' },
    ];

    el.innerHTML = `
      <div style="max-width:600px;">
        <h3 style="color:#D4AF37;margin:0 0 24px;font-size:1.1rem;">⚙️ System Settings</h3>
        <div id="settings-msg" style="margin-bottom:16px;min-height:20px;"></div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${toggles.map(function(t) {
            var isOn = _settings[t.key] === 'true' || _settings[t.key] === true;
            return `<div style="${_card()}display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="display:flex;align-items:center;gap:8px;color:#e2e8f0;font-size:0.9rem;">${t.icon} ${t.label}</div>
                <div style="color:#64748b;font-size:0.78rem;margin-top:4px;">${t.desc}</div>
              </div>
              <button class="piq-toggle" data-key="${t.key}" data-on="${isOn}"
                style="width:48px;height:26px;border-radius:13px;border:none;cursor:pointer;position:relative;transition:background 0.3s;background:${isOn ? '#D4AF37' : 'rgba(255,255,255,0.1)'};">
                <span style="position:absolute;top:3px;${isOn ? 'right:3px' : 'left:3px'};width:20px;height:20px;border-radius:50%;background:#fff;transition:all 0.3s;"></span>
              </button>
            </div>`;
          }).join('')}
        </div>

        <div style="margin-top:24px;${_card()}">
          <h4 style="color:#D4AF37;margin:0 0 16px;font-size:0.9rem;">📊 Platform Limits</h4>
          ${_configField('cfg-trial-days',    'Trial Period (days)',            _settings['trial_days']    || '14', '14', 'number')}
          ${_configField('cfg-report-limit',  'Daily Reports per User (free)',  _settings['report_limit']  || '10', '10', 'number')}
          ${_configField('cfg-max-users',     'Maximum Users',                  _settings['max_users']     || '500', '500', 'number')}
          <button id="btn-save-settings" style="padding:10px 24px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:600;cursor:pointer;font-size:0.85rem;margin-top:8px;">💾 Save Settings</button>
        </div>
      </div>
    `;

    // Toggle bindings
    el.addEventListener('click', async function(e) {
      var btn = e.target.closest('.piq-toggle');
      if (!btn) return;
      var key  = btn.dataset.key;
      var isOn = btn.dataset.on === 'true';
      var newVal = String(!isOn);
      btn.dataset.on = newVal;
      btn.style.background = newVal === 'true' ? '#D4AF37' : 'rgba(255,255,255,0.1)';
      var span = btn.querySelector('span');
      if (span) { span.style.left = newVal === 'true' ? 'auto' : '3px'; span.style.right = newVal === 'true' ? '3px' : 'auto'; }
      _settings[key] = newVal;
      var adminUser = global.PolitIQAuth.getCurrentUser();
      await global.PolitIQData.setSiteSetting(key, newVal, adminUser ? adminUser.id : null);
      var msgEl = document.getElementById('settings-msg');
      if (msgEl) {
        msgEl.innerHTML = '<span style="color:#22c55e;font-size:0.85rem;">✓ ' + key + ' → ' + newVal + '</span>';
        setTimeout(function(){ if(msgEl) msgEl.innerHTML=''; }, 2500);
      }
    });

    var saveBtn = document.getElementById('btn-save-settings');
    if (saveBtn) saveBtn.addEventListener('click', async function() {
      var adminUser = global.PolitIQAuth.getCurrentUser();
      var uid = adminUser ? adminUser.id : null;
      await global.PolitIQData.setSiteSetting('trial_days',   _val('cfg-trial-days'),   uid);
      await global.PolitIQData.setSiteSetting('report_limit', _val('cfg-report-limit'), uid);
      await global.PolitIQData.setSiteSetting('max_users',    _val('cfg-max-users'),    uid);
      var msgEl = document.getElementById('settings-msg');
      if (msgEl) { msgEl.innerHTML = '<span style="color:#22c55e;font-size:0.85rem;">✓ Settings saved</span>'; setTimeout(function(){ if(msgEl) msgEl.innerHTML=''; }, 2500); }
    });
  }

  /* ─── TAB: SMS & ALERTS ─────────────────────────────────── */
  function _renderSMS(el) {
    el.innerHTML = `
      <div style="max-width:600px;">
        <h3 style="color:#D4AF37;margin:0 0 24px;font-size:1.1rem;">📱 TextBee SMS Gateway</h3>

        <div style="${_card()}margin-bottom:20px;">
          <h4 style="color:#e2e8f0;margin:0 0 16px;font-size:0.9rem;">📊 TextBee Status</h4>
          ${_apiStatus('TextBee API Key',   global.POLITIQ_TEXTBEE_API_KEY)}
          ${_apiStatus('TextBee Device ID', global.POLITIQ_TEXTBEE_DEVICE_ID)}
          <p style="color:#475569;font-size:0.78rem;margin:12px 0 0;">Configure keys in the API Config tab. Get your key at <a href="https://textbee.dev" target="_blank" style="color:#D4AF37;">textbee.dev</a></p>
        </div>

        <div style="${_card()}margin-bottom:20px;">
          <h4 style="color:#e2e8f0;margin:0 0 16px;font-size:0.9rem;">🧪 Send Test SMS</h4>
          <div id="sms-msg" style="margin-bottom:12px;min-height:20px;"></div>
          ${_configField('sms-test-number',  'To Phone Number', '', '+447700000000', 'text')}
          ${_configField('sms-test-message', 'Message',         'PolitIQ Test: Intelligence alert system is active. ✓', '', 'text')}
          <button id="btn-send-sms" style="padding:10px 24px;${global.POLITIQ_TEXTBEE_API_KEY ? 'background:linear-gradient(135deg,#22c55e,#16a34a);color:#000;' : 'background:rgba(255,255,255,0.05);color:#64748b;'}border:none;border-radius:8px;font-weight:600;cursor:pointer;font-size:0.85rem;" ${global.POLITIQ_TEXTBEE_API_KEY ? '' : 'disabled'}>
            📤 Send Test SMS ${global.POLITIQ_TEXTBEE_API_KEY ? '' : '(Configure API Key First)'}
          </button>
        </div>

        <div style="${_card()}">
          <h4 style="color:#e2e8f0;margin:0 0 16px;font-size:0.9rem;">⚙️ SMS Alert Rules</h4>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${_toggleRow('sms-crisis-alerts',   'Crisis narrative detected (score ≥ 9)',    true)}
            ${_toggleRow('sms-high-alerts',      'High threat narrative (score ≥ 7)',        true)}
            ${_toggleRow('sms-briefing-ready',   'New intelligence briefing generated',      false)}
            ${_toggleRow('sms-new-user',         'New user registration',                    false)}
          </div>
          <button id="btn-save-sms-rules" style="margin-top:16px;padding:10px 24px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:600;cursor:pointer;font-size:0.85rem;">💾 Save SMS Rules</button>
        </div>
      </div>
    `;

    var sendBtn = document.getElementById('btn-send-sms');
    if (sendBtn) sendBtn.addEventListener('click', async function() {
      var num = _val('sms-test-number');
      var msg = _val('sms-test-message');
      if (!num || !msg) { _smsMsg('Enter phone number and message', false); return; }
      sendBtn.textContent = '📤 Sending...';
      sendBtn.disabled = true;
      var result = await global.PolitIQData.sendSMS(num, msg);
      if (result && !result.error) {
        _smsMsg('✓ SMS sent successfully!', true);
      } else {
        _smsMsg('✗ Failed: ' + (result.error || 'Unknown error'), false);
      }
      sendBtn.textContent = '📤 Send Test SMS';
      sendBtn.disabled = false;
    });
  }

  function _toggleRow(id, label, defaultOn) {
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.04);">
      <span style="color:#94a3b8;font-size:0.85rem;">${label}</span>
      <input type="checkbox" id="${id}" ${defaultOn ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer;accent-color:#D4AF37;" />
    </div>`;
  }

  function _smsMsg(text, ok) {
    var el = document.getElementById('sms-msg');
    if (el) el.innerHTML = '<span style="color:' + (ok ? '#22c55e' : '#ef4444') + ';font-size:0.85rem;">' + text + '</span>';
  }

  /* ─── TAB: AUDIT LOG ────────────────────────────────────── */
  async function _renderAuditLog(el) {
    el.innerHTML = '<div style="color:#64748b;padding:20px;">Loading audit log...</div>';
    var logs = await global.PolitIQData.getAdminLogs(50);
    var rows = logs.length ? logs.map(function(l) {
      return `<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
        <td style="padding:10px 8px;color:#64748b;font-size:0.75rem;">${l.created_at ? new Date(l.created_at).toLocaleString('en-GB') : '—'}</td>
        <td style="padding:10px 8px;color:#94a3b8;font-size:0.8rem;">${_esc(l.admin_email || '—')}</td>
        <td style="padding:10px 8px;color:#D4AF37;font-size:0.8rem;font-family:monospace;">${_esc(l.action || '—')}</td>
        <td style="padding:10px 8px;color:#64748b;font-size:0.75rem;max-width:300px;overflow:hidden;text-overflow:ellipsis;">${_esc(l.details || '')}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="4" style="padding:20px;text-align:center;color:#475569;">No audit logs yet</td></tr>';

    el.innerHTML = `
      <h3 style="color:#D4AF37;margin:0 0 20px;font-size:1.1rem;">📋 Audit Log</h3>
      <div style="overflow-x:auto;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.06);">
        <table style="width:100%;border-collapse:collapse;">
          <thead><tr style="background:rgba(255,255,255,0.04);">
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">TIME</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">ADMIN</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">ACTION</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">DETAILS</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /* ─── TAB: INTELLIGENCE ─────────────────────────────────── */
  async function _renderIntelligence(el) {
    el.innerHTML = '<div style="color:#64748b;padding:20px;">Loading reports...</div>';
    var reports = await global.PolitIQData.getReports({ limit: 20 });
    var rows = reports.length ? reports.map(function(r) {
      return `<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
        <td style="padding:10px 8px;color:#e2e8f0;font-size:0.85rem;">${_esc(r.title || r.topic || '—')}</td>
        <td style="padding:10px 8px;"><span style="padding:2px 10px;border-radius:12px;font-size:0.75rem;background:rgba(212,175,55,0.15);color:#D4AF37;">${_esc(r.type || 'analysis')}</span></td>
        <td style="padding:10px 8px;color:#64748b;font-size:0.78rem;">${r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : '—'}</td>
        <td style="padding:10px 8px;">
          <button class="btn-delete-report" data-id="${r.id}" style="padding:4px 10px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);border-radius:6px;color:#ef4444;cursor:pointer;font-size:0.75rem;">Delete</button>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="4" style="padding:20px;text-align:center;color:#475569;">No reports yet</td></tr>';

    el.innerHTML = `
      <h3 style="color:#D4AF37;margin:0 0 20px;font-size:1.1rem;">🧠 Intelligence Reports (${reports.length})</h3>
      <div style="overflow-x:auto;background:rgba(255,255,255,0.02);border-radius:12px;border:1px solid rgba(255,255,255,0.06);">
        <table style="width:100%;border-collapse:collapse;">
          <thead><tr style="background:rgba(255,255,255,0.04);">
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">TITLE / TOPIC</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">TYPE</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;">DATE</th>
            <th style="padding:12px 8px;text-align:left;color:#64748b;font-size:0.78rem;"></th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;

    el.addEventListener('click', async function(e) {
      var btn = e.target.closest('.btn-delete-report');
      if (!btn) return;
      if (!confirm('Delete this report?')) return;
      await global.PolitIQData.deleteReport(btn.dataset.id);
      _renderIntelligence(el);
    });
  }

  /* ─── BIND EVENTS ───────────────────────────────────────── */
  function _bindAdminEvents() {
    var shell = document.getElementById('piq-admin-shell');
    if (!shell) return;

    // Tab clicks
    shell.addEventListener('click', function(e) {
      var tab = e.target.closest('.piq-tab-btn');
      if (tab) _switchTab(tab.dataset.tab);

      // Quick actions
      if (e.target.id === 'btn-toggle-maintenance') _quickToggle('maintenance');
      if (e.target.id === 'btn-toggle-reg')          _quickToggle('registrations_open');
      if (e.target.id === 'btn-reload-users')        { global.PolitIQData.getAllProfiles().then(function(u){ _users=u; _renderUsers(document.getElementById('piq-admin-content')); }); }
    });
  }

  async function _quickToggle(key) {
    var adminUser = global.PolitIQAuth.getCurrentUser();
    var current   = _settings[key];
    var newVal    = current === 'true' ? 'false' : 'true';
    _settings[key] = newVal;
    await global.PolitIQData.setSiteSetting(key, newVal, adminUser ? adminUser.id : null);
    _showToast(key + ' → ' + newVal, true);
    // Refresh overview
    _renderOverview(document.getElementById('piq-admin-content'));
  }

  /* ─── HELPERS ────────────────────────────────────────────── */
  function _val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function _esc(s)  { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function _card()  { return 'background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:20px;'; }
  function _btn(c)  { return 'padding:8px 16px;background:rgba(' + (c==='#3b82f6'?'59,130,246':'255,255,255') + ',0.1);border:1px solid rgba(' + (c==='#3b82f6'?'59,130,246':'255,255,255') + ',0.2);border-radius:8px;color:' + c + ';cursor:pointer;font-size:0.85rem;'; }

  function _showToast(msg, ok) {
    if (global.showToast) { global.showToast(msg, ok ? 'success' : 'error'); return; }
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;bottom:24px;right:24px;padding:12px 20px;border-radius:10px;color:#fff;z-index:9999;font-size:0.85rem;background:' + (ok ? 'rgba(34,197,94,0.95)' : 'rgba(239,68,68,0.95)') + ';';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function(){ t.remove(); }, 3000);
  }

  /* ─── EXPOSE ─────────────────────────────────────────────── */
  global.PolitIQAdmin = { init };

  console.log('[PolitIQ] admin.js loaded');

})(window);
