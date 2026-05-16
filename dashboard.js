/**
 * PolitIQ — dashboard.js  v2
 * Main analyst dashboard — live stats, quick scan, recent activity, module launcher.
 */

(function (global) {
  'use strict';

  /* ─── INIT ───────────────────────────────────────────────── */
  async function init() {
    var el = document.getElementById('screen-dashboard');
    if (!el) return;

    var profile = global.PolitIQAuth && global.PolitIQAuth.getCurrentProfile();
    var user    = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
    var name    = (profile && profile.display_name) || (user && user.email.split('@')[0]) || 'Analyst';
    var isAdmin = global.PolitIQAuth && global.PolitIQAuth.isAdmin();
    var plan    = (profile && profile.plan) || 'free';

    el.innerHTML = _buildShell(name, isAdmin, plan);
    _bindEvents(el);

    // Load real stats asynchronously
    _loadStats(user);
    _loadRecentActivity(user);
  }

  /* ─── SHELL ──────────────────────────────────────────────── */
  function _buildShell(name, isAdmin, plan) {
    return `
    <div style="min-height:100vh;background:#0a0a12;color:#e2e8f0;font-family:'Inter',sans-serif;display:flex;">

      ${_sidebar('dashboard', isAdmin)}

      <div style="flex:1;overflow-y:auto;min-width:0;">

        <!-- Top Bar -->
        <div style="background:rgba(255,255,255,0.02);border-bottom:1px solid rgba(255,255,255,0.06);padding:14px 28px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10;backdrop-filter:blur(8px);">
          <div>
            <div style="font-size:0.72rem;color:#64748b;letter-spacing:0.05em;">WELCOME BACK</div>
            <div style="font-size:1rem;font-weight:600;color:#e2e8f0;">${_esc(name)}
              <span style="margin-left:8px;padding:2px 8px;border-radius:99px;font-size:0.68rem;font-weight:600;background:${_planColor(plan)}22;color:${_planColor(plan)};border:1px solid ${_planColor(plan)}44;">${plan.toUpperCase()}</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span id="dash-alert-badge" style="display:none;background:rgba(239,68,68,0.15);color:#ef4444;border:1px solid rgba(239,68,68,0.3);padding:4px 12px;border-radius:20px;font-size:0.75rem;cursor:pointer;" data-screen="alerts"></span>
            <span style="color:#64748b;font-size:0.78rem;">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span>
            <button id="btn-signout" style="padding:6px 14px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.18);border-radius:8px;color:#ef4444;cursor:pointer;font-size:0.78rem;">Sign Out</button>
          </div>
        </div>

        <!-- Body -->
        <div style="padding:28px;max-width:1400px;">

          <!-- Stats Row -->
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:28px;">
            <div id="stat-reports"  class="dash-stat" data-screen="briefings"  style="${_statBase('#D4AF37')}">
              <div class="stat-icon">🧠</div><div class="stat-val" id="sv-reports">—</div><div class="stat-lbl">Saved Briefings</div>
            </div>
            <div id="stat-watchlist" class="dash-stat" data-screen="watchlist" style="${_statBase('#3b82f6')}">
              <div class="stat-icon">👁️</div><div class="stat-val" id="sv-watchlist">—</div><div class="stat-lbl">Watching</div>
            </div>
            <div id="stat-alerts"   class="dash-stat" data-screen="alerts"     style="${_statBase('#ef4444')}">
              <div class="stat-icon">⚠️</div><div class="stat-val" id="sv-alerts">—</div><div class="stat-lbl">Active Alerts</div>
            </div>
            <div id="stat-intel"    class="dash-stat" data-screen="intelligence" style="${_statBase('#22c55e')}">
              <div class="stat-icon">📡</div><div class="stat-val" id="sv-intel">LIVE</div><div class="stat-lbl">Intelligence Feed</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 380px;gap:20px;margin-bottom:20px;">

            <!-- Quick Scan -->
            <div style="${_card()}">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
                <h3 style="color:#D4AF37;margin:0;font-size:0.95rem;">⚡ Quick Intelligence Scan</h3>
                <span style="font-size:0.72rem;color:#475569;">Paste any political text for instant AI analysis</span>
              </div>
              <textarea id="quick-scan-input" placeholder="Paste a news article, speech, statement, tweet, or leaked document here..."
                style="width:100%;height:120px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;color:#e2e8f0;padding:12px;font-size:0.85rem;resize:vertical;box-sizing:border-box;font-family:inherit;line-height:1.5;"
                onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.07)'"></textarea>

              <!-- Sample texts -->
              <div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;">
                <span style="font-size:0.7rem;color:#475569;">Try:</span>
                ${['NHS waiting lists hit record high under current government policy',
                   'Prime Minister announces emergency immigration crackdown at border',
                   'Chancellor unveils £40bn growth package amid recession fears'].map(function(s){
                  return `<button class="sample-text" data-text="${_esc(s)}" style="font-size:0.7rem;padding:2px 8px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:99px;color:#64748b;cursor:pointer;transition:all 0.15s;" onmouseover="this.style.borderColor='#D4AF37';this.style.color='#D4AF37'" onmouseout="this.style.borderColor='rgba(255,255,255,0.07)';this.style.color='#64748b'">${s.substring(0,40)}...</button>`;
                }).join('')}
              </div>

              <div style="display:flex;gap:10px;margin-top:10px;">
                <button id="btn-quick-scan" style="padding:10px 22px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;font-size:0.85rem;transition:opacity 0.2s;">🔍 Analyze Now</button>
                <button id="btn-quick-clear" style="padding:10px 14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;color:#64748b;cursor:pointer;font-size:0.82rem;">Clear</button>
              </div>

              <!-- Results -->
              <div id="quick-scan-result" style="margin-top:16px;"></div>
            </div>

            <!-- Module Launcher -->
            <div style="${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.95rem;">🚀 Intelligence Modules</h3>
              <div style="display:flex;flex-direction:column;gap:7px;">
                ${[
                  ['intelligence', '📡', 'Live Intelligence Feed',  'Real-time news & narrative scoring'],
                  ['sentiment',    '📊', 'Sentiment Analysis',       'Multi-text sentiment tracking'],
                  ['debate_prep',  '🎯', 'Debate Preparation',       'AI briefs & rebuttal packs'],
                  ['influence_map','🕸️', 'Influence Mapping',        'Power networks & brokers'],
                  ['crisis',       '🚨', 'Crisis Response',          'Instant response plans'],
                  ['briefings',    '📋', 'Saved Briefings',          'Your saved analyses'],
                  ['watchlist',    '👁️', 'Watchlist',                'Track people & topics'],
                ].map(function(m) {
                  return `<a data-screen="${m[0]}" style="display:flex;align-items:center;gap:10px;padding:9px 12px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:8px;cursor:pointer;text-decoration:none;transition:all 0.18s;group:true;" onmouseover="this.style.background='rgba(212,175,55,0.06)';this.style.borderColor='rgba(212,175,55,0.2)';" onmouseout="this.style.background='rgba(255,255,255,0.02)';this.style.borderColor='rgba(255,255,255,0.05)';">
                    <span style="font-size:1.1rem;width:24px;text-align:center;">${m[1]}</span>
                    <div style="flex:1;">
                      <div style="color:#e2e8f0;font-size:0.83rem;font-weight:500;">${m[2]}</div>
                      <div style="color:#475569;font-size:0.72rem;">${m[3]}</div>
                    </div>
                    <span style="color:#475569;font-size:0.8rem;">→</span>
                  </a>`;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Bottom Row: Climate Meter + Recent Activity -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">

            <!-- Narrative Climate Meter -->
            <div style="${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.95rem;">🌡️ Narrative Climate Meter</h3>
              <div id="narrative-climate">
                <div style="text-align:center;padding:24px 0;color:#475569;font-size:0.85rem;">
                  Run a Quick Scan above to populate the climate meter
                </div>
              </div>
              <div id="narrative-detail" style="margin-top:12px;"></div>
            </div>

            <!-- Recent Activity -->
            <div style="${_card()}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                <h3 style="color:#D4AF37;margin:0;font-size:0.95rem;">🕐 Recent Activity</h3>
                <a data-screen="briefings" style="color:#64748b;font-size:0.75rem;cursor:pointer;text-decoration:none;">View all →</a>
              </div>
              <div id="recent-activity">
                <div style="text-align:center;padding:24px 0;color:#475569;font-size:0.85rem;">Loading...</div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>

    <style>
      .dash-stat { cursor:pointer; text-align:center; transition:transform 0.18s, border-color 0.18s; }
      .dash-stat:hover { transform:translateY(-2px); }
      .stat-icon { font-size:1.6rem; margin-bottom:6px; }
      .stat-val  { font-size:1.8rem; font-weight:800; }
      .stat-lbl  { font-size:0.73rem; color:#64748b; margin-top:4px; }
    </style>
    `;
  }

  /* ─── LOAD REAL STATS ────────────────────────────────────── */
  async function _loadStats(user) {
    if (!user || !global.PolitIQData) return;

    try {
      var [analyses, watchlist, alerts] = await Promise.all([
        global.PolitIQData.getSavedAnalyses(user.id),
        global.PolitIQData.getWatchlist(user.id),
        global.PolitIQData.getAlerts(user.id)
      ]);

      var svR = document.getElementById('sv-reports');
      var svW = document.getElementById('sv-watchlist');
      var svA = document.getElementById('sv-alerts');
      var badge = document.getElementById('dash-alert-badge');

      if (svR) svR.textContent = analyses.length;
      if (svW) svW.textContent = watchlist.length;
      if (svA) svA.textContent = alerts.length;

      if (badge && alerts.length > 0) {
        badge.style.display = 'inline-flex';
        badge.textContent = '🔔 ' + alerts.length + ' Alert' + (alerts.length > 1 ? 's' : '');
      }
    } catch(e) { console.warn('[dashboard] loadStats:', e.message); }
  }

  /* ─── LOAD RECENT ACTIVITY ───────────────────────────────── */
  async function _loadRecentActivity(user) {
    var el = document.getElementById('recent-activity');
    if (!el) return;

    if (!user || !global.PolitIQData) {
      el.innerHTML = '<div style="color:#475569;font-size:0.82rem;text-align:center;padding:20px;">Sign in to see activity</div>';
      return;
    }

    try {
      var analyses = await global.PolitIQData.getSavedAnalyses(user.id);

      if (!analyses || !analyses.length) {
        el.innerHTML = `<div style="text-align:center;padding:28px 0;color:#475569;font-size:0.82rem;">
          No saved analyses yet.<br/>
          <a data-screen="intelligence" style="color:#D4AF37;cursor:pointer;text-decoration:none;">Run your first scan →</a>
        </div>`;
        return;
      }

      // Show 5 most recent
      var recent = analyses.slice(0, 5);
      el.innerHTML = recent.map(function(a) {
        var typeColors = { analysis:'#D4AF37', briefing:'#3b82f6', crisis:'#ef4444', debate:'#a78bfa', sentiment:'#22c55e', influence:'#f97316' };
        var color = typeColors[a.type] || '#94a3b8';
        var ago   = _timeAgo(a.created_at);
        return `<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.04);">
          <div style="width:6px;height:6px;border-radius:50%;background:${color};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="color:#cbd5e1;font-size:0.82rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(a.title || a.topic || 'Analysis')}</div>
            <div style="color:#475569;font-size:0.72rem;">${_esc(a.type || 'analysis')} · ${ago}</div>
          </div>
          <span style="padding:2px 8px;border-radius:99px;font-size:0.68rem;background:${color}15;color:${color};border:1px solid ${color}25;white-space:nowrap;">${_esc(a.type || 'analysis')}</span>
        </div>`;
      }).join('') + `<div style="text-align:center;padding:10px 0 0;">
        <a data-screen="briefings" style="color:#D4AF37;font-size:0.78rem;cursor:pointer;text-decoration:none;">View all ${analyses.length} saved analyses →</a>
      </div>`;

    } catch(e) {
      el.innerHTML = '<div style="color:#475569;font-size:0.82rem;padding:10px;">Could not load activity.</div>';
    }
  }

  /* ─── EVENT BINDINGS ─────────────────────────────────────── */
  function _bindEvents(el) {
    // Quick scan
    el.addEventListener('click', async function(e) {
      // Sample text buttons
      var sample = e.target.closest('.sample-text');
      if (sample) {
        var inp = document.getElementById('quick-scan-input');
        if (inp) { inp.value = sample.dataset.text; inp.focus(); }
        return;
      }

      // Clear button
      if (e.target.id === 'btn-quick-clear') {
        var inp2 = document.getElementById('quick-scan-input');
        var res2 = document.getElementById('quick-scan-result');
        if (inp2) inp2.value = '';
        if (res2) res2.innerHTML = '';
        return;
      }
    });

    var scanBtn = document.getElementById('btn-quick-scan');
    if (scanBtn) {
      scanBtn.addEventListener('click', async function() {
        var text = (document.getElementById('quick-scan-input') || {}).value;
        if (!text || !text.trim()) return;
        text = text.trim();

        scanBtn.textContent = '⏳ Analyzing...';
        scanBtn.disabled = true;
        scanBtn.style.opacity = '0.7';

        var resultEl = document.getElementById('quick-scan-result');
        if (resultEl) resultEl.innerHTML = _loadingHTML();

        try {
          var analysis = await global.PIQ_IE.fullAnalysis(text, 'Quick Scan');
          var rendered = _renderQuickResult(analysis, text);
          if (resultEl) resultEl.innerHTML = rendered;
          _updateClimateMeter(analysis);
        } catch(e2) {
          if (resultEl) resultEl.innerHTML = `<div style="color:#ef4444;font-size:0.82rem;padding:8px 0;">Analysis failed: ${_esc(e2.message)}</div>`;
        }

        scanBtn.textContent = '🔍 Analyze Now';
        scanBtn.disabled = false;
        scanBtn.style.opacity = '1';
      });
    }

    // Save analysis button (delegated)
    el.addEventListener('click', async function(e) {
      var saveBtn = e.target.closest('.btn-save-scan');
      if (!saveBtn) return;
      var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      if (!user) { _toast('Sign in to save analyses', false); return; }

      var data = JSON.parse(saveBtn.dataset.payload || '{}');
      saveBtn.textContent = '💾 Saving...';
      saveBtn.disabled = true;

      await global.PolitIQData.saveAnalysis(user.id, {
        title:   data.title || 'Quick Scan',
        topic:   data.topic || 'Quick Scan',
        type:    'analysis',
        content: data
      });

      saveBtn.textContent = '✓ Saved';
      saveBtn.style.background = 'rgba(34,197,94,0.15)';
      saveBtn.style.color = '#22c55e';
      saveBtn.style.borderColor = 'rgba(34,197,94,0.3)';

      // Refresh activity + stats
      var u = global.PolitIQAuth.getCurrentUser();
      _loadStats(u);
      _loadRecentActivity(u);
    });
  }

  /* ─── RENDER QUICK RESULT ────────────────────────────────── */
  function _renderQuickResult(analysis, rawText) {
    var nd      = analysis.narrative;
    var sc      = analysis.sentClass;
    var opp     = analysis.opposition;
    var urgency = nd ? global.PIQ_IE.NarrativeAnalyzer.classifyUrgency(nd.threatScore) : null;

    var payload = JSON.stringify({
      title:   rawText ? rawText.substring(0, 60) + '...' : 'Quick Scan',
      topic:   nd ? nd.primaryCategory : 'general',
      threat:  nd ? nd.threatScore : 0,
      sentiment: analysis.sentiment
    }).replace(/"/g, '&quot;');

    var html = `<div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:14px;">`;

    // Badge row
    html += `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">`;
    if (urgency) {
      html += `<span style="padding:4px 12px;border-radius:99px;font-size:0.75rem;font-weight:700;background:${urgency.color}15;color:${urgency.color};border:1px solid ${urgency.color}33;">${urgency.level}</span>`;
    }
    if (nd && nd.primaryCategory) {
      html += `<span style="padding:4px 12px;border-radius:99px;font-size:0.75rem;background:rgba(212,175,55,0.1);color:#D4AF37;border:1px solid rgba(212,175,55,0.2);">${nd.primaryCategory.toUpperCase()}</span>`;
    }
    if (sc) {
      html += `<span style="padding:4px 12px;border-radius:99px;font-size:0.75rem;background:${sc.color}15;color:${sc.color};border:1px solid ${sc.color}33;">${sc.emoji} ${sc.label}</span>`;
    }
    if (nd && nd.dominantFraming) {
      html += `<span style="padding:4px 12px;border-radius:99px;font-size:0.75rem;background:rgba(255,255,255,0.04);color:#94a3b8;border:1px solid rgba(255,255,255,0.08);">Framing: ${nd.dominantFraming}</span>`;
    }
    html += `</div>`;

    // Threat meter
    if (nd) {
      var pct = (nd.threatScore / 10) * 100;
      html += `<div style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:5px;">
          <span style="font-size:0.75rem;color:#64748b;">Narrative Threat Score</span>
          <span style="font-size:0.75rem;font-weight:700;color:${urgency ? urgency.color : '#94a3b8'};">${nd.threatScore}/10</span>
        </div>
        <div style="background:rgba(255,255,255,0.06);border-radius:99px;height:6px;overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:${urgency ? urgency.color : '#94a3b8'};border-radius:99px;transition:width 0.5s ease;"></div>
        </div>
      </div>`;
    }

    // Keywords detected
    if (nd && nd.keywords && nd.keywords.length) {
      html += `<div style="margin-bottom:12px;">
        <div style="font-size:0.72rem;color:#475569;margin-bottom:5px;letter-spacing:0.05em;">DETECTED KEYWORDS</div>
        <div>${nd.keywords.slice(0,8).map(function(k){ return `<span style="display:inline-block;margin:2px;padding:2px 8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:99px;color:#94a3b8;font-size:0.72rem;">${_esc(k)}</span>`; }).join('')}</div>
      </div>`;
    }

    // Counter strategies
    if (nd && nd.counterStrategies && nd.counterStrategies.length) {
      html += `<div style="margin-bottom:12px;">
        <div style="font-size:0.72rem;color:#475569;margin-bottom:5px;letter-spacing:0.05em;">COUNTER-STRATEGIES</div>
        <div>${nd.counterStrategies.map(function(s){ return `<span style="display:inline-block;margin:2px;padding:2px 10px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.18);border-radius:99px;color:#D4AF37;font-size:0.72rem;">${s.replace(/_/g,' ')}</span>`; }).join('')}</div>
      </div>`;
    }

    // Opposition attacks
    if (opp && opp.attacks && opp.attacks.length) {
      html += `<div style="margin-bottom:12px;padding:10px 12px;background:rgba(239,68,68,0.05);border:1px solid rgba(239,68,68,0.12);border-radius:8px;">
        <div style="font-size:0.72rem;color:#ef4444;margin-bottom:5px;font-weight:600;">⚔️ ATTACK PATTERNS DETECTED</div>
        ${opp.attacks.slice(0,3).map(function(a){ return `<div style="font-size:0.78rem;color:#fca5a5;display:flex;justify-content:space-between;padding:2px 0;"><span>${a.type}</span><span style="color:#ef4444;">${a.severity}/10</span></div>`; }).join('')}
      </div>`;
    }

    // Action bar
    html += `<div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button class="btn-save-scan" data-payload="${payload}" style="padding:7px 14px;background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.78rem;transition:all 0.2s;">💾 Save Briefing</button>
      <button onclick="document.getElementById('screen-crisis') && window.showScreen && window.showScreen('crisis')" style="padding:7px 14px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.15);border-radius:7px;color:#ef4444;cursor:pointer;font-size:0.78rem;">🚨 Crisis Plan</button>
      <button onclick="document.getElementById('screen-debate_prep') && window.showScreen && window.showScreen('debate_prep')" style="padding:7px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#94a3b8;cursor:pointer;font-size:0.78rem;">🎯 Debate Prep</button>
      ${urgency && urgency.action ? `<span style="padding:7px 12px;font-size:0.72rem;color:#475569;">💡 ${_esc(urgency.action)}</span>` : ''}
    </div>`;

    html += `</div>`;
    return html;
  }

  /* ─── CLIMATE METER ──────────────────────────────────────── */
  function _updateClimateMeter(analysis) {
    var el = document.getElementById('narrative-climate');
    var detailEl = document.getElementById('narrative-detail');
    if (!el) return;

    var nd      = analysis.narrative;
    var score   = nd ? nd.threatScore : 0;
    var urgency = global.PIQ_IE.NarrativeAnalyzer.classifyUrgency(score);
    var pct     = (score / 10) * 100;

    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px;">
        <div style="flex:1;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:0.8rem;color:#94a3b8;font-weight:500;">Narrative Threat Index</span>
            <span style="font-size:0.85rem;font-weight:800;color:${urgency.color};">${score}/10</span>
          </div>
          <div style="background:rgba(255,255,255,0.06);border-radius:99px;height:10px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,${urgency.color}99,${urgency.color});border-radius:99px;transition:width 0.6s cubic-bezier(.4,0,.2,1);"></div>
          </div>
        </div>
        <div style="text-align:center;padding:10px 16px;background:${urgency.color}12;border:1px solid ${urgency.color}30;border-radius:10px;min-width:100px;">
          <div style="font-size:1.2rem;font-weight:800;color:${urgency.color};">${urgency.level}</div>
          <div style="font-size:0.68rem;color:${urgency.color}99;margin-top:2px;">${urgency.action}</div>
        </div>
      </div>
    `;

    // Category breakdown
    if (nd && nd.categories) {
      var cats = Object.entries(nd.categories).sort(function(a,b){ return b[1]-a[1]; }).slice(0,4);
      var maxVal = cats[0] ? cats[0][1] : 1;
      var catColors = { economy:'#3b82f6', security:'#ef4444', immigration:'#f97316', scandal:'#ef4444', healthcare:'#22c55e', election:'#D4AF37', environment:'#22c55e', technology:'#a78bfa' };

      if (cats.length && detailEl) {
        detailEl.innerHTML = `<div style="font-size:0.72rem;color:#475569;margin-bottom:8px;letter-spacing:0.05em;">ISSUE BREAKDOWN</div>`
          + cats.map(function(c) {
            var col = catColors[c[0]] || '#94a3b8';
            var barPct = (c[1] / maxVal) * 100;
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
              <div style="width:80px;font-size:0.75rem;color:#94a3b8;text-align:right;">${c[0]}</div>
              <div style="flex:1;background:rgba(255,255,255,0.05);border-radius:99px;height:5px;overflow:hidden;">
                <div style="width:${barPct}%;height:100%;background:${col};border-radius:99px;"></div>
              </div>
              <div style="width:24px;font-size:0.72rem;color:${col};text-align:right;">${c[1]}</div>
            </div>`;
          }).join('');
      }
    }
  }

  /* ─── SIDEBAR (shared, used by dashboard) ────────────────── */
  function _sidebar(activeScreen, isAdmin) {
    var items = [
      { screen: 'dashboard',    icon: '🏠', label: 'Dashboard' },
      { screen: 'intelligence', icon: '📡', label: 'Intelligence' },
      { screen: 'sentiment',    icon: '📊', label: 'Sentiment' },
      { screen: 'debate_prep',  icon: '🎯', label: 'Debate Prep' },
      { screen: 'influence_map',icon: '🕸️', label: 'Influence' },
      { screen: 'crisis',       icon: '🚨', label: 'Crisis' },
      { screen: 'briefings',    icon: '📋', label: 'Briefings' },
      { screen: 'watchlist',    icon: '👁️', label: 'Watchlist' },
      { screen: 'alerts',       icon: '🔔', label: 'Alerts' },
      { screen: 'settings',     icon: '⚙️', label: 'Settings' },
    ];
    if (isAdmin) items.push({ screen: 'admin', icon: '👑', label: 'Admin', highlight: true });

    return `<div style="width:200px;min-height:100vh;background:rgba(255,255,255,0.015);border-right:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;flex-shrink:0;">
      <!-- Logo -->
      <div style="padding:18px 16px;border-bottom:1px solid rgba(255,255,255,0.06);">
        <div style="display:flex;align-items:center;gap:9px;">
          <div style="width:30px;height:30px;background:linear-gradient(135deg,#D4AF37,#B8941F);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:1rem;">🏛️</div>
          <div>
            <div style="font-size:0.95rem;font-weight:700;color:#D4AF37;line-height:1;">PolitIQ</div>
            <div style="font-size:0.62rem;color:#475569;line-height:1;margin-top:2px;">Intelligence Platform</div>
          </div>
        </div>
      </div>
      <!-- Nav -->
      <nav style="flex:1;padding:10px 8px;overflow-y:auto;">
        ${items.map(function(item) {
          var isActive  = item.screen === activeScreen;
          var highlight = item.highlight;
          return `<a data-screen="${item.screen}"
            style="display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:8px;margin-bottom:2px;cursor:pointer;text-decoration:none;transition:all 0.15s;
              color:${isActive ? '#D4AF37' : highlight ? '#D4AF37' : '#94a3b8'};
              background:${isActive ? 'rgba(212,175,55,0.1)' : highlight ? 'rgba(212,175,55,0.06)' : 'transparent'};
              border:1px solid ${isActive ? 'rgba(212,175,55,0.25)' : highlight ? 'rgba(212,175,55,0.12)' : 'transparent'};"
            onmouseover="if(!this.classList.contains('nav-active')){this.style.background='rgba(255,255,255,0.04)';this.style.color='#e2e8f0';}"
            onmouseout="if(!this.classList.contains('nav-active')){this.style.background='${highlight ? 'rgba(212,175,55,0.06)' : 'transparent'}';this.style.color='${isActive ? '#D4AF37' : highlight ? '#D4AF37' : '#94a3b8'}';}">
            <span style="font-size:1rem;width:18px;text-align:center;">${item.icon}</span>
            <span style="font-size:0.82rem;font-weight:${isActive ? '600' : '400'};">${item.label}</span>
            ${isActive ? '<div style="margin-left:auto;width:5px;height:5px;border-radius:50%;background:#D4AF37;"></div>' : ''}
          </a>`;
        }).join('')}
      </nav>
      <!-- Footer -->
      <div style="padding:12px 8px;border-top:1px solid rgba(255,255,255,0.05);">
        <button id="btn-signout" style="width:100%;padding:8px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.12);border-radius:8px;color:#ef4444;cursor:pointer;font-size:0.78rem;display:flex;align-items:center;justify-content:center;gap:6px;" onmouseover="this.style.background='rgba(239,68,68,0.12)'" onmouseout="this.style.background='rgba(239,68,68,0.06)'">
          <span>⏻</span> Sign Out
        </button>
      </div>
    </div>`;
  }

  /* ─── HELPERS ────────────────────────────────────────────── */
  function _card()  { return 'background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:20px;'; }
  function _esc(s)  { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function _statBase(color) {
    return `background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:18px 12px;cursor:pointer;transition:all 0.18s;`;
  }
  function _planColor(plan) {
    return { free:'#64748b', premium:'#D4AF37', pro:'#3b82f6', enterprise:'#a78bfa' }[plan] || '#64748b';
  }
  function _loadingHTML() {
    return `<div style="display:flex;align-items:center;gap:10px;padding:12px 0;color:#64748b;font-size:0.85rem;">
      <div style="width:16px;height:16px;border:2px solid rgba(212,175,55,0.3);border-top-color:#D4AF37;border-radius:50%;animation:piq-spin 0.8s linear infinite;"></div>
      Analyzing narrative patterns...
    </div>
    <style>@keyframes piq-spin { to { transform:rotate(360deg); } }</style>`;
  }
  function _timeAgo(ts) {
    if (!ts) return '—';
    var diff = Date.now() - new Date(ts).getTime();
    var mins = Math.floor(diff / 60000);
    if (mins < 1)   return 'just now';
    if (mins < 60)  return mins + 'm ago';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24)   return hrs + 'h ago';
    return Math.floor(hrs / 24) + 'd ago';
  }
  function _toast(msg, ok) {
    if (global.showToast) global.showToast(msg, ok ? 'success' : 'error');
  }

  /* ─── EXPOSE sidebar so modules can reuse it ─────────────── */
  global.PolitIQDashboard = { init, sidebar: _sidebar };
  console.log('[PolitIQ] dashboard.js v2 loaded');

})(window);
