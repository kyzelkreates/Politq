/**
 * PolitIQ — modules.js  v2
 * Feature modules: Intelligence Feed, Sentiment, Debate Prep,
 * Influence Map, Crisis Response, Briefings (with viewer), Watchlist, Alerts
 */

(function (global) {
  'use strict';

  /* ─── SHARED HELPERS ─────────────────────────────────────── */
  function _card()  { return 'background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:20px;'; }
  function _esc(s)  { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function _unesc(s){ var d=document.createElement('div'); d.innerHTML=s; return d.textContent; }
  function _toast(msg, ok) { if (global.showToast) global.showToast(msg, ok ? 'success' : 'error'); }
  function _timeAgo(ts) {
    if (!ts) return '—';
    var diff = Date.now() - new Date(ts).getTime();
    var m = Math.floor(diff/60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m/60);
    if (h < 24) return h + 'h ago';
    return Math.floor(h/24) + 'd ago';
  }
  function _spinner() {
    return `<div style="display:flex;align-items:center;gap:10px;padding:40px;justify-content:center;color:#64748b;font-size:0.85rem;">
      <div style="width:18px;height:18px;border:2px solid rgba(212,175,55,0.2);border-top-color:#D4AF37;border-radius:50%;animation:piq-spin 0.8s linear infinite;flex-shrink:0;"></div>Processing...
    </div><style>@keyframes piq-spin{to{transform:rotate(360deg);}}</style>`;
  }
  function _sidebar(active) {
    // Delegate to dashboard if loaded, otherwise build inline
    if (global.PolitIQDashboard && global.PolitIQDashboard.sidebar) {
      var isAdmin = global.PolitIQAuth && global.PolitIQAuth.isAdmin();
      return global.PolitIQDashboard.sidebar(active, isAdmin);
    }
    return _fallbackSidebar(active);
  }
  function _fallbackSidebar(active) {
    var items = [
      ['dashboard','🏠','Dashboard'],['intelligence','📡','Intelligence'],
      ['sentiment','📊','Sentiment'],['debate_prep','🎯','Debate Prep'],
      ['influence_map','🕸️','Influence'],['crisis','🚨','Crisis'],
      ['briefings','📋','Briefings'],['watchlist','👁️','Watchlist'],
      ['alerts','🔔','Alerts'],
    ];
    return `<div style="width:200px;min-height:100vh;background:rgba(255,255,255,0.015);border-right:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;flex-shrink:0;">
      <div style="padding:18px 16px;border-bottom:1px solid rgba(255,255,255,0.06);">
        <div style="display:flex;align-items:center;gap:9px;">
          <div style="width:30px;height:30px;background:linear-gradient(135deg,#D4AF37,#B8941F);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:1rem;">🏛️</div>
          <span style="font-size:0.95rem;font-weight:700;color:#D4AF37;">PolitIQ</span>
        </div>
      </div>
      <nav style="flex:1;padding:10px 8px;">
        ${items.map(function(i){
          var on = i[0]===active;
          return `<a data-screen="${i[0]}" style="display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:8px;margin-bottom:2px;cursor:pointer;text-decoration:none;transition:all 0.15s;color:${on?'#D4AF37':'#94a3b8'};background:${on?'rgba(212,175,55,0.1)':'transparent'};border:1px solid ${on?'rgba(212,175,55,0.25)':'transparent'};" onmouseover="if(true){this.style.background='rgba(255,255,255,0.04)';this.style.color='#e2e8f0';}" onmouseout="this.style.background='${on?'rgba(212,175,55,0.1)':'transparent'}';this.style.color='${on?'#D4AF37':'#94a3b8'}';">
            <span style="font-size:1rem;width:18px;text-align:center;">${i[1]}</span>
            <span style="font-size:0.82rem;">${i[2]}</span>
            ${on?'<div style="margin-left:auto;width:5px;height:5px;border-radius:50%;background:#D4AF37;"></div>':''}
          </a>`;
        }).join('')}
      </nav>
      <div style="padding:12px 8px;border-top:1px solid rgba(255,255,255,0.05);">
        <button id="btn-signout" style="width:100%;padding:8px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.12);border-radius:8px;color:#ef4444;cursor:pointer;font-size:0.78rem;">⏻ Sign Out</button>
      </div>
    </div>`;
  }

  function _pageWrap(screenId, title, icon, content) {
    return `<div style="min-height:100vh;background:#0a0a12;color:#e2e8f0;font-family:'Inter',sans-serif;display:flex;">
      ${_sidebar(screenId)}
      <div style="flex:1;overflow-y:auto;min-width:0;">
        <div style="background:rgba(255,255,255,0.02);border-bottom:1px solid rgba(255,255,255,0.06);padding:14px 28px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:10;backdrop-filter:blur(8px);">
          <span style="font-size:1.3rem;">${icon}</span>
          <h1 style="margin:0;font-size:1.1rem;font-weight:700;color:#e2e8f0;">${title}</h1>
          <a data-screen="dashboard" style="margin-left:auto;color:#64748b;font-size:0.78rem;cursor:pointer;text-decoration:none;padding:5px 12px;border:1px solid rgba(255,255,255,0.07);border-radius:7px;" onmouseover="this.style.borderColor='rgba(255,255,255,0.15)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.07)'">← Dashboard</a>
        </div>
        <div style="padding:24px 28px;">${content}</div>
      </div>
    </div>`;
  }

  /* ══════════════════════════════════════════════════════════
     1. LIVE INTELLIGENCE FEED
  ═══════════════════════════════════════════════════════════ */
  var IntelligenceUI = {
    _lastResults: [],

    async init() {
      var el = document.getElementById('screen-intelligence');
      if (!el) return;

      el.innerHTML = _pageWrap('intelligence', 'Live Intelligence Feed', '📡', `
        <div style="display:grid;grid-template-columns:260px 1fr;gap:20px;">

          <!-- Left: Search + Topics -->
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div style="${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 12px;font-size:0.9rem;">🔍 Search</h3>
              <input id="intel-query" value="" placeholder="Topic, person, policy..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;margin-bottom:8px;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'" />
              <div style="display:flex;gap:8px;">
                <button id="btn-intel-search" style="flex:1;padding:9px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:600;cursor:pointer;font-size:0.82rem;">Search</button>
                <button id="btn-intel-save-all" title="Save all article analyses" style="padding:9px 12px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:8px;color:#D4AF37;cursor:pointer;font-size:0.85rem;" onmouseover="this.style.background='rgba(212,175,55,0.14)'" onmouseout="this.style.background='rgba(212,175,55,0.08)'">💾</button>
              </div>
            </div>

            <div style="${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 10px;font-size:0.9rem;">⚡ Quick Topics</h3>
              <div style="display:flex;flex-direction:column;gap:5px;" id="intel-topics">
                ${['Prime Minister','UK Budget','NHS reform','Immigration','General election','Foreign policy','Energy crisis','Labour','Conservative','Scottish Independence','Ukraine conflict','AI regulation'].map(function(t){
                  return `<button class="quick-topic" data-topic="${_esc(t)}" style="padding:6px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#94a3b8;cursor:pointer;text-align:left;font-size:0.78rem;transition:all 0.15s;" onmouseover="this.style.borderColor='#D4AF37';this.style.color='#D4AF37'" onmouseout="this.style.borderColor='rgba(255,255,255,0.06)';this.style.color='#94a3b8'">${t}</button>`;
                }).join('')}
              </div>
            </div>

            <!-- Threat Summary (filled after search) -->
            <div id="intel-threat-summary" style="display:none;${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 10px;font-size:0.9rem;">🎯 Threat Summary</h3>
              <div id="intel-threat-content"></div>
            </div>
          </div>

          <!-- Right: Results -->
          <div>
            <div id="intel-loading" style="display:none;">${_spinner()}</div>
            <div id="intel-results">
              <div style="text-align:center;padding:60px 20px;color:#475569;">
                <div style="font-size:3rem;margin-bottom:12px;">📡</div>
                <div style="font-size:0.9rem;">Search a topic or click a quick topic to fetch live intelligence</div>
              </div>
            </div>
          </div>
        </div>
      `);

      // Enter key on input
      var input = document.getElementById('intel-query');
      if (input) input.addEventListener('keydown', function(e){ if(e.key==='Enter') IntelligenceUI._doSearch(); });

      el.addEventListener('click', function(e) {
        if (e.target.closest('#btn-intel-search')) IntelligenceUI._doSearch();

        var qt = e.target.closest('.quick-topic');
        if (qt) {
          var inp = document.getElementById('intel-query');
          if (inp) inp.value = qt.dataset.topic;
          IntelligenceUI._doSearch();
        }

        if (e.target.closest('#btn-intel-save-all')) IntelligenceUI._saveAll();

        var saveBtn = e.target.closest('.btn-save-article');
        if (saveBtn) IntelligenceUI._saveArticle(saveBtn);
      });
    },

    async _doSearch() {
      var query   = (document.getElementById('intel-query') || {}).value || '';
      query = query.trim() || 'UK politics';
      var loading = document.getElementById('intel-loading');
      var results = document.getElementById('intel-results');
      var tsEl    = document.getElementById('intel-threat-summary');

      if (loading) loading.style.display = 'block';
      if (results) results.innerHTML = '';
      if (tsEl)    tsEl.style.display = 'none';

      var data = await global.PIQ_IE.NewsFetcher.fetch(query, { limit: 20 });
      if (loading) loading.style.display = 'none';

      if (!data.articles || !data.articles.length) {
        if (results) results.innerHTML = `<div style="${_card()}text-align:center;padding:48px;color:#64748b;">
          <div style="font-size:2.5rem;margin-bottom:12px;">📭</div>
          <div style="font-size:0.9rem;margin-bottom:8px;">${_esc(data.error || 'No articles found for this query.')}</div>
          ${!global.POLITIQ_NEWSAPI_KEY ? '<a data-screen="admin" style="color:#D4AF37;cursor:pointer;font-size:0.82rem;">→ Configure a news API key in Admin Portal</a>' : ''}
        </div>`;
        return;
      }

      // Score each article and build threat summary
      IntelligenceUI._lastResults = data.articles;
      var allScores = [];
      var html = `<div style="font-size:0.75rem;color:#475569;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
        <span>${data.articles.length} articles via <strong style="color:#D4AF37;">${_esc(data.provider||'API')}</strong> — narratives auto-analyzed</span>
        <span>${new Date().toLocaleTimeString('en-GB')}</span>
      </div>`;
      html += '<div style="display:flex;flex-direction:column;gap:10px;">';

      data.articles.forEach(function(article, idx) {
        var text      = (article.title || '') + ' ' + (article.summary || '');
        var analysis  = global.PIQ_IE.NarrativeAnalyzer.analyze(text);
        var score     = global.PIQ_IE.SentimentEngine.score(text);
        var sentClass = global.PIQ_IE.SentimentEngine.classify(score);
        var phase     = global.PIQ_IE.MediaCycleTracker.estimatePhase(article.publishedAt);
        var urgency   = analysis ? global.PIQ_IE.NarrativeAnalyzer.classifyUrgency(analysis.threatScore) : null;

        if (analysis) allScores.push(analysis.threatScore);

        var articlePayload = JSON.stringify({
          title:  article.title,
          source: article.source,
          url:    article.url,
          threat: analysis ? analysis.threatScore : 0,
          category: analysis ? analysis.primaryCategory : 'general',
          sentiment: score,
          publishedAt: article.publishedAt
        }).replace(/"/g,'&quot;');

        html += `<div style="${_card()}transition:border-color 0.15s;" onmouseover="this.style.borderColor='rgba(212,175,55,0.15)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.06)'">
          <div style="display:flex;gap:12px;">
            ${article.imageUrl ? `<img src="${_esc(article.imageUrl)}" style="width:90px;height:64px;object-fit:cover;border-radius:7px;flex-shrink:0;" onerror="this.style.display='none'" loading="lazy" />` : ''}
            <div style="flex:1;min-width:0;">
              <!-- Tags -->
              <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px;">
                ${urgency ? `<span style="font-size:0.68rem;padding:2px 7px;border-radius:99px;background:${urgency.color}12;color:${urgency.color};border:1px solid ${urgency.color}28;">${urgency.level}</span>` : ''}
                <span style="font-size:0.68rem;padding:2px 7px;border-radius:99px;background:rgba(255,255,255,0.05);color:#94a3b8;">${_esc(phase)}</span>
                <span style="font-size:0.68rem;padding:2px 7px;border-radius:99px;background:${sentClass.color}12;color:${sentClass.color};">${sentClass.emoji} ${sentClass.label}</span>
                ${analysis ? `<span style="font-size:0.68rem;padding:2px 7px;border-radius:99px;background:rgba(212,175,55,0.08);color:#D4AF37;">${(analysis.primaryCategory||'general').toUpperCase()}</span>` : ''}
              </div>
              <!-- Headline -->
              <a href="${_esc(article.url||'#')}" target="_blank" rel="noopener" style="color:#e2e8f0;text-decoration:none;font-size:0.88rem;font-weight:600;line-height:1.4;display:block;margin-bottom:5px;" onmouseover="this.style.color='#D4AF37'" onmouseout="this.style.color='#e2e8f0'">${_esc(article.title||'')}</a>
              <!-- Summary -->
              <div style="color:#64748b;font-size:0.78rem;line-height:1.5;margin-bottom:7px;">${_esc((article.summary||'').substring(0,160))}${(article.summary||'').length>160?'…':''}</div>
              <!-- Footer -->
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <span style="color:#475569;font-size:0.72rem;">${_esc(article.source||'')}${article.publishedAt?' · '+new Date(article.publishedAt).toLocaleDateString('en-GB'):''}</span>
                <div style="display:flex;gap:6px;">
                  ${analysis && analysis.counterStrategies && analysis.counterStrategies[0] ? `<span style="font-size:0.68rem;color:#64748b;padding:2px 7px;background:rgba(255,255,255,0.03);border-radius:5px;">💡 ${analysis.counterStrategies[0].replace(/_/g,' ')}</span>` : ''}
                  <button class="btn-save-article" data-payload="${articlePayload}" style="font-size:0.72rem;padding:3px 10px;background:rgba(212,175,55,0.07);border:1px solid rgba(212,175,55,0.15);border-radius:6px;color:#D4AF37;cursor:pointer;" onmouseover="this.style.background='rgba(212,175,55,0.15)'" onmouseout="this.style.background='rgba(212,175,55,0.07)'">💾 Save</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;
      });

      html += '</div>';
      if (results) results.innerHTML = html;

      // Populate threat summary panel
      if (allScores.length && tsEl) {
        var avgScore = Math.round(allScores.reduce(function(a,b){return a+b;},0) / allScores.length);
        var maxScore = Math.max.apply(null, allScores);
        var highCount = allScores.filter(function(s){return s>=7;}).length;
        var urgAvg = global.PIQ_IE.NarrativeAnalyzer.classifyUrgency(avgScore);
        var urgMax = global.PIQ_IE.NarrativeAnalyzer.classifyUrgency(maxScore);
        document.getElementById('intel-threat-content').innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:${urgAvg.color}10;border:1px solid ${urgAvg.color}20;border-radius:7px;">
              <span style="font-size:0.78rem;color:#94a3b8;">Avg Threat</span>
              <span style="font-size:0.8rem;font-weight:700;color:${urgAvg.color};">${avgScore}/10</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:${urgMax.color}10;border:1px solid ${urgMax.color}20;border-radius:7px;">
              <span style="font-size:0.78rem;color:#94a3b8;">Peak Threat</span>
              <span style="font-size:0.8rem;font-weight:700;color:${urgMax.color};">${maxScore}/10</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:7px;">
              <span style="font-size:0.78rem;color:#94a3b8;">High-Risk Articles</span>
              <span style="font-size:0.8rem;font-weight:700;color:#ef4444;">${highCount}</span>
            </div>
          </div>`;
        tsEl.style.display = 'block';
      }
    },

    async _saveArticle(btn) {
      var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      if (!user) { _toast('Sign in to save', false); return; }
      var data = JSON.parse(btn.dataset.payload.replace(/&quot;/g, '"') || '{}');
      btn.textContent = '...';
      btn.disabled = true;
      await global.PolitIQData.saveAnalysis(user.id, {
        title:   data.title || 'Article',
        topic:   data.category || 'intelligence',
        type:    'analysis',
        content: data
      });
      btn.textContent = '✓';
      btn.style.color = '#22c55e';
      btn.style.borderColor = 'rgba(34,197,94,0.3)';
      btn.style.background = 'rgba(34,197,94,0.08)';
    },

    async _saveAll() {
      var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      if (!user) { _toast('Sign in to save', false); return; }
      if (!IntelligenceUI._lastResults.length) { _toast('Run a search first', false); return; }
      _toast('Saving ' + IntelligenceUI._lastResults.length + ' articles...', true);
      for (var a of IntelligenceUI._lastResults) {
        await global.PolitIQData.saveAnalysis(user.id, {
          title: a.title, topic: 'intelligence', type: 'analysis',
          content: { title: a.title, url: a.url, source: a.source, publishedAt: a.publishedAt, summary: a.summary }
        });
      }
      _toast('Saved all articles to briefings ✓', true);
    }
  };

  /* ══════════════════════════════════════════════════════════
     2. SENTIMENT ANALYSIS
  ═══════════════════════════════════════════════════════════ */
  var SentimentUI = {
    init() {
      var el = document.getElementById('screen-sentiment');
      if (!el) return;
      el.innerHTML = _pageWrap('sentiment', 'Sentiment Analysis', '📊', `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start;">

          <!-- Input Panel -->
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div style="${_card()}">
              <h3 style="color:#D4AF37;margin:0 0 10px;font-size:0.9rem;">📝 Texts to Analyze</h3>
              <p style="color:#475569;font-size:0.78rem;margin:0 0 12px;line-height:1.5;">Add up to 5 texts — headlines, statements, speeches — to compare sentiment. Each text is independently scored then averaged.</p>
              <div id="sentiment-inputs" style="display:flex;flex-direction:column;gap:8px;">
                ${[1,2,3].map(function(i){
                  return `<div style="position:relative;">
                    <label style="display:block;color:#475569;font-size:0.7rem;margin-bottom:3px;">Text ${i}</label>
                    <input class="sent-inp" type="text" placeholder="Paste headline, quote, or statement..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;color:#e2e8f0;font-size:0.82rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.07)'" />
                  </div>`;
                }).join('')}
              </div>
              <div style="display:flex;gap:8px;margin-top:12px;">
                <button id="btn-add-sent-row" style="padding:7px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#94a3b8;cursor:pointer;font-size:0.78rem;">+ Add Text</button>
                <button id="btn-clear-sent" style="padding:7px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#94a3b8;cursor:pointer;font-size:0.78rem;">Clear All</button>
              </div>
            </div>

            <div style="display:flex;gap:10px;">
              <button id="btn-analyze-sent" style="flex:1;padding:11px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;font-size:0.88rem;">📊 Analyze Sentiment</button>
              <button id="btn-ai-sentiment" style="padding:11px 16px;background:rgba(139,92,246,0.1);border:1px solid rgba(139,92,246,0.25);border-radius:8px;color:#a78bfa;cursor:pointer;font-size:0.85rem;" title="AI deep analysis (requires OpenAI)">🤖 AI</button>
            </div>
          </div>

          <!-- Results Panel -->
          <div id="sentiment-results">
            <div style="${_card()}text-align:center;padding:60px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">📊</div>
              <div>Enter texts and click Analyze Sentiment</div>
            </div>
          </div>
        </div>
      `);

      var inp = document.getElementById('sentiment-inputs');
      var addBtn = document.getElementById('btn-add-sent-row');
      var clearBtn = document.getElementById('btn-clear-sent');

      if (addBtn) addBtn.addEventListener('click', function() {
        var rows = inp.querySelectorAll('.sent-inp').length;
        if (rows >= 5) { _toast('Maximum 5 texts', false); return; }
        var div = document.createElement('div');
        div.innerHTML = `<div style="position:relative;">
          <label style="display:block;color:#475569;font-size:0.7rem;margin-bottom:3px;">Text ${rows+1}</label>
          <input class="sent-inp" type="text" placeholder="Paste headline, quote, or statement..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;color:#e2e8f0;font-size:0.82rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.07)'" />
        </div>`;
        inp.appendChild(div.firstElementChild);
      });

      if (clearBtn) clearBtn.addEventListener('click', function() {
        inp.querySelectorAll('.sent-inp').forEach(function(i){ i.value=''; });
        document.getElementById('sentiment-results').innerHTML = `<div style="${_card()}text-align:center;padding:60px 20px;color:#475569;"><div style="font-size:3rem;margin-bottom:12px;">📊</div><div>Cleared.</div></div>`;
      });

      document.getElementById('btn-analyze-sent').addEventListener('click', SentimentUI._doAnalyze);
      document.getElementById('btn-ai-sentiment').addEventListener('click', SentimentUI._doAI);
    },

    _doAnalyze() {
      var texts = Array.from(document.querySelectorAll('.sent-inp')).map(function(i){return i.value.trim();}).filter(Boolean);
      if (!texts.length) { _toast('Enter at least one text', false); return; }

      var analysis = global.PIQ_IE.SentimentEngine.analyzeMultiple(texts);
      var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      var resultsEl = document.getElementById('sentiment-results');
      var trendColor = analysis.trend === 'improving' ? '#22c55e' : analysis.trend === 'declining' ? '#ef4444' : '#94a3b8';

      resultsEl.innerHTML = `<div style="${_card()}">
        <!-- Overall -->
        <div style="text-align:center;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.06);">
          <div style="font-size:3.5rem;margin-bottom:6px;">${analysis.classification.emoji}</div>
          <div style="font-size:1.5rem;font-weight:800;color:${analysis.classification.color};">${analysis.classification.label}</div>
          <div style="color:#64748b;font-size:0.8rem;margin-top:6px;">Average score: <strong style="color:${analysis.classification.color};">${analysis.average}</strong> · Trend: <strong style="color:${trendColor};">${analysis.trend}</strong></div>
        </div>

        <!-- Individual bars -->
        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
          ${texts.map(function(t, i) {
            var sc  = global.PIQ_IE.SentimentEngine.score(t);
            var cl  = global.PIQ_IE.SentimentEngine.classify(sc);
            var pct = Math.abs(sc);
            return `<div style="padding:10px 12px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:8px;">
              <div style="font-size:0.8rem;color:#94a3b8;margin-bottom:7px;">"${_esc(t.length>80?t.substring(0,80)+'…':t)}"</div>
              <div style="display:flex;align-items:center;gap:10px;">
                <div style="flex:1;background:rgba(255,255,255,0.06);border-radius:99px;height:6px;overflow:hidden;">
                  <div style="width:${pct}%;height:100%;background:${cl.color};border-radius:99px;transition:width 0.5s ease;"></div>
                </div>
                <span style="color:${cl.color};font-size:0.78rem;font-weight:600;white-space:nowrap;">${cl.emoji} ${cl.label} (${sc})</span>
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Save -->
        <button id="btn-save-sentiment" style="width:100%;padding:9px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:8px;color:#D4AF37;cursor:pointer;font-size:0.82rem;" onmouseover="this.style.background='rgba(212,175,55,0.14)'" onmouseout="this.style.background='rgba(212,175,55,0.08)'">💾 Save Analysis to Briefings</button>
      </div>`;

      // Save binding
      document.getElementById('btn-save-sentiment').addEventListener('click', async function() {
        var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
        if (!u) { _toast('Sign in to save', false); return; }
        this.textContent = '💾 Saving...';
        this.disabled = true;
        await global.PolitIQData.saveAnalysis(u.id, {
          title:   'Sentiment Analysis — ' + new Date().toLocaleDateString('en-GB'),
          topic:   'sentiment',
          type:    'sentiment',
          content: { texts, analysis }
        });
        this.textContent = '✓ Saved to Briefings';
        this.style.color = '#22c55e';
        this.style.borderColor = 'rgba(34,197,94,0.3)';
        _toast('Sentiment analysis saved ✓', true);
      });
    },

    async _doAI() {
      var texts = Array.from(document.querySelectorAll('.sent-inp')).map(function(i){return i.value.trim();}).filter(Boolean);
      if (!texts.length) { _toast('Enter at least one text', false); return; }

      var resultsEl = document.getElementById('sentiment-results');
      resultsEl.innerHTML = `<div style="${_card()}">${_spinner()}</div>`;

      var res = await global.PIQ_IE.AIAnalyzer.analyze(
        'Political sentiment deep analysis for:\n\n' + texts.map(function(t,i){return (i+1)+'. '+t;}).join('\n') +
        '\n\nProvide: 1) Overall sentiment assessment 2) Emotional drivers 3) Public perception risk level 4) Demographic likely reactions 5) Specific messaging recommendations.',
        'You are a senior political sentiment analyst advising a campaign team.'
      );

      if (res.error) {
        resultsEl.innerHTML = `<div style="${_card()}"><div style="padding:12px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.15);border-radius:8px;color:#fca5a5;font-size:0.85rem;">${res.error.includes('not configured') ? '⚙️ OpenAI API key required — configure it in <a data-screen="admin" style="color:#D4AF37;cursor:pointer;">Admin Portal → API Config</a>' : '✗ ' + _esc(res.error)}</div></div>`;
      } else {
        var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
        resultsEl.innerHTML = `<div style="${_card()}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h3 style="color:#a78bfa;margin:0;font-size:0.9rem;">🤖 AI Sentiment Analysis</h3>
            <button id="btn-save-ai-sent" style="padding:5px 12px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.75rem;">💾 Save</button>
          </div>
          <div style="color:#cbd5e1;font-size:0.83rem;line-height:1.75;white-space:pre-wrap;">${_esc(res.text)}</div>
        </div>`;

        document.getElementById('btn-save-ai-sent').addEventListener('click', async function() {
          var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!u) { _toast('Sign in', false); return; }
          this.textContent = '...';
          await global.PolitIQData.saveAnalysis(u.id, {
            title: 'AI Sentiment Analysis — ' + new Date().toLocaleDateString('en-GB'),
            topic: 'sentiment', type: 'sentiment',
            content: { texts, aiAnalysis: res.text }
          });
          this.textContent = '✓ Saved';
          this.style.color = '#22c55e';
        });
      }
    }
  };

  /* ══════════════════════════════════════════════════════════
     3. DEBATE PREPARATION
  ═══════════════════════════════════════════════════════════ */
  var DebatePrep = {
    init() {
      var el = document.getElementById('screen-debate_prep');
      if (!el) return;
      el.innerHTML = _pageWrap('debate_prep', 'Debate Preparation', '🎯', `
        <div style="display:grid;grid-template-columns:360px 1fr;gap:20px;align-items:start;">
          <!-- Form -->
          <div style="${_card()}">
            <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.9rem;">🎯 Generate Debate Brief</h3>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">DEBATE TOPIC / MOTION</label>
                <input id="debate-topic" placeholder="e.g. NHS Funding Crisis, Immigration Policy, Net Zero" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">YOUR POSITION / STANCE</label>
                <textarea id="debate-position" placeholder="e.g. We must increase NHS budget by 15% this year and reform the appointment system" style="width:100%;height:80px;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;resize:vertical;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'"></textarea>
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">OPPONENT PROFILE <span style="color:#475569;">(optional)</span></label>
                <input id="debate-opponent" placeholder="e.g. Shadow Health Secretary, known for privatisation attacks" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">DEBATE FORMAT</label>
                <select id="debate-format" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;">
                  <option value="tv">TV Debate</option>
                  <option value="parliament">Parliamentary Debate</option>
                  <option value="hustings">Hustings</option>
                  <option value="press">Press Conference</option>
                  <option value="radio">Radio Interview</option>
                </select>
              </div>
              <button id="btn-gen-debate" style="padding:11px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;font-size:0.88rem;">Generate Debate Brief</button>
              <button id="btn-local-debate" style="padding:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;color:#64748b;cursor:pointer;font-size:0.82rem;" title="Local analysis without AI — instant">🛡️ Local Opposition Analysis</button>
            </div>
          </div>

          <!-- Output -->
          <div id="debate-output">
            <div style="${_card()}text-align:center;padding:60px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">🎯</div>
              <div>Fill the form and generate your debate brief</div>
            </div>
          </div>
        </div>
      `);

      document.getElementById('btn-gen-debate').addEventListener('click', DebatePrep._generateAI);
      document.getElementById('btn-local-debate').addEventListener('click', DebatePrep._generateLocal);
    },

    async _generateAI() {
      var topic    = (document.getElementById('debate-topic')    || {}).value || '';
      var position = (document.getElementById('debate-position') || {}).value || '';
      var opponent = (document.getElementById('debate-opponent') || {}).value || '';
      var format   = (document.getElementById('debate-format')   || {}).value || 'tv';
      var output   = document.getElementById('debate-output');

      if (!topic.trim() || !position.trim()) { _toast('Enter topic and position', false); return; }

      output.innerHTML = `<div style="${_card()}">${_spinner()}</div>`;

      var prompt = `Generate a comprehensive debate preparation brief.\n\nFORMAT: ${format} debate\nTOPIC: ${topic}\nPOSITION: ${position}${opponent ? '\nOPPONENT: ' + opponent : ''}\n\nInclude:\n1. KEY ARGUMENTS (3 strongest for your position with evidence)\n2. LIKELY ATTACKS (what opponent will say)\n3. REBUTTALS (response to each attack)\n4. MEMORABLE LINES (2-3 quotable moments)\n5. STATISTICS TO CITE\n6. WHAT TO AVOID\n7. OPENING STATEMENT (60 seconds)`;

      var res = await global.PIQ_IE.AIAnalyzer.analyze(prompt, 'You are a world-class debate coach who has prepared senior government ministers and presidential candidates.');

      if (res.error) {
        output.innerHTML = `<div style="${_card()}">
          <div style="padding:12px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.15);border-radius:8px;color:#fca5a5;font-size:0.85rem;margin-bottom:16px;">${res.error.includes('not configured') ? '⚙️ OpenAI not configured — <a data-screen="admin" style="color:#D4AF37;cursor:pointer;">configure in Admin Portal</a>. Showing local analysis below.' : '✗ ' + _esc(res.error)}</div>
        </div>`;
        DebatePrep._generateLocal();
      } else {
        output.innerHTML = `<div style="${_card()}">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;">
            <div>
              <h3 style="color:#D4AF37;margin:0 0 4px;font-size:0.95rem;">🎯 Debate Brief: ${_esc(topic)}</h3>
              <div style="color:#475569;font-size:0.72rem;">${_esc(format.toUpperCase())} · ${new Date().toLocaleString('en-GB')}</div>
            </div>
            <button id="btn-save-debate" style="padding:6px 14px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.75rem;">💾 Save Brief</button>
          </div>
          <div style="color:#cbd5e1;font-size:0.84rem;line-height:1.8;white-space:pre-wrap;">${_esc(res.text)}</div>
        </div>`;

        document.getElementById('btn-save-debate').addEventListener('click', async function() {
          var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!u) { _toast('Sign in to save', false); return; }
          this.textContent = '💾 Saving...'; this.disabled = true;
          await global.PolitIQData.saveAnalysis(u.id, {
            title: 'Debate Brief: ' + topic, topic: topic.toLowerCase(), type: 'debate',
            content: { topic, position, opponent, format, brief: res.text }
          });
          this.textContent = '✓ Saved'; this.style.color = '#22c55e';
          _toast('Debate brief saved ✓', true);
        });
      }
    },

    _generateLocal() {
      var topic    = (document.getElementById('debate-topic')    || {}).value || 'General';
      var position = (document.getElementById('debate-position') || {}).value || '';
      var output   = document.getElementById('debate-output');
      var combined = topic + ' ' + position;

      var opp = global.PIQ_IE.OppositionAnalyzer.analyze(combined);
      var brf = global.PIQ_IE.BriefingGenerator._talkingPoints(topic, global.PIQ_IE.NarrativeAnalyzer.analyze(combined));

      output.innerHTML = `<div style="${_card()}">
        <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.95rem;">🛡️ Local Opposition Analysis: ${_esc(topic)}</h3>

        ${opp && opp.attacks && opp.attacks.length ? `
        <div style="margin-bottom:18px;">
          <div style="font-size:0.72rem;color:#ef4444;font-weight:600;letter-spacing:0.05em;margin-bottom:8px;">⚔️ DETECTED ATTACK PATTERNS</div>
          ${opp.attacks.map(function(a) {
            var fw = (opp.responseFrameworks && opp.responseFrameworks[a.type]) || [];
            return `<div style="padding:12px;background:rgba(239,68,68,0.05);border:1px solid rgba(239,68,68,0.1);border-radius:8px;margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                <span style="color:#fca5a5;font-size:0.82rem;font-weight:600;">${a.type.replace(/_/g,' ').toUpperCase()}</span>
                <span style="color:#ef4444;font-size:0.78rem;">Severity: ${a.severity}/10</span>
              </div>
              ${fw.length ? `<div style="color:#94a3b8;font-size:0.78rem;">Response: ${fw.slice(0,2).join(' · ')}</div>` : ''}
            </div>`;
          }).join('')}
        </div>` : '<div style="color:#475569;font-size:0.82rem;margin-bottom:16px;">No specific attack patterns detected in this text. Use AI generation for comprehensive analysis.</div>'}

        <div>
          <div style="font-size:0.72rem;color:#D4AF37;font-weight:600;letter-spacing:0.05em;margin-bottom:8px;">✓ CORE TALKING POINTS</div>
          ${(brf||[]).map(function(p){ return `<div style="padding:8px 12px;background:rgba(34,197,94,0.04);border-left:2px solid #22c55e44;border-radius:0 6px 6px 0;margin-bottom:6px;color:#94a3b8;font-size:0.82rem;">"${_esc(p)}"</div>`; }).join('')}
        </div>
      </div>`;
    }
  };

  /* ══════════════════════════════════════════════════════════
     4. INFLUENCE MAPPING
  ═══════════════════════════════════════════════════════════ */
  var InfluenceUI = {
    init() {
      var el = document.getElementById('screen-influence_map');
      if (!el) return;
      el.innerHTML = _pageWrap('influence_map', 'Influence Mapping', '🕸️', `
        <div style="display:grid;grid-template-columns:360px 1fr;gap:20px;align-items:start;">
          <div style="${_card()}">
            <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.9rem;">🕸️ Map Influence Network</h3>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">POLITICAL TOPIC / ISSUE</label>
                <input id="infl-topic" placeholder="e.g. NHS privatisation, Immigration Reform" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">KEY STAKEHOLDERS <span style="color:#475569;">(comma-separated)</span></label>
                <textarea id="infl-stakeholders" placeholder="e.g. Cabinet ministers, BMA, think tanks, media editors, trade unions, lobbyists" style="width:100%;height:80px;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;resize:vertical;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'"></textarea>
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">ANALYSIS FOCUS</label>
                <select id="infl-focus" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;">
                  <option value="full">Full Network Map</option>
                  <option value="media">Media Amplifiers</option>
                  <option value="power">Power Brokers</option>
                  <option value="opposition">Opposition Nodes</option>
                  <option value="swing">Swing Influencers</option>
                </select>
              </div>
              <button id="btn-map-influence" style="padding:11px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;">Generate Influence Map</button>
            </div>
          </div>
          <div id="infl-output">
            <div style="${_card()}text-align:center;padding:60px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">🕸️</div>
              <div>Your influence network map will appear here</div>
            </div>
          </div>
        </div>
      `);

      document.getElementById('btn-map-influence').addEventListener('click', InfluenceUI._generate);
    },

    async _generate() {
      var topic  = (document.getElementById('infl-topic')        || {}).value || '';
      var stk    = (document.getElementById('infl-stakeholders') || {}).value || '';
      var focus  = (document.getElementById('infl-focus')        || {}).value || 'full';
      var output = document.getElementById('infl-output');
      if (!topic.trim()) { _toast('Enter a topic', false); return; }

      output.innerHTML = `<div style="${_card()}">${_spinner()}</div>`;

      var prompt = `Generate a detailed political influence network map for:\nTOPIC: ${topic}\nFOCUS: ${focus}\nSTAKEHOLDERS: ${stk || 'not specified'}\n\nProvide:\n1. POWER BROKERS (who has most influence)\n2. MEDIA AMPLIFIERS (key journalists, outlets, commentators)\n3. SWING INFLUENCERS (uncommitted but pivotal)\n4. OPPOSITION NODES (who will resist)\n5. ALLY NETWORK (natural supporters)\n6. ENGAGEMENT SEQUENCE (who to approach first and why)\n7. KEY RELATIONSHIPS to cultivate`;

      var res = await global.PIQ_IE.AIAnalyzer.analyze(prompt, 'You are an expert in political influence analysis, stakeholder mapping, and strategic communications.');

      if (res.error) {
        output.innerHTML = `<div style="${_card()}"><div style="color:#fca5a5;font-size:0.85rem;padding:12px;background:rgba(239,68,68,0.06);border-radius:8px;">${res.error.includes('not configured') ? '⚙️ OpenAI required — <a data-screen="admin" style="color:#D4AF37;cursor:pointer;">configure in Admin Portal</a>' : _esc(res.error)}</div></div>`;
      } else {
        output.innerHTML = `<div style="${_card()}">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;">
            <div>
              <h3 style="color:#D4AF37;margin:0 0 4px;font-size:0.95rem;">🕸️ Influence Map: ${_esc(topic)}</h3>
              <span style="font-size:0.72rem;color:#475569;">${_esc(focus)} analysis · ${new Date().toLocaleString('en-GB')}</span>
            </div>
            <button id="btn-save-infl" style="padding:6px 14px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.75rem;">💾 Save</button>
          </div>
          <div style="color:#cbd5e1;font-size:0.84rem;line-height:1.8;white-space:pre-wrap;">${_esc(res.text)}</div>
        </div>`;

        document.getElementById('btn-save-infl').addEventListener('click', async function() {
          var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!u) { _toast('Sign in', false); return; }
          this.textContent = '...'; this.disabled = true;
          await global.PolitIQData.saveAnalysis(u.id, {
            title: 'Influence Map: ' + topic, topic, type: 'influence',
            content: { topic, stakeholders: stk, focus, map: res.text }
          });
          this.textContent = '✓ Saved'; this.style.color = '#22c55e';
          _toast('Influence map saved ✓', true);
        });
      }
    }
  };

  /* ══════════════════════════════════════════════════════════
     5. CRISIS RESPONSE
  ═══════════════════════════════════════════════════════════ */
  var CrisisUI = {
    init() {
      var el = document.getElementById('screen-crisis');
      if (!el) return;
      el.innerHTML = _pageWrap('crisis', 'Crisis Response Generator', '🚨', `
        <div style="display:grid;grid-template-columns:360px 1fr;gap:20px;align-items:start;">
          <div style="${_card()}">
            <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.9rem;">🚨 Response Planner</h3>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">CRISIS TYPE</label>
                <select id="crisis-type" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;">
                  <option value="scandal">Political Scandal</option>
                  <option value="policy_failure">Policy Failure / U-Turn</option>
                  <option value="economic">Economic Crisis</option>
                  <option value="protest">Public Protest</option>
                </select>
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">CRISIS DETAILS</label>
                <textarea id="crisis-details" placeholder="Describe the specific situation, what happened, who is involved..." style="width:100%;height:100px;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;resize:vertical;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'"></textarea>
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:5px;">URGENCY LEVEL</label>
                <select id="crisis-urgency" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;">
                  <option value="breaking">🔴 Breaking — needs response now</option>
                  <option value="developing">🟠 Developing — within 2 hours</option>
                  <option value="monitor">🟡 Monitor — prepare response</option>
                </select>
              </div>
              <button id="btn-gen-crisis" style="padding:11px;background:linear-gradient(135deg,#ef4444,#dc2626);border:none;border-radius:8px;color:#fff;font-weight:700;cursor:pointer;">🚨 Generate Response Plan</button>
              <button id="btn-ai-crisis" style="padding:10px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.15);border-radius:8px;color:#ef4444;cursor:pointer;font-size:0.82rem;">🤖 AI Enhanced Plan</button>
            </div>
          </div>
          <div id="crisis-output">
            <div style="${_card()}text-align:center;padding:60px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">🚨</div>
              <div>Your crisis response plan will appear here</div>
            </div>
          </div>
        </div>
      `);

      document.getElementById('btn-gen-crisis').addEventListener('click', CrisisUI._generateLocal);
      document.getElementById('btn-ai-crisis').addEventListener('click', CrisisUI._generateAI);
    },

    _generateLocal() {
      var type    = (document.getElementById('crisis-type')    || {}).value || 'scandal';
      var details = (document.getElementById('crisis-details') || {}).value || '';
      var urgency = (document.getElementById('crisis-urgency') || {}).value || 'developing';
      var output  = document.getElementById('crisis-output');
      var plan    = global.PIQ_IE.CrisisResponder.generate(type, details);

      var urgencyColors = { breaking:'#ef4444', developing:'#f97316', monitor:'#eab308' };
      var urgColor = urgencyColors[urgency] || '#ef4444';

      output.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px;">
        <!-- Header card -->
        <div style="${_card()}border-left:3px solid ${urgColor};">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <span style="padding:4px 12px;background:${urgColor}15;border:1px solid ${urgColor}30;border-radius:99px;color:${urgColor};font-size:0.78rem;font-weight:700;">${type.replace(/_/g,' ').toUpperCase()}</span>
              <span style="margin-left:8px;font-size:0.75rem;color:#475569;">${new Date().toLocaleString('en-GB')}</span>
            </div>
            <button id="btn-save-crisis" style="padding:6px 14px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.75rem;">💾 Save Plan</button>
          </div>
          ${details ? `<div style="margin-top:10px;color:#94a3b8;font-size:0.82rem;padding:8px 12px;background:rgba(255,255,255,0.02);border-radius:6px;">${_esc(details)}</div>` : ''}
        </div>

        <!-- Timeline -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
          ${[['immediate','⚡','Immediate','#ef4444'],['short_term','📅','Short-term','#f97316'],['long_term','🎯','Long-term','#22c55e']].map(function(p) {
            var steps = plan.timeline[p[0]] || [];
            return `<div style="${_card()}border-top:2px solid ${p[3]}30;">
              <div style="color:${p[3]};font-size:0.82rem;font-weight:600;margin-bottom:10px;">${p[1]} ${p[2]}</div>
              ${steps.map(function(s){ return `<div style="display:flex;gap:7px;margin-bottom:7px;color:#94a3b8;font-size:0.78rem;line-height:1.4;"><span style="color:${p[3]};flex-shrink:0;font-size:0.8rem;">→</span>${_esc(s)}</div>`; }).join('')}
            </div>`;
          }).join('')}
        </div>

        <!-- Messages + Avoid -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="${_card()}">
            <div style="color:#22c55e;font-size:0.78rem;font-weight:600;margin-bottom:10px;">✓ KEY MESSAGES</div>
            ${plan.keyMessages.map(function(m){ return `<div style="padding:8px 10px;background:rgba(34,197,94,0.04);border-left:2px solid #22c55e44;border-radius:0 6px 6px 0;margin-bottom:6px;color:#94a3b8;font-size:0.8rem;line-height:1.4;">"${_esc(m)}"</div>`; }).join('')}
          </div>
          <div style="${_card()}">
            <div style="color:#ef4444;font-size:0.78rem;font-weight:600;margin-bottom:10px;">✗ AVOID THESE</div>
            ${plan.avoidList.map(function(a){ return `<div style="padding:8px 10px;background:rgba(239,68,68,0.04);border-left:2px solid #ef444444;border-radius:0 6px 6px 0;margin-bottom:6px;color:#94a3b8;font-size:0.8rem;line-height:1.4;">${_esc(a)}</div>`; }).join('')}
          </div>
        </div>
      </div>`;

      document.getElementById('btn-save-crisis').addEventListener('click', async function() {
        var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
        if (!u) { _toast('Sign in', false); return; }
        this.textContent = '...'; this.disabled = true;
        await global.PolitIQData.saveAnalysis(u.id, {
          title: 'Crisis Plan: ' + type.replace(/_/g,' '), topic: type, type: 'crisis',
          content: { type, details, urgency, plan }
        });
        this.textContent = '✓ Saved'; this.style.color = '#22c55e';
        _toast('Crisis plan saved ✓', true);
      });
    },

    async _generateAI() {
      var type    = (document.getElementById('crisis-type')    || {}).value || 'scandal';
      var details = (document.getElementById('crisis-details') || {}).value || '';
      var urgency = (document.getElementById('crisis-urgency') || {}).value || 'developing';
      var output  = document.getElementById('crisis-output');
      if (!details.trim()) { _toast('Describe the crisis first', false); return; }

      output.innerHTML = `<div style="${_card()}">${_spinner()}</div>`;

      var res = await global.PIQ_IE.AIAnalyzer.analyze(
        `Generate a detailed political crisis communications plan.\n\nCRISIS TYPE: ${type}\nURGENCY: ${urgency}\nSITUATION: ${details}\n\nProvide:\n1. IMMEDIATE ACTIONS (next 60 minutes)\n2. HOLDING STATEMENT (ready to release now)\n3. MEDIA STRATEGY\n4. KEY MESSAGES (3 core)\n5. WHAT NOT TO SAY OR DO\n6. TIMELINE (hourly for first 24h)\n7. THIRD-PARTY VALIDATORS to contact`,
        'You are a senior political crisis communications adviser who has managed major government crises.'
      );

      if (res.error) {
        CrisisUI._generateLocal();
      } else {
        output.innerHTML = `<div style="${_card()}">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;">
            <h3 style="color:#ef4444;margin:0;font-size:0.95rem;">🤖 AI Crisis Response Plan</h3>
            <button id="btn-save-ai-crisis" style="padding:6px 14px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.2);border-radius:7px;color:#D4AF37;cursor:pointer;font-size:0.75rem;">💾 Save</button>
          </div>
          <div style="color:#cbd5e1;font-size:0.84rem;line-height:1.8;white-space:pre-wrap;">${_esc(res.text)}</div>
        </div>`;
        document.getElementById('btn-save-ai-crisis').addEventListener('click', async function() {
          var u = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!u) { _toast('Sign in', false); return; }
          this.textContent = '...'; this.disabled = true;
          await global.PolitIQData.saveAnalysis(u.id, {
            title: 'AI Crisis Plan: ' + type, topic: type, type: 'crisis',
            content: { type, details, urgency, aiPlan: res.text }
          });
          this.textContent = '✓ Saved'; this.style.color = '#22c55e';
          _toast('AI crisis plan saved ✓', true);
        });
      }
    }
  };

  /* ══════════════════════════════════════════════════════════
     6. BRIEFINGS — with full viewer
  ═══════════════════════════════════════════════════════════ */
  var Briefings = {
    _all: [],

    async init() {
      var el = document.getElementById('screen-briefings');
      if (!el) return;

      var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      Briefings._all = user ? await global.PolitIQData.getSavedAnalyses(user.id) : [];
      Briefings._render(el, Briefings._all, null);
    },

    _render(el, analyses, openId) {
      var typeColors = { analysis:'#D4AF37', briefing:'#3b82f6', crisis:'#ef4444', debate:'#a78bfa', sentiment:'#22c55e', influence:'#f97316' };
      var typeIcons  = { analysis:'🧠', briefing:'📋', crisis:'🚨', debate:'🎯', sentiment:'📊', influence:'🕸️' };

      el.innerHTML = _pageWrap('briefings', 'Saved Briefings', '📋', `
        <div style="display:grid;grid-template-columns:300px 1fr;gap:20px;min-height:600px;">

          <!-- List -->
          <div>
            <div style="display:flex;gap:8px;margin-bottom:12px;">
              <input id="brf-search" placeholder="Search briefings..." style="flex:1;padding:8px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.82rem;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;" id="brf-type-filters">
              <button class="brf-filter active" data-type="all" style="padding:4px 10px;border-radius:99px;font-size:0.72rem;border:1px solid rgba(212,175,55,0.3);background:rgba(212,175,55,0.1);color:#D4AF37;cursor:pointer;">All</button>
              ${['analysis','briefing','crisis','debate','sentiment','influence'].map(function(t){
                return `<button class="brf-filter" data-type="${t}" style="padding:4px 10px;border-radius:99px;font-size:0.72rem;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03);color:#64748b;cursor:pointer;">${typeIcons[t]||'📄'} ${t}</button>`;
              }).join('')}
            </div>
            <div id="brf-list" style="display:flex;flex-direction:column;gap:6px;max-height:70vh;overflow-y:auto;padding-right:4px;">
              ${analyses.length ? analyses.map(function(a) {
                var color = typeColors[a.type] || '#94a3b8';
                var icon  = typeIcons[a.type]  || '📄';
                var active = a.id === openId;
                return `<div class="brf-item" data-id="${a.id}" style="padding:10px 12px;background:${active?'rgba(212,175,55,0.08)':'rgba(255,255,255,0.02)'};border:1px solid ${active?'rgba(212,175,55,0.25)':'rgba(255,255,255,0.05)'};border-radius:8px;cursor:pointer;transition:all 0.15s;" onmouseover="this.style.borderColor='rgba(212,175,55,0.2)'" onmouseout="this.style.borderColor='${active?'rgba(212,175,55,0.25)':'rgba(255,255,255,0.05)'}'">
                  <div style="display:flex;align-items:start;gap:8px;">
                    <span style="font-size:0.95rem;flex-shrink:0;">${icon}</span>
                    <div style="flex:1;min-width:0;">
                      <div style="color:#cbd5e1;font-size:0.8rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(a.title || a.topic || 'Analysis')}</div>
                      <div style="color:#475569;font-size:0.7rem;margin-top:2px;">${_timeAgo(a.created_at)}</div>
                    </div>
                    <span style="padding:2px 6px;border-radius:99px;font-size:0.65rem;background:${color}12;color:${color};border:1px solid ${color}20;white-space:nowrap;">${a.type||'—'}</span>
                  </div>
                </div>`;
              }).join('') : '<div style="text-align:center;padding:40px 10px;color:#475569;font-size:0.82rem;">No briefings yet.<br/>Save analyses from the other modules.</div>'}
            </div>
          </div>

          <!-- Viewer -->
          <div id="brf-viewer">
            ${openId ? '' : `<div style="${_card()}text-align:center;padding:80px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">📋</div>
              <div>${analyses.length ? 'Select a briefing from the list to view it' : 'No saved briefings yet — run analyses and save them'}</div>
            </div>`}
          </div>
        </div>
      `);

      // If opening a specific one, render it
      if (openId) {
        var target = analyses.find(function(a){ return a.id === openId; });
        if (target) Briefings._openBriefing(target);
      }

      // List click
      el.addEventListener('click', function(e) {
        var item = e.target.closest('.brf-item');
        if (item) {
          var id = item.dataset.id;
          var found = Briefings._all.find(function(a){ return a.id === id; });
          if (found) Briefings._openBriefing(found);
          // Highlight active
          el.querySelectorAll('.brf-item').forEach(function(i) {
            var on = i.dataset.id === id;
            i.style.background = on ? 'rgba(212,175,55,0.08)' : 'rgba(255,255,255,0.02)';
            i.style.borderColor = on ? 'rgba(212,175,55,0.25)' : 'rgba(255,255,255,0.05)';
          });
        }

        // Type filter
        var filter = e.target.closest('.brf-filter');
        if (filter) {
          el.querySelectorAll('.brf-filter').forEach(function(f){
            f.style.background = 'rgba(255,255,255,0.03)';
            f.style.borderColor = 'rgba(255,255,255,0.08)';
            f.style.color = '#64748b';
          });
          filter.style.background = 'rgba(212,175,55,0.1)';
          filter.style.borderColor = 'rgba(212,175,55,0.3)';
          filter.style.color = '#D4AF37';
          var typeFilter = filter.dataset.type;
          var filtered = typeFilter === 'all' ? Briefings._all : Briefings._all.filter(function(a){ return a.type === typeFilter; });
          var listEl = document.getElementById('brf-list');
          if (listEl) {
            listEl.innerHTML = filtered.length ? filtered.map(function(a) {
              var color = typeColors[a.type] || '#94a3b8';
              var icon  = typeIcons[a.type]  || '📄';
              return `<div class="brf-item" data-id="${a.id}" style="padding:10px 12px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:8px;cursor:pointer;transition:all 0.15s;">
                <div style="display:flex;align-items:start;gap:8px;">
                  <span>${icon}</span>
                  <div style="flex:1;min-width:0;">
                    <div style="color:#cbd5e1;font-size:0.8rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(a.title||a.topic||'Analysis')}</div>
                    <div style="color:#475569;font-size:0.7rem;">${_timeAgo(a.created_at)}</div>
                  </div>
                  <span style="padding:2px 6px;border-radius:99px;font-size:0.65rem;background:${color}12;color:${color};">${a.type}</span>
                </div>
              </div>`;
            }).join('') : '<div style="color:#475569;font-size:0.82rem;text-align:center;padding:30px;">No ' + typeFilter + ' briefings</div>';
          }
        }

        // Search
        var searchInp = document.getElementById('brf-search');
        if (e.target === searchInp) return;
      });

      // Search
      var searchInp = el.querySelector('#brf-search');
      if (searchInp) {
        searchInp.addEventListener('input', function() {
          var q = this.value.toLowerCase().trim();
          var listEl = document.getElementById('brf-list');
          var filtered = !q ? Briefings._all : Briefings._all.filter(function(a){
            return (a.title||'').toLowerCase().includes(q) || (a.topic||'').toLowerCase().includes(q) || (a.type||'').toLowerCase().includes(q);
          });
          if (listEl) listEl.innerHTML = filtered.length ? filtered.map(function(a) {
            var color = typeColors[a.type] || '#94a3b8';
            var icon  = typeIcons[a.type]  || '📄';
            return `<div class="brf-item" data-id="${a.id}" style="padding:10px 12px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:8px;cursor:pointer;transition:all 0.15s;">
              <div style="display:flex;align-items:start;gap:8px;">
                <span>${icon}</span>
                <div style="flex:1;min-width:0;">
                  <div style="color:#cbd5e1;font-size:0.8rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(a.title||a.topic||'Analysis')}</div>
                  <div style="color:#475569;font-size:0.7rem;">${_timeAgo(a.created_at)}</div>
                </div>
                <span style="padding:2px 6px;border-radius:99px;font-size:0.65rem;background:${color}12;color:${color};">${a.type}</span>
              </div>
            </div>`;
          }).join('') : '<div style="color:#475569;font-size:0.82rem;text-align:center;padding:30px;">No results for "' + _esc(q) + '"</div>';
        });
      }
    },

    _openBriefing(a) {
      var viewer = document.getElementById('brf-viewer');
      if (!viewer) return;
      var typeColors = { analysis:'#D4AF37', briefing:'#3b82f6', crisis:'#ef4444', debate:'#a78bfa', sentiment:'#22c55e', influence:'#f97316' };
      var color = typeColors[a.type] || '#94a3b8';
      var content = a.content || {};
      var text = content.aiAnalysis || content.brief || content.map || content.aiPlan || null;
      var created = a.created_at ? new Date(a.created_at).toLocaleString('en-GB') : '—';

      viewer.innerHTML = `<div style="${_card()}">
        <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
              <span style="padding:3px 10px;background:${color}12;border:1px solid ${color}25;border-radius:99px;color:${color};font-size:0.72rem;font-weight:600;">${a.type||'analysis'}</span>
              <span style="color:#475569;font-size:0.72rem;">${created}</span>
            </div>
            <h3 style="color:#e2e8f0;margin:0;font-size:1rem;">${_esc(a.title||a.topic||'Analysis')}</h3>
          </div>
          <button class="btn-delete-briefing" data-id="${a.id}" style="padding:5px 10px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.15);border-radius:7px;color:#ef4444;cursor:pointer;font-size:0.72rem;" onmouseover="this.style.background='rgba(239,68,68,0.12)'" onmouseout="this.style.background='rgba(239,68,68,0.06)'">🗑 Delete</button>
        </div>

        ${text ? `<div style="color:#cbd5e1;font-size:0.84rem;line-height:1.8;white-space:pre-wrap;">${_esc(text)}</div>` : _renderStructuredContent(content, a.type)}
      </div>`;

      // Delete
      var delBtn = viewer.querySelector('.btn-delete-briefing');
      if (delBtn) {
        delBtn.addEventListener('click', async function() {
          if (!confirm('Delete this briefing?')) return;
          var user = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!user) return;
          // Remove from cached list
          Briefings._all = Briefings._all.filter(function(x){ return x.id !== a.id; });
          // We don't have a delete API in data.js yet — just remove from view
          _toast('Briefing removed', true);
          viewer.innerHTML = `<div style="${_card()}text-align:center;padding:80px 20px;color:#475569;">Briefing removed.</div>`;
          // Refresh list
          var listEl = document.getElementById('brf-list');
          if (listEl && !Briefings._all.length) listEl.innerHTML = '<div style="text-align:center;padding:40px 10px;color:#475569;font-size:0.82rem;">No briefings.</div>';
        });
      }
    }
  };

  function _renderStructuredContent(content, type) {
    var html = '';
    var fields = Object.keys(content).filter(function(k){ return typeof content[k] === 'string' && content[k].length > 0; });
    if (!fields.length) {
      html = '<div style="color:#475569;font-size:0.82rem;">No content to display.</div>';
    } else {
      fields.forEach(function(k) {
        if (k === 'aiAnalysis' || k === 'brief' || k === 'map' || k === 'aiPlan') return;
        html += `<div style="margin-bottom:12px;"><div style="font-size:0.7rem;color:#475569;letter-spacing:0.05em;margin-bottom:4px;">${k.toUpperCase().replace(/_/g,' ')}</div><div style="color:#cbd5e1;font-size:0.84rem;">${_esc(String(content[k]).substring(0,500))}</div></div>`;
      });
    }
    return html;
  }

  /* ══════════════════════════════════════════════════════════
     7. WATCHLIST
  ═══════════════════════════════════════════════════════════ */
  var Watchlist = {
    async init() {
      var el = document.getElementById('screen-watchlist');
      if (!el) return;
      var user  = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      var items = user ? await global.PolitIQData.getWatchlist(user.id) : [];
      var typeColors = { politician:'#D4AF37', topic:'#3b82f6', party:'#a78bfa', journalist:'#22c55e', policy:'#f97316' };

      el.innerHTML = _pageWrap('watchlist', 'Watchlist', '👁️', `
        <div style="display:grid;grid-template-columns:300px 1fr;gap:20px;align-items:start;">

          <!-- Add Form -->
          <div style="${_card()}">
            <h3 style="color:#D4AF37;margin:0 0 14px;font-size:0.9rem;">➕ Add to Watchlist</h3>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:4px;">NAME / TOPIC / PERSON</label>
                <input id="wl-name" placeholder="e.g. Rishi Sunak" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:4px;">TYPE</label>
                <select id="wl-type" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;">
                  <option value="politician">👤 Politician</option>
                  <option value="topic">💬 Topic / Issue</option>
                  <option value="party">🏛️ Political Party</option>
                  <option value="journalist">📰 Journalist / Media</option>
                  <option value="policy">📜 Policy</option>
                </select>
              </div>
              <div>
                <label style="color:#94a3b8;font-size:0.75rem;display:block;margin-bottom:4px;">NOTES <span style="color:#475569;">(optional)</span></label>
                <input id="wl-notes" placeholder="Why you're tracking this..." style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.85rem;box-sizing:border-box;" onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.08)'" />
              </div>
              <button id="btn-add-wl" style="padding:10px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;">Add to Watchlist</button>
            </div>
          </div>

          <!-- List -->
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <h3 style="color:#D4AF37;margin:0;font-size:0.9rem;">👁️ Currently Watching (${items.length})</h3>
              <input id="wl-search" placeholder="Filter..." style="padding:6px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#e2e8f0;font-size:0.78rem;width:180px;" />
            </div>
            <div id="wl-list" style="display:flex;flex-direction:column;gap:8px;">
              ${items.length ? items.map(function(item) {
                var color = typeColors[item.type] || '#94a3b8';
                return `<div style="${_card()}display:flex;align-items:center;gap:12px;">
                  <span style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0;"></span>
                  <div style="flex:1;">
                    <div style="color:#e2e8f0;font-weight:500;font-size:0.88rem;">${_esc(item.name||'')}</div>
                    ${item.notes ? `<div style="color:#64748b;font-size:0.75rem;margin-top:2px;">${_esc(item.notes)}</div>` : ''}
                  </div>
                  <span style="padding:3px 10px;background:${color}12;border:1px solid ${color}25;border-radius:99px;color:${color};font-size:0.72rem;">${item.type||''}</span>
                  <span style="color:#475569;font-size:0.72rem;">${_timeAgo(item.created_at)}</span>
                  <button class="btn-rm-wl" data-id="${item.id}" style="padding:4px 10px;background:rgba(239,68,68,0.07);border:1px solid rgba(239,68,68,0.15);border-radius:6px;color:#ef4444;cursor:pointer;font-size:0.72rem;">Remove</button>
                  <button class="btn-scan-wl" data-name="${_esc(item.name)}" style="padding:4px 10px;background:rgba(212,175,55,0.07);border:1px solid rgba(212,175,55,0.15);border-radius:6px;color:#D4AF37;cursor:pointer;font-size:0.72rem;">📡 Scan</button>
                </div>`;
              }).join('') : '<div style="color:#475569;font-size:0.85rem;text-align:center;padding:48px 20px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;">Nothing in watchlist yet. Add topics, politicians, or policies to monitor.</div>'}
            </div>
          </div>
        </div>
      `);

      el.addEventListener('click', async function(e) {
        // Add
        if (e.target.id === 'btn-add-wl') {
          var user2 = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
          if (!user2) { _toast('Sign in to save', false); return; }
          var name  = (document.getElementById('wl-name')  || {}).value || '';
          var type  = (document.getElementById('wl-type')  || {}).value || 'topic';
          var notes = (document.getElementById('wl-notes') || {}).value || '';
          if (!name.trim()) { _toast('Enter a name', false); return; }
          e.target.textContent = 'Adding...';
          e.target.disabled = true;
          await global.PolitIQData.addToWatchlist(user2.id, { name: name.trim(), type, notes });
          _toast(name + ' added to watchlist ✓', true);
          Watchlist.init();
        }
        // Remove
        var rmBtn = e.target.closest('.btn-rm-wl');
        if (rmBtn) {
          await global.PolitIQData.removeFromWatchlist(rmBtn.dataset.id);
          _toast('Removed from watchlist', true);
          Watchlist.init();
        }
        // Scan — go to intelligence feed
        var scanBtn = e.target.closest('.btn-scan-wl');
        if (scanBtn) {
          if (global.showScreen) global.showScreen('intelligence');
          setTimeout(function() {
            var inp = document.getElementById('intel-query');
            if (inp) { inp.value = scanBtn.dataset.name; IntelligenceUI._doSearch(); }
          }, 200);
        }
      });
    }
  };

  /* ══════════════════════════════════════════════════════════
     8. ALERTS
  ═══════════════════════════════════════════════════════════ */
  var Alerts = {
    async init() {
      var el = document.getElementById('screen-alerts');
      if (!el) return;
      var user   = global.PolitIQAuth && global.PolitIQAuth.getCurrentUser();
      var alerts = user ? await global.PolitIQData.getAlerts(user.id) : [];

      var typeColors = { info:'#3b82f6', warning:'#f97316', critical:'#ef4444', sms:'#22c55e' };

      el.innerHTML = _pageWrap('alerts', 'Intelligence Alerts', '🔔', `
        <div style="max-width:800px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <div style="color:#64748b;font-size:0.82rem;">${alerts.length} unread alert${alerts.length!==1?'s':''}</div>
            <div style="display:flex;gap:8px;">
              ${alerts.length ? '<button id="btn-mark-all-read" style="padding:6px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:#94a3b8;cursor:pointer;font-size:0.78rem;">Mark all read</button>' : ''}
            </div>
          </div>

          <div id="alerts-list">
            ${alerts.length ? alerts.map(function(a) {
              var color = typeColors[a.type] || '#D4AF37';
              return `<div style="${_card()}margin-bottom:8px;border-left:3px solid ${color};">
                <div style="display:flex;justify-content:space-between;align-items:start;gap:12px;">
                  <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;">
                      <span style="padding:2px 8px;background:${color}12;border-radius:99px;color:${color};font-size:0.7rem;">${a.type||'info'}</span>
                      <span style="color:#475569;font-size:0.72rem;">${_timeAgo(a.created_at)}</span>
                    </div>
                    <div style="color:#e2e8f0;font-weight:500;font-size:0.88rem;margin-bottom:4px;">${_esc(a.title||'Alert')}</div>
                    ${a.message ? `<div style="color:#64748b;font-size:0.8rem;">${_esc(a.message)}</div>` : ''}
                  </div>
                  <button class="btn-alert-read" data-id="${a.id}" style="padding:5px 12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:7px;color:#64748b;cursor:pointer;font-size:0.75rem;white-space:nowrap;" onmouseover="this.style.borderColor='rgba(255,255,255,0.15)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.08)'">Dismiss</button>
                </div>
              </div>`;
            }).join('') : `<div style="${_card()}text-align:center;padding:80px 20px;color:#475569;">
              <div style="font-size:3rem;margin-bottom:12px;">🔔</div>
              <div>No alerts. All clear.</div>
            </div>`}
          </div>
        </div>
      `);

      el.addEventListener('click', async function(e) {
        var btn = e.target.closest('.btn-alert-read');
        if (btn) {
          await global.PolitIQData.markAlertRead(btn.dataset.id);
          var parent = btn.closest('.piq-alert-item') || btn.parentElement.parentElement.parentElement;
          parent.style.opacity = '0.4';
          setTimeout(function(){ Alerts.init(); }, 500);
        }
        if (e.target.id === 'btn-mark-all-read') {
          for (var a of alerts) await global.PolitIQData.markAlertRead(a.id);
          _toast('All alerts marked as read', true);
          Alerts.init();
        }
      });
    }
  };

  /* ─── EXPOSE ─────────────────────────────────────────────── */
  global.PolitIQIntelligenceUI = IntelligenceUI;
  global.PolitIQSentimentUI    = SentimentUI;
  global.PolitIQDebatePrep     = DebatePrep;
  global.PolitIQInfluence      = InfluenceUI;
  global.PolitIQCrisisUI       = CrisisUI;
  global.PolitIQBriefings      = Briefings;
  global.PolitIQWatchlist      = Watchlist;
  global.PolitIQAlerts         = Alerts;

  console.log('[PolitIQ] modules.js v2 loaded');

})(window);
