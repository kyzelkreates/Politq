/**
 * PolitIQ — portal.js
 * Authentication portal — Sign in, Register, Admin login.
 */

(function (global) {
  'use strict';

  /* ─── SIGN IN SCREEN ─────────────────────────────────── */
  function initSignIn() {
    var el = document.getElementById('screen-signin');
    if (!el || el.dataset.init) return;
    el.dataset.init = '1';

    el.innerHTML = `
    <div style="min-height:100vh;background:#0a0a12;display:flex;align-items:center;justify-content:center;padding:20px;">
      <div style="width:100%;max-width:420px;">
        <div style="text-align:center;margin-bottom:32px;">
          <div style="width:56px;height:56px;background:linear-gradient(135deg,#D4AF37,#B8941F);border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:1.8rem;margin-bottom:16px;">🏛️</div>
          <div style="font-size:1.6rem;font-weight:700;color:#e2e8f0;">PolitIQ</div>
          <div style="color:#64748b;font-size:0.85rem;margin-top:6px;">AI Government & Political Intelligence Platform</div>
        </div>

        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:32px;">
          <h2 style="color:#D4AF37;margin:0 0 24px;font-size:1.1rem;text-align:center;">Sign In to PolitIQ</h2>

          <div id="signin-msg" style="margin-bottom:16px;min-height:20px;"></div>

          <div style="margin-bottom:16px;">
            <label style="display:block;color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">Email Address</label>
            <input id="signin-email" type="email" placeholder="analyst@campaign.com"
              style="width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.9rem;box-sizing:border-box;"
              onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'" />
          </div>
          <div style="margin-bottom:24px;">
            <label style="display:block;color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">Password</label>
            <input id="signin-password" type="password" placeholder="••••••••"
              style="width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.9rem;box-sizing:border-box;"
              onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'" />
          </div>

          <button id="btn-signin" style="width:100%;padding:12px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;font-size:0.95rem;margin-bottom:16px;">Sign In →</button>

          <div style="text-align:center;display:flex;justify-content:space-between;align-items:center;">
            <a data-screen="register" style="color:#D4AF37;font-size:0.83rem;cursor:pointer;text-decoration:none;">Create Account</a>
            <a id="link-reset" style="color:#64748b;font-size:0.83rem;cursor:pointer;text-decoration:none;">Forgot password?</a>
          </div>
        </div>

        <div style="text-align:center;margin-top:20px;">
          <a data-screen="home" style="color:#475569;font-size:0.8rem;cursor:pointer;text-decoration:none;">← Back to Home</a>
        </div>
      </div>
    </div>
    `;

    var btn = document.getElementById('btn-signin');
    if (btn) btn.addEventListener('click', _doSignIn);

    var inp = document.getElementById('signin-password');
    if (inp) inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') _doSignIn(); });

    var reset = document.getElementById('link-reset');
    if (reset) reset.addEventListener('click', _doReset);
  }

  async function _doSignIn() {
    var email = document.getElementById('signin-email').value.trim();
    var pass  = document.getElementById('signin-password').value;
    var msgEl = document.getElementById('signin-msg');

    if (!email || !pass) { _msg(msgEl, 'Please enter email and password', false); return; }

    var btn = document.getElementById('btn-signin');
    if (btn) { btn.textContent = 'Signing in...'; btn.disabled = true; }

    var result = await global.PolitIQData.signInWithEmail(email, pass);

    if (result.error) {
      _msg(msgEl, result.error.message || 'Sign in failed', false);
    } else {
      _msg(msgEl, 'Welcome back! Loading...', true);
      await global.PolitIQAuth.refreshProfile();
      if (global.showScreen) global.showScreen('dashboard');
    }

    if (btn) { btn.textContent = 'Sign In →'; btn.disabled = false; }
  }

  async function _doReset() {
    var email = document.getElementById('signin-email').value.trim();
    var msgEl = document.getElementById('signin-msg');
    if (!email) { _msg(msgEl, 'Enter your email first', false); return; }
    var result = await global.PolitIQData.sendPasswordReset(email);
    if (result.error) _msg(msgEl, result.error.message, false);
    else _msg(msgEl, '✓ Password reset email sent', true);
  }

  /* ─── REGISTER SCREEN ────────────────────────────────── */
  function initRegister() {
    var el = document.getElementById('screen-register');
    if (!el || el.dataset.init) return;
    el.dataset.init = '1';

    var roles = ['Analyst', 'Journalist', 'Lobbyist', 'Political Consultant', 'Campaign Staffer', 'Policy Researcher', 'Government Official', 'Think Tank Researcher'];

    el.innerHTML = `
    <div style="min-height:100vh;background:#0a0a12;display:flex;align-items:center;justify-content:center;padding:20px;">
      <div style="width:100%;max-width:460px;">
        <div style="text-align:center;margin-bottom:24px;">
          <div style="width:48px;height:48px;background:linear-gradient(135deg,#D4AF37,#B8941F);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;font-size:1.5rem;margin-bottom:12px;">🏛️</div>
          <div style="font-size:1.4rem;font-weight:700;color:#e2e8f0;">Join PolitIQ</div>
          <div style="color:#64748b;font-size:0.82rem;margin-top:4px;">Political Intelligence for Professionals</div>
        </div>

        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:28px;">
          <div id="register-msg" style="margin-bottom:16px;min-height:20px;"></div>

          ${_field('reg-name',     'Full Name',      'Your full name',          'text')}
          ${_field('reg-email',    'Email Address',  'you@domain.com',          'email')}
          ${_field('reg-pass',     'Password',       'Min 8 characters',        'password')}

          <div style="margin-bottom:16px;">
            <label style="display:block;color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">Your Role</label>
            <select id="reg-role" style="width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.9rem;box-sizing:border-box;">
              ${roles.map(function(r) { return '<option value="' + r.toLowerCase().replace(/ /g,'_') + '">' + r + '</option>'; }).join('')}
            </select>
          </div>

          <button id="btn-register" style="width:100%;padding:12px;background:linear-gradient(135deg,#D4AF37,#B8941F);border:none;border-radius:8px;color:#000;font-weight:700;cursor:pointer;font-size:0.95rem;margin-bottom:16px;">Create Account →</button>

          <div style="text-align:center;">
            <span style="color:#64748b;font-size:0.83rem;">Already have an account? </span>
            <a data-screen="signin" style="color:#D4AF37;font-size:0.83rem;cursor:pointer;text-decoration:none;">Sign In</a>
          </div>
        </div>
      </div>
    </div>
    `;

    var btn = document.getElementById('btn-register');
    if (btn) btn.addEventListener('click', _doRegister);
  }

  async function _doRegister() {
    var name  = document.getElementById('reg-name').value.trim();
    var email = document.getElementById('reg-email').value.trim();
    var pass  = document.getElementById('reg-pass').value;
    var role  = document.getElementById('reg-role').value;
    var msgEl = document.getElementById('register-msg');

    if (!name || !email || !pass) { _msg(msgEl, 'Please fill in all fields', false); return; }
    if (pass.length < 8) { _msg(msgEl, 'Password must be at least 8 characters', false); return; }

    var btn = document.getElementById('btn-register');
    if (btn) { btn.textContent = 'Creating account...'; btn.disabled = true; }

    var result = await global.PolitIQData.signUpWithEmail(email, pass, name, role);

    if (result.error) {
      _msg(msgEl, result.error.message || 'Registration failed', false);
    } else {
      _msg(msgEl, '✓ Account created! Check your email to confirm, then sign in.', true);
      setTimeout(function() { if (global.showScreen) global.showScreen('signin'); }, 3000);
    }

    if (btn) { btn.textContent = 'Create Account →'; btn.disabled = false; }
  }

  /* ─── HELPERS ────────────────────────────────────────── */
  function _field(id, label, placeholder, type) {
    return `<div style="margin-bottom:16px;">
      <label style="display:block;color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">${label}</label>
      <input id="${id}" type="${type}" placeholder="${placeholder}"
        style="width:100%;padding:11px 14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:#e2e8f0;font-size:0.9rem;box-sizing:border-box;"
        onfocus="this.style.borderColor='#D4AF37'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'" />
    </div>`;
  }

  function _msg(el, text, ok) {
    if (!el) return;
    el.innerHTML = '<span style="font-size:0.85rem;color:' + (ok ? '#22c55e' : '#ef4444') + ';">' + text + '</span>';
  }

  /* ─── BOOT ───────────────────────────────────────────── */
  var _attempts = 0;
  function _boot() {
    if (typeof global.PolitIQData === 'undefined' || typeof global.showScreen === 'undefined') {
      if (++_attempts < 40) return setTimeout(_boot, 200);
      return;
    }
    // Lazy init on screen activation — screens are empty until visited
    var origShow = global.showScreen;
    global.showScreen = function(id) {
      origShow(id);
      if (id === 'signin')   initSignIn();
      if (id === 'register') initRegister();
    };
  }
  _boot();

  global.PolitIQPortal = { initSignIn, initRegister };
  console.log('[PolitIQ] portal.js loaded');

})(window);
