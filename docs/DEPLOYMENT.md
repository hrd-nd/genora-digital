# Deployment — GitHub & Vercel

GENORA DIGITAL adalah frontend statis (tanpa build step) + backend Supabase. Vercel hanya
menyajikan file statis; seluruh logika AI ada di Supabase Edge Functions.

## Arsitektur Deployment

```
Browser ──► Vercel (static: index.html, css/, js/)
              │  anon public key saja
              ▼
Browser ──► Supabase (Auth · Postgres+RLS · Storage)
              │  Edge Functions (semua panggilan AI)
              ▼
          Gemini / OpenAI API  (API key hanya di server Supabase)
```

## 1. Push ke GitHub

```bash
cd genora-digital
git init
git add .
git commit -m "GENORA DIGITAL v1.0 — AI Company Management System"

# buat repo baru di github.com (mis. username/genora-digital) lalu:
git remote add origin https://github.com/<username>/genora-digital.git
git branch -M main
git push -u origin main
```

`.gitignore` sudah menghindarkan `.env`, `node_modules`, dan state lokal Supabase.
**Pastikan `js/config.js` berisi anon key — itu memang dirancang publik. Jangan pernah
menaruh service_role key atau API key AI di file manapun dalam repo.**

## 2. Import ke Vercel

1. [vercel.com](https://vercel.com) → **Add New → Project** → pilih repo GitHub Anda.
2. Vercel mendeteksi *Other* (static). Biarkan **Build Command kosong** dan
   **Output Directory = `./`** (root proyek).
3. Klik **Deploy**. (Tidak ada environment variable yang wajib di Vercel —
   kredensial frontend ada di `js/config.js`, secrets AI ada di Supabase.)

### Alternatif — Vercel CLI

```bash
npm i -g vercel
vercel          # link project
vercel --prod   # deploy produksi
```

## 3. Konfigurasi Pasca-Deploy

### a) URL Configuration di Supabase (penting untuk auth)

Dashboard Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://<domain-vercel-anda>.vercel.app`
- **Redirect URLs**: tambahkan
  - `https://<domain-vercel-anda>.vercel.app/**`
  - `http://localhost:8080/**` (development)

Tanpa ini, reset password / konfirmasi email mengarah ke URL yang salah.

### b) CORS Edge Functions

`_shared/cors.ts` memakai `Access-Control-Allow-Origin: *`. Ini aman untuk aplikasi ini
karena setiap fungsi tetap **wajib JWT valid + role sesuai**; anon key publik by design.
Bila ingin ketat: ganti `*` dengan domain Vercel Anda lalu deploy ulang functions.

### c) Custom Domain (opsional)

Vercel → Project → **Settings → Domains** → tambah domain → ikuti instruksi DNS.
Lalu perbarui **Site URL** Supabase (langkah a).

## 4. Checklist Produksi

- [ ] Migration 001–003 sudah dijalankan di proyek Supabase produksi
- [ ] Edge Functions terdeploy + secrets GEMINI/OPENAI tersedia
- [ ] `Authentication → URL Configuration` mengarah ke domain Vercel
- [ ] Akun pertama (Owner/CEO) dibuat, konfirmasi email (bila aktif) selesai
- [ ] Register publik ditutup bila tidak diperlukan (Authentication → Providers)
- [ ] pg_cron aktif (migration 004) untuk retry otomatis
- [ ] Uji smoke: login → dashboard → workspace delegate → task selesai → approval → log tercatat
- [ ] (Opsional) Backup database awal: `supabase db dump`

## 5. Update Aplikasi

```bash
# frontend
git add . && git commit -m "update" && git push   # Vercel otomatis redeploy

# edge functions
supabase functions deploy ai-orchestrator        # ulangi per fungsi yang berubah

# database
# buat migration baru (005_...sql) dan jalankan di SQL Editor
```

## 6. Monitoring

| Aspek | Cara |
| --- | --- |
| Error Edge Functions | Supabase Dashboard → Edge Functions → Logs |
| Performa DB | Supabase Dashboard → Database → Query performance |
| Penggunaan AI | Aplikasi → AI Usage Monitoring (data aktual) |
| Audit | Aplikasi → Activity Logs |
| Vercel | Project → Deployments / Analytics |

## 7. Rollback

- Frontend: Vercel → Deployments → pilih deployment sebelumnya → **Promote to Production**.
- Functions: `supabase functions deploy <nama>` dari commit/branch sebelumnya.
- Database: restore dari dump (`psql "$DATABASE_URL" < backup.sql`) — lakukan hati-hati; migration bersifat idempoten untuk skenario re-run.
