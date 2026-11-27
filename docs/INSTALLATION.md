# Panduan Instalasi — GENORA DIGITAL

Panduan ini menjalankan aplikasi dari nol di komputer lokal. Untuk deployment produksi, lanjut ke [DEPLOYMENT.md](DEPLOYMENT.md).

## Prasyarat

| Alat | Kebutuhan | Catatan |
| --- | --- | --- |
| Browser modern | Chrome / Edge / Firefox / Safari terbaru | ES6 modules, WebSocket |
| Akun Supabase | Gratis (free tier cukup) | supabase.com |
| API key AI | Gemini (gratis) dan/atau OpenAI | Lihat [AI_PROVIDERS_SETUP.md](AI_PROVIDERS_SETUP.md) |
| Node.js ≥ 18 | Opsional — hanya untuk Supabase CLI | Frontend tidak butuh build step |
| Supabase CLI | Opsional, untuk deploy Edge Functions via terminal | `npm i -g supabase` atau brew |
| Static server lokal | Python / `npx serve` / Live Server | Untuk menjalankan tanpa deploy |

## Langkah 1 — Salin Proyek

```bash
# dari hasil unduhan/clone
cd genora-digital
```

Struktur sudah lengkap: frontend statis + SQL migration + Edge Functions + dokumentasi.

## Langkah 2 — Siapkan Proyek Supabase

1. Buka [supabase.com](https://supabase.com) → **New project**.
2. Isi nama (mis. `genora-digital`), password database, region terdekat (Singapore).
3. Tunggu provisioning ± 2 menit.

Detail lengkap (migrasi SQL, auth, storage): [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Langkah 3 — Jalankan Migration Database

Buka **Supabase Dashboard → SQL Editor** dan jalankan **berurutan**:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_security.sql`
3. `supabase/migrations/003_seed_data.sql`
4. `supabase/migrations/004_queue_cron_optional.sql` *(opsional — baca komentar di dalamnya)*

Verifikasi akhir seed: query verifikasi di bagian bawah 003 harus menampilkan
`Departments 7 · Positions 5 · AI Employees 15 · AI Instructions 15 · App Settings 7`.

## Langkah 4 — Konfigurasi Kredensial Frontend

Buka **Project Settings → API** di Supabase, salin:

- **Project URL** → bentuk `https://xxxxx.supabase.co`
- **anon public** key (bukan service_role!)

Edit `js/config.js`:

```js
export const SUPABASE_URL = 'https://xxxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIs...';
```

> Sampai langkah ini diganti, aplikasi menampilkan **layar konfigurasi** berisi instruksi yang sama.

## Langkah 5 — Set Secrets AI di Backend

Pilih salah satu cara:

**Cara A — Dashboard (paling cepat):**
Supabase Dashboard → **Edge Functions → Secrets** (atau Project Settings → Edge Functions) → tambah secret:
- `GEMINI_API_KEY` = key dari Google AI Studio
- `OPENAI_API_KEY` = key dari OpenAI Platform

**Cara B — CLI:**
```bash
supabase login
supabase link --project-ref <PROJECT_REF>
supabase secrets set GEMINI_API_KEY=xxx OPENAI_API_KEY=xxx
```

> Edge Functions akan otomatis membaca `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di runtime; Anda hanya perlu menambahkan dua secret di atas.

## Langkah 6 — Deploy Edge Functions

**Cara A — Dashboard → Deploy to Edge Functions** (buka setiap folder `supabase/functions/<nama>/index.ts` melalui *Create → Edge Function → paste*, atau gunakan tombol deploy di SQL editor for functions).

**Cara B — CLI (direkomendasikan):**
```bash
supabase functions deploy ai-orchestrator
supabase functions deploy ai-execute
supabase functions deploy ai-chat
supabase functions deploy ai-collab-run
supabase functions deploy process-queue
supabase functions deploy health
```

## Langkah 7 — Jalankan Frontend

Karena frontend adalah HTML statis + ES modules, gunakan static server (jangan buka file langsung dengan `file://`):

```bash
# Python
python3 -m http.server 8080
# atau
npx serve .
```

Buka `http://localhost:8080`.

## Langkah 8 — Akun Pertama (Owner/CEO)

1. Klik tab **Daftar** → isi nama, email, kata sandi.
2. Trigger database otomatis menetapkan akun pertama sebagai **owner** (pengguna berikutnya menjadi `viewer`).
3. Masuk → Anda diarahkan ke **Executive Dashboard**.
4. Untuk memberi role lain: **System Settings → Pengguna** (khusus Owner/Admin).

> Bila Anda perlu menaikkan role secara manual: SQL Editor → `update public.profiles set role='owner' where email='email-anda';`

## Langkah 9 — Uji Alur AI

1. **AI Workspace** → mode *Delegasikan sebagai Task* → ketik:
   *"AI Market Researcher, lakukan riset produk digital yang potensial untuk pasar Indonesia."*
2. Task dibuat → orchestrator memilih AI003 → backend mengeksekusi → hasil muncul dengan kartu status.
3. Cek **AI Task Management** → detail task: hasil Markdown, timeline log, token, biaya.
4. Cek **AI Usage Monitoring** → token & biaya tercatat.
5. Cek **Activity Logs** → audit trail tercatat.

## Pemecahan Masalah Cepat

| Gejala | Penyebab & Solusi |
| --- | --- |
| Layar "Selesaikan Konfigurasi" terus muncul | `js/config.js` masih placeholder — periksa format URL & key |
| Login gagal "Email not confirmed" | Nonaktifkan konfirmasi email: Supabase → Authentication → Providers → Email → hilangkan centang *Confirm email* (untuk development) |
| Task stuck di *Dalam Antrian* | Secret provider belum diset / Edge Function belum dideploy — cek **System Settings → Status Konfigurasi** |
| "GEMINI_API_KEY belum diatur" | Set secret lalu deploy ulang functions yang memakainya |
| Dashboard kosong/error RLS | Migration 002 belum dijalankan penuh — jalankan ulang dan cek pesan error SQL |
| Tombol aksi mati (abu-abu) | Role Anda read-only (viewer/dept_manager) — minta Owner menaikkan role |
| Retry tidak jalan otomatis | Aktifkan pg_cron (migration 004) atau jalankan manual dari halaman Task |

## Berikutnya

- Deploy ke internet: [DEPLOYMENT.md](DEPLOYMENT.md)
- Memahami arsitektur & keamanan: [ARCHITECTURE.md](ARCHITECTURE.md)
