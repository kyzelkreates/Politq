/**
 * PolitIQ — config.js
 * Supabase + platform constants.
 * READ-ONLY. Never put service role key here.
 */

if (typeof window.POLITIQ_SUPABASE_URL === 'undefined') {
  window.POLITIQ_SUPABASE_URL      = "YOUR_SUPABASE_URL";
  window.POLITIQ_SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

  // TextBee SMS gateway (configurable via admin portal)
  window.POLITIQ_TEXTBEE_API_KEY    = "";
  window.POLITIQ_TEXTBEE_DEVICE_ID  = "";

  // External data APIs (configurable via admin portal)
  window.POLITIQ_NEWSAPI_KEY        = "";
  window.POLITIQ_OPENAI_KEY         = "";
  window.POLITIQ_GNEWS_KEY          = "";
  window.POLITIQ_GUARDIAN_KEY       = "";

  // App config
  window.POLITIQ_APP_NAME    = "PolitIQ";
  window.POLITIQ_APP_VERSION = "1.0.0";
  window.POLITIQ_APP_URL     = window.location.origin;

  // Convenience aliases
  var POLITIQ_SUPABASE_URL      = window.POLITIQ_SUPABASE_URL;
  var POLITIQ_SUPABASE_ANON_KEY = window.POLITIQ_SUPABASE_ANON_KEY;
}
