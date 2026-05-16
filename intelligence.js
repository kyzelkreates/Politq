/**
 * PolitIQ — intelligence.js
 * ============================================================
 * AI Intelligence Engine — Political Analysis Core
 *
 * MODULES:
 *  PIQ_IE.NarrativeAnalyzer    — track & score political narratives
 *  PIQ_IE.SentimentEngine      — public sentiment analysis
 *  PIQ_IE.MediaCycleTracker    — media cycle detection
 *  PIQ_IE.InfluenceMapper      — influence network mapping
 *  PIQ_IE.CrisisResponder      — crisis response plan generator
 *  PIQ_IE.DebatePrepper        — debate preparation AI
 *  PIQ_IE.OppositionAnalyzer   — opposition attack analysis
 *  PIQ_IE.ForecastEngine       — election & policy trend forecasting
 *  PIQ_IE.BriefingGenerator    — auto media briefing generator
 *
 * LOAD ORDER: After data.js, config.js
 * Exposes: window.PIQ_IE
 * ============================================================
 */

(function (global) {
  'use strict';

  /* ══════════════════════════════════════════════════════════
     SECTION 1 — NARRATIVE CLASSIFIER
     Keywords → narrative type + severity + recommendation
  ═══════════════════════════════════════════════════════════ */

  var NARRATIVE_MAP = {
    // ── ECONOMIC ─────────────────────────────────────────────
    'inflation':        { cat:'economy', weight:8, framing:'negative', counter:'growth_stats' },
    'recession':        { cat:'economy', weight:9, framing:'negative', counter:'resilience_frame' },
    'unemployment':     { cat:'economy', weight:8, framing:'negative', counter:'job_creation' },
    'cost of living':   { cat:'economy', weight:9, framing:'negative', counter:'support_packages' },
    'tax cuts':         { cat:'economy', weight:7, framing:'positive', counter:null },
    'spending':         { cat:'economy', weight:6, framing:'mixed',    counter:'investment_frame' },
    'debt':             { cat:'economy', weight:8, framing:'negative', counter:'growth_trajectory' },
    'growth':           { cat:'economy', weight:7, framing:'positive', counter:null },

    // ── SECURITY & DEFENCE ───────────────────────────────────
    'terrorism':        { cat:'security', weight:10, framing:'crisis',   counter:'strong_response' },
    'border':           { cat:'security', weight:8,  framing:'negative', counter:'enforcement_record' },
    'crime':            { cat:'security', weight:8,  framing:'negative', counter:'policing_investment' },
    'defence':          { cat:'security', weight:7,  framing:'mixed',    counter:null },
    'nato':             { cat:'security', weight:7,  framing:'positive', counter:null },
    'war':              { cat:'security', weight:9,  framing:'crisis',   counter:'diplomatic_effort' },
    'sanctions':        { cat:'security', weight:7,  framing:'mixed',    counter:null },

    // ── IMMIGRATION ───────────────────────────────────────────
    'immigration':      { cat:'immigration', weight:9,  framing:'contested', counter:'policy_record' },
    'asylum':           { cat:'immigration', weight:8,  framing:'contested', counter:'processing_times' },
    'deportation':      { cat:'immigration', weight:8,  framing:'negative',  counter:'rule_of_law' },
    'migrants':         { cat:'immigration', weight:8,  framing:'contested', counter:'integration_data' },
    'border control':   { cat:'immigration', weight:9,  framing:'negative',  counter:'enforcement_stats' },

    // ── HEALTHCARE ────────────────────────────────────────────
    'nhs':              { cat:'healthcare', weight:9,  framing:'negative', counter:'investment_record' },
    'hospital':         { cat:'healthcare', weight:8,  framing:'mixed',    counter:'capacity_stats' },
    'waiting list':     { cat:'healthcare', weight:9,  framing:'negative', counter:'reform_plan' },
    'mental health':    { cat:'healthcare', weight:7,  framing:'negative', counter:'funding_commitment' },
    'pandemic':         { cat:'healthcare', weight:9,  framing:'crisis',   counter:'preparedness' },
    'vaccine':          { cat:'healthcare', weight:7,  framing:'mixed',    counter:'safety_data' },

    // ── SCANDAL / CORRUPTION ─────────────────────────────────
    'scandal':          { cat:'scandal', weight:10, framing:'crisis',   counter:'accountability_frame' },
    'corruption':       { cat:'scandal', weight:10, framing:'crisis',   counter:'reform_narrative' },
    'bribery':          { cat:'scandal', weight:10, framing:'crisis',   counter:'zero_tolerance' },
    'cover-up':         { cat:'scandal', weight:10, framing:'crisis',   counter:'transparency_pledge' },
    'resignation':      { cat:'scandal', weight:9,  framing:'negative', counter:'stability_message' },
    'investigation':    { cat:'scandal', weight:8,  framing:'negative', counter:'cooperation_narrative' },
    'leaked':           { cat:'scandal', weight:9,  framing:'crisis',   counter:'context_provision' },

    // ── ELECTION / DEMOCRACY ─────────────────────────────────
    'election':         { cat:'election', weight:8,  framing:'positive', counter:null },
    'polling':          { cat:'election', weight:7,  framing:'mixed',    counter:'ground_game' },
    'vote':             { cat:'election', weight:7,  framing:'positive', counter:null },
    'fraud':            { cat:'election', weight:10, framing:'crisis',   counter:'audit_integrity' },
    'campaign':         { cat:'election', weight:6,  framing:'positive', counter:null },
    'manifesto':        { cat:'election', weight:7,  framing:'positive', counter:null },

    // ── ENVIRONMENT ───────────────────────────────────────────
    'climate':          { cat:'environment', weight:8, framing:'negative', counter:'green_investment' },
    'net zero':         { cat:'environment', weight:7, framing:'mixed',    counter:'transition_plan' },
    'pollution':        { cat:'environment', weight:8, framing:'negative', counter:'clean_targets' },
    'energy':           { cat:'environment', weight:8, framing:'mixed',    counter:'independence_strategy' },
    'renewable':        { cat:'environment', weight:6, framing:'positive', counter:null },

    // ── TECHNOLOGY & AI ───────────────────────────────────────
    'ai regulation':    { cat:'technology', weight:7, framing:'mixed',    counter:'innovation_balance' },
    'data privacy':     { cat:'technology', weight:7, framing:'negative', counter:'protection_framework' },
    'surveillance':     { cat:'technology', weight:8, framing:'negative', counter:'oversight_measures' },
    'cyberattack':      { cat:'technology', weight:9, framing:'crisis',   counter:'resilience_investment' },
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 2 — NARRATIVE ANALYZER
  ═══════════════════════════════════════════════════════════ */

  var NarrativeAnalyzer = {

    analyze: function(text) {
      if (!text) return null;
      var lower = text.toLowerCase();
      var matches = [];
      var totalWeight = 0;
      var categories = {};

      Object.keys(NARRATIVE_MAP).forEach(function(kw) {
        if (lower.includes(kw)) {
          var entry = NARRATIVE_MAP[kw];
          matches.push({ keyword: kw, ...entry });
          totalWeight += entry.weight;
          categories[entry.cat] = (categories[entry.cat] || 0) + entry.weight;
        }
      });

      if (!matches.length) return null;

      // Primary category
      var primaryCat = Object.keys(categories).sort(function(a,b){ return categories[b]-categories[a]; })[0];

      // Threat score (0-10)
      var threatScore = Math.min(10, Math.round(totalWeight / Math.max(matches.length, 1)));

      // Dominant framing
      var framings = {};
      matches.forEach(function(m) { framings[m.framing] = (framings[m.framing] || 0) + 1; });
      var dominantFraming = Object.keys(framings).sort(function(a,b){ return framings[b]-framings[a]; })[0];

      // Counter-narrative recommendations
      var counters = matches.filter(function(m){ return m.counter; }).map(function(m){ return m.counter; });
      var uniqueCounters = [...new Set(counters)];

      return {
        primaryCategory:   primaryCat,
        keywords:          matches.map(function(m){ return m.keyword; }),
        threatScore,
        dominantFraming,
        categories,
        counterStrategies: uniqueCounters,
        matchCount:        matches.length
      };
    },

    classifyUrgency: function(score) {
      if (score >= 9)  return { level: 'CRITICAL', color: '#ef4444', action: 'Immediate response required' };
      if (score >= 7)  return { level: 'HIGH',     color: '#f97316', action: 'Respond within 2 hours' };
      if (score >= 5)  return { level: 'MEDIUM',   color: '#eab308', action: 'Monitor and prepare response' };
      if (score >= 3)  return { level: 'LOW',      color: '#22c55e', action: 'Note and track' };
      return              { level: 'INFO',     color: '#3b82f6', action: 'Informational' };
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 3 — SENTIMENT ENGINE
  ═══════════════════════════════════════════════════════════ */

  var POSITIVE_WORDS = ['strong','successful','growth','improved','achieved','investment',
    'record','historic','win','victory','popular','support','united','progress','committed',
    'delivered','rising','confident','trusted','experienced'];

  var NEGATIVE_WORDS = ['failed','crisis','disaster','weak','broken','corrupt','scandal',
    'dropped','falling','lost','resign','emergency','attack','blamed','questioned',
    'troubled','declining','abandoned','betrayed','incompetent'];

  var SentimentEngine = {

    score: function(text) {
      if (!text) return 0;
      var words = text.toLowerCase().split(/\W+/);
      var pos = 0, neg = 0;
      words.forEach(function(w) {
        if (POSITIVE_WORDS.includes(w)) pos++;
        if (NEGATIVE_WORDS.includes(w)) neg++;
      });
      var total = pos + neg;
      if (!total) return 0;
      return Math.round(((pos - neg) / total) * 100);
    },

    classify: function(score) {
      if (score >  60) return { label: 'Very Positive', emoji: '🟢', color: '#22c55e' };
      if (score >  20) return { label: 'Positive',      emoji: '🟩', color: '#86efac' };
      if (score > -20) return { label: 'Neutral',       emoji: '⬜', color: '#94a3b8' };
      if (score > -60) return { label: 'Negative',      emoji: '🟥', color: '#fca5a5' };
      return               { label: 'Very Negative',  emoji: '🔴', color: '#ef4444' };
    },

    analyzeMultiple: function(texts) {
      var scores = texts.map(function(t) { return SentimentEngine.score(t); });
      var avg = scores.length ? Math.round(scores.reduce(function(a,b){return a+b;},0) / scores.length) : 0;
      return {
        individual: scores,
        average:    avg,
        trend:      scores.length > 1 ? (scores[scores.length-1] > scores[0] ? 'improving' : 'declining') : 'stable',
        classification: SentimentEngine.classify(avg)
      };
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 4 — MEDIA CYCLE TRACKER
  ═══════════════════════════════════════════════════════════ */

  var MediaCycleTracker = {

    CYCLE_PHASES: {
      'breaking':  { duration: '0-2h',   action: 'Real-time monitoring required' },
      'developing':{ duration: '2-6h',   action: 'Prepare response statement' },
      'peak':      { duration: '6-24h',  action: 'Full media strategy activation' },
      'aftermath': { duration: '24-72h', action: 'Narrative consolidation' },
      'fading':    { duration: '72h+',   action: 'Archive and extract lessons' }
    },

    estimatePhase: function(publishedAt) {
      if (!publishedAt) return 'unknown';
      var age = (Date.now() - new Date(publishedAt).getTime()) / 3600000; // hours
      if (age < 2)   return 'breaking';
      if (age < 6)   return 'developing';
      if (age < 24)  return 'peak';
      if (age < 72)  return 'aftermath';
      return 'fading';
    },

    getRecommendations: function(phase, narrativeScore) {
      var recs = [];
      if (phase === 'breaking') {
        recs.push('Monitor all major outlets in real-time');
        recs.push('Brief spokespeople immediately');
        if (narrativeScore >= 7) recs.push('Activate crisis comms protocol');
      } else if (phase === 'developing') {
        recs.push('Issue holding statement within 30 minutes');
        recs.push('Prepare full briefing document');
        recs.push('Identify friendly journalists for counter-narrative placement');
      } else if (phase === 'peak') {
        recs.push('Full media strategy deployment');
        recs.push('Social media response campaign');
        recs.push('Consider direct media appearances');
      } else if (phase === 'aftermath') {
        recs.push('Consolidate narrative through op-eds');
        recs.push('Third-party endorsements and validators');
      }
      return recs;
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 5 — OPPOSITION ANALYZER
  ═══════════════════════════════════════════════════════════ */

  var OppositionAnalyzer = {

    ATTACK_PATTERNS: [
      { pattern: /incompetent|incompetence/i, type: 'competence',   severity: 8 },
      { pattern: /lied|lying|dishonest|deceit/i, type: 'integrity', severity: 9 },
      { pattern: /corrupt|corruption|brib/i,    type: 'corruption', severity: 10 },
      { pattern: /u-turn|flip.flop|inconsist/i, type: 'consistency', severity: 7 },
      { pattern: /out of touch|elitist|privileged/i, type: 'relatability', severity: 7 },
      { pattern: /broken promise|failed to deliver/i, type: 'delivery', severity: 8 },
      { pattern: /extreme|radical|dangerous/i, type: 'positioning', severity: 8 },
      { pattern: /weak|coward|spineless/i, type: 'strength', severity: 7 },
      { pattern: /chaotic|shambolic|incompetent/i, type: 'management', severity: 8 }
    ],

    analyze: function(attackText) {
      if (!attackText) return null;
      var detected = [];
      OppositionAnalyzer.ATTACK_PATTERNS.forEach(function(p) {
        if (p.pattern.test(attackText)) detected.push({ type: p.type, severity: p.severity });
      });
      return {
        attacks: detected,
        primaryAttack: detected.sort(function(a,b){return b.severity-a.severity;})[0] || null,
        overallSeverity: detected.length ? Math.max(...detected.map(function(a){return a.severity;})) : 0,
        responseFrameworks: OppositionAnalyzer._getResponseFrameworks(detected)
      };
    },

    _getResponseFrameworks: function(attacks) {
      var frameworks = {
        competence:    ['Cite specific achievements', 'Reference track record', 'Independent validator quotes'],
        integrity:     ['Direct rebuttal with evidence', 'Character witnesses', 'Timeline of facts'],
        corruption:    ['Full transparency approach', 'Independent inquiry offer', 'Resign-or-fight assessment'],
        consistency:   ['Context-based explanation', 'Explain new information', 'Strength in adaptation'],
        relatability:  ['Personal story activation', 'Community engagement tour', 'Policy impact stories'],
        delivery:      ['Progress metrics', 'External challenges context', 'Updated commitments'],
        positioning:   ['Mainstream framing', 'Broad coalition building', 'Moderate language'],
        strength:      ['Decisive action narrative', 'Leadership examples', 'Opponent comparison'],
        management:    ['Structural reform announcement', 'New team/appointments', 'Process improvements']
      };
      var result = {};
      attacks.forEach(function(a) {
        if (frameworks[a.type]) result[a.type] = frameworks[a.type];
      });
      return result;
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 6 — CRISIS RESPONSE GENERATOR
  ═══════════════════════════════════════════════════════════ */

  var CrisisResponder = {

    generate: function(crisisType, details) {
      var plans = {
        scandal: {
          immediate:  ['Issue statement acknowledging awareness', 'Suspend relevant operations', 'Brief key allies first'],
          short_term: ['Commission independent review', 'Full document release (managed)', 'Press conference'],
          long_term:  ['Structural reforms', 'External oversight body', 'Accountability narrative']
        },
        policy_failure: {
          immediate:  ['Acknowledge shortfall honestly', 'Quantify the gap', 'Announce review'],
          short_term: ['Revised targets with timeline', 'Expert advisory panel', 'Opposition consultation'],
          long_term:  ['Delivery monitoring framework', 'Regular public reporting', 'Course-correction mechanism']
        },
        economic: {
          immediate:  ['Reassurance statement from senior figure', 'Context vs global comparison', 'Emergency measures if needed'],
          short_term: ['Economic package announcement', 'Business leader roundtable', 'OBR/expert validation'],
          long_term:  ['Structural reform programme', 'Investment commitments', 'Growth narrative rebuild']
        },
        protest: {
          immediate:  ['Acknowledge legitimacy of concerns', 'Avoid escalation language', 'Law & order stance'],
          short_term: ['Dialogue offer to representatives', 'Policy review announcement', 'Community engagement'],
          long_term:  ['Address root causes', 'Ongoing consultation mechanism', 'Visible delivery']
        }
      };

      var plan = plans[crisisType] || plans['scandal'];
      return {
        type:       crisisType,
        details:    details,
        timeline:   plan,
        keyMessages: CrisisResponder._keyMessages(crisisType),
        avoidList:   CrisisResponder._avoidList(crisisType)
      };
    },

    _keyMessages: function(type) {
      var msgs = {
        scandal:        ['We take this extremely seriously', 'Full transparency is our commitment', 'Accountability will be ensured'],
        policy_failure: ['We acknowledge the shortfall', 'We are taking decisive action', 'Delivery is our priority'],
        economic:       ['Our fundamentals are sound', 'We are acting quickly', 'Support is on its way'],
        protest:        ['We hear these concerns', 'Dialogue not division', 'Change will come through legitimate means']
      };
      return msgs[type] || msgs['scandal'];
    },

    _avoidList: function(type) {
      return [
        'Defensive or dismissive language',
        'Personal attacks on critics',
        'Technical jargon without context',
        'Comparing to predecessor failures (unless clearly relevant)',
        'Promises you cannot deliver'
      ];
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 7 — BRIEFING GENERATOR
  ═══════════════════════════════════════════════════════════ */

  var BriefingGenerator = {

    generate: function(topic, narrativeData, sentimentData, articles) {
      var date = new Date().toLocaleDateString('en-GB', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
      var urgency = NarrativeAnalyzer.classifyUrgency(narrativeData ? narrativeData.threatScore : 0);

      return {
        title:     'Political Intelligence Briefing — ' + topic,
        date:      date,
        urgency:   urgency,
        sections: {
          executive_summary: BriefingGenerator._executiveSummary(topic, narrativeData, sentimentData),
          narrative_analysis: narrativeData,
          sentiment_overview: sentimentData,
          recommended_actions: BriefingGenerator._actions(narrativeData, urgency),
          key_talking_points: BriefingGenerator._talkingPoints(topic, narrativeData),
          media_watch: articles ? articles.slice(0, 5) : [],
          prepared_by: 'PolitIQ AI Intelligence Engine',
          classification: 'CONFIDENTIAL — INTERNAL USE ONLY'
        }
      };
    },

    _executiveSummary: function(topic, nd, sd) {
      var lines = ['Topic: ' + topic];
      if (nd) {
        lines.push('Primary concern area: ' + (nd.primaryCategory || 'General').toUpperCase());
        lines.push('Narrative threat level: ' + nd.threatScore + '/10');
        lines.push('Dominant framing: ' + (nd.dominantFraming || 'Mixed'));
      }
      if (sd) {
        lines.push('Public sentiment score: ' + sd.average + ' (' + (sd.classification ? sd.classification.label : 'Neutral') + ')');
        lines.push('Sentiment trend: ' + (sd.trend || 'stable'));
      }
      return lines.join(' | ');
    },

    _actions: function(nd, urgency) {
      var actions = [];
      if (urgency.level === 'CRITICAL') actions.push('IMMEDIATE: Convene crisis communications team');
      if (urgency.level === 'HIGH')     actions.push('URGENT: Prepare response statement for approval');
      if (nd && nd.counterStrategies)   actions = actions.concat(nd.counterStrategies.map(function(s){ return 'Deploy: ' + s.replace(/_/g,' '); }));
      actions.push('Monitor media cycle for phase transition');
      actions.push('Brief key stakeholders on narrative situation');
      return actions;
    },

    _talkingPoints: function(topic, nd) {
      var points = [
        'We are fully focused on delivering results for the public',
        'Our record demonstrates consistent commitment',
        'We will not be distracted from the task at hand'
      ];
      if (nd && nd.primaryCategory === 'economy')  points.unshift('The economic fundamentals remain strong');
      if (nd && nd.primaryCategory === 'security') points.unshift('Public safety is our absolute priority');
      if (nd && nd.primaryCategory === 'scandal')  points.unshift('We are committed to full transparency');
      return points;
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 8 — LIVE NEWS FETCHER
  ═══════════════════════════════════════════════════════════ */

  var NewsFetcher = {

    async fetch(query, options) {
      options = options || {};
      var apiKey = global.POLITIQ_NEWSAPI_KEY || global.POLITIQ_GNEWS_KEY;

      // Try NewsAPI
      if (global.POLITIQ_NEWSAPI_KEY) {
        return await NewsFetcher._newsAPI(query, options);
      }
      // Try GNews
      if (global.POLITIQ_GNEWS_KEY) {
        return await NewsFetcher._gnews(query, options);
      }
      // Try Guardian
      if (global.POLITIQ_GUARDIAN_KEY) {
        return await NewsFetcher._guardian(query, options);
      }

      return { articles: [], error: 'No news API configured. Set API keys in Admin Portal.' };
    },

    async _newsAPI(query, opts) {
      try {
        var url = 'https://newsapi.org/v2/everything?q=' + encodeURIComponent(query)
          + '&language=en&sortBy=publishedAt&pageSize=' + (opts.limit || 20)
          + '&apiKey=' + global.POLITIQ_NEWSAPI_KEY;
        var res = await fetch(url);
        var json = await res.json();
        return {
          articles: (json.articles || []).map(function(a) {
            return { title: a.title, summary: a.description, url: a.url, source: a.source.name, publishedAt: a.publishedAt, imageUrl: a.urlToImage };
          }),
          total: json.totalResults || 0,
          provider: 'NewsAPI'
        };
      } catch(e) { return { articles: [], error: e.message }; }
    },

    async _gnews(query, opts) {
      try {
        var url = 'https://gnews.io/api/v4/search?q=' + encodeURIComponent(query)
          + '&lang=en&max=' + (opts.limit || 20)
          + '&token=' + global.POLITIQ_GNEWS_KEY;
        var res = await fetch(url);
        var json = await res.json();
        return {
          articles: (json.articles || []).map(function(a) {
            return { title: a.title, summary: a.description, url: a.url, source: a.source.name, publishedAt: a.publishedAt, imageUrl: a.image };
          }),
          total: json.totalArticles || 0,
          provider: 'GNews'
        };
      } catch(e) { return { articles: [], error: e.message }; }
    },

    async _guardian(query, opts) {
      try {
        var url = 'https://content.guardianapis.com/search?q=' + encodeURIComponent(query)
          + '&show-fields=trailText,thumbnail&page-size=' + (opts.limit || 20)
          + '&api-key=' + global.POLITIQ_GUARDIAN_KEY;
        var res = await fetch(url);
        var json = await res.json();
        var results = (json.response && json.response.results) || [];
        return {
          articles: results.map(function(a) {
            return { title: a.webTitle, summary: a.fields && a.fields.trailText, url: a.webUrl, source: 'The Guardian', publishedAt: a.webPublicationDate, imageUrl: a.fields && a.fields.thumbnail };
          }),
          total: json.response && json.response.total || 0,
          provider: 'The Guardian'
        };
      } catch(e) { return { articles: [], error: e.message }; }
    }
  };

  /* ══════════════════════════════════════════════════════════
     SECTION 9 — OPENAI ANALYSIS LAYER
  ═══════════════════════════════════════════════════════════ */

  var AIAnalyzer = {

    async analyze(prompt, systemContext) {
      if (!global.POLITIQ_OPENAI_KEY) {
        return { error: 'OpenAI API key not configured. Set it in Admin Portal.', fallback: true };
      }
      try {
        var res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + global.POLITIQ_OPENAI_KEY
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemContext || 'You are a senior political intelligence analyst. Provide concise, actionable analysis.' },
              { role: 'user', content: prompt }
            ],
            max_tokens: 1000,
            temperature: 0.3
          })
        });
        var json = await res.json();
        if (json.error) return { error: json.error.message };
        return { text: json.choices[0].message.content, tokens: json.usage };
      } catch(e) { return { error: e.message }; }
    },

    async generateNarrativeForecast(topic, context) {
      return await AIAnalyzer.analyze(
        'Analyze the political narrative trajectory for: "' + topic + '"\n\nContext: ' + (context || '') + '\n\nProvide: 1) Current narrative phase 2) 48-hour forecast 3) Key risk factors 4) Recommended counter-narrative. Be specific and actionable.',
        'You are a world-class political intelligence analyst advising senior government officials and political operatives.'
      );
    },

    async generateDebatePrep(topic, position, opponentProfile) {
      return await AIAnalyzer.analyze(
        'Generate debate preparation briefing for position: "' + position + '" on topic: "' + topic + '"' +
        (opponentProfile ? '\n\nOpponent profile: ' + opponentProfile : '') +
        '\n\nInclude: key arguments, likely attacks, rebuttals, memorable lines, data points to cite.',
        'You are a seasoned debate coach and political strategist.'
      );
    },

    async generateInfluenceMap(topic, stakeholders) {
      return await AIAnalyzer.analyze(
        'Map the influence network for: "' + topic + '"' +
        '\n\nKey stakeholders: ' + (stakeholders || 'not specified') +
        '\n\nIdentify: power brokers, swing influencers, media amplifiers, opposition nodes, and recommended engagement sequence.',
        'You are an expert in political influence analysis and stakeholder mapping.'
      );
    },

    async generateVoterSentimentSummary(region, issues) {
      return await AIAnalyzer.analyze(
        'Generate voter sentiment analysis for region: "' + (region || 'National') + '"' +
        '\n\nTop issues: ' + (issues || 'not specified') +
        '\n\nProvide: sentiment breakdown by demographic, key concerns, swing voter factors, and targeted messaging recommendations.',
        'You are a senior polling analyst and political strategist.'
      );
    }
  };

  /* ══════════════════════════════════════════════════════════
     EXPOSE
  ═══════════════════════════════════════════════════════════ */

  global.PIQ_IE = {
    NarrativeAnalyzer,
    SentimentEngine,
    MediaCycleTracker,
    OppositionAnalyzer,
    CrisisResponder,
    BriefingGenerator,
    NewsFetcher,
    AIAnalyzer,

    // Convenience: full analysis pipeline
    async fullAnalysis(text, topic) {
      var narrative  = NarrativeAnalyzer.analyze(text);
      var sentiment  = SentimentEngine.score(text);
      var sentClass  = SentimentEngine.classify(sentiment);
      var opposition = OppositionAnalyzer.analyze(text);
      var briefing   = BriefingGenerator.generate(topic || 'General', narrative, { average: sentiment, classification: sentClass, trend: 'stable' });
      return { narrative, sentiment, sentClass, opposition, briefing };
    }
  };

  console.log('[PolitIQ] intelligence.js loaded');

})(window);
