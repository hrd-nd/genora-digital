// ============================================================================
// GENORA DIGITAL — Konfigurasi Frontend
// CATATAN KEAMANAN: Hanya SUPABASE_ANON_KEY (anon public key) yang boleh ada
// di frontend. service_role key dan API key Gemini/OpenAI WAJIB hanya di
// backend (Supabase Edge Function secrets). Lihat docs/ARCHITECTURE.md.
// ============================================================================

export const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR-SUPABASE-ANON-KEY';

export const APP_NAME = 'GENORA DIGITAL';
export const APP_VERSION = '1.0.0';
export const APP_TAGLINE = 'AI Company Management System';

/** True bila kredensial placeholder masih belum diganti. */
export function isConfigured() {
  const urlOk = /^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(SUPABASE_URL) && !SUPABASE_URL.includes('YOUR-PROJECT-REF');
  const keyOk = SUPABASE_ANON_KEY.length > 80 && !SUPABASE_ANON_KEY.includes('YOUR-SUPABASE-ANON-KEY');
  return urlOk && keyOk;
}
