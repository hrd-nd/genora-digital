// ============================================================================
// GENORA DIGITAL — Konfigurasi Frontend
// CATATAN KEAMANAN: Hanya SUPABASE_ANON_KEY (anon public key) yang boleh ada
// di frontend. service_role key dan API key Gemini/OpenAI WAJIB hanya di
// backend (Supabase Edge Function secrets). Lihat docs/ARCHITECTURE.md.
// ============================================================================

export const SUPABASE_URL = 'https://rprbygovwyfttpnhziau.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJwcmJ5Z292d3lmdHRwbmh6aWF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3ODIzMjIsImV4cCI6MjExMTM1ODMyMn0.bjvkzoPtNiYKSVhD7bkxtMtTNYz6Rfig7uoAObR3eiM';

export const APP_NAME = 'GENORA DIGITAL';
export const APP_VERSION = '1.0.0';
export const APP_TAGLINE = 'AI Company Management System';

/** True bila kredensial placeholder masih belum diganti. */
export function isConfigured() {
  const urlOk = /^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(SUPABASE_URL) && !SUPABASE_URL.includes('YOUR-PROJECT-REF');
  const keyOk = SUPABASE_ANON_KEY.length > 80 && !SUPABASE_ANON_KEY.includes('YOUR-SUPABASE-ANON-KEY');
  return urlOk && keyOk;
}
