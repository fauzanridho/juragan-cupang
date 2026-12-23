# Juragan Cupang

Game simulasi & kolektor ikan cupang 2D (*Toko Ikan Hias*) berbasis React, Vite, TypeScript, Zustand, Canvas 2D, Web Audio API, dan Supabase (Auth, Cloud Save, Admin Panel Realtime).

## Menjalankan Lokal

```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env
npm run dev
```

## Setup Database Supabase

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote
```

Untuk menjadikan akunmu **Admin** (mengontrol cuaca global, banner event, multiplier, dan telur event di Toko), jalankan sekali di Supabase SQL Editor:

```sql
UPDATE profiles SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'emailkamu@domain.com');
```

## Deploy ke Vercel

```bash
vercel
# Set Environment Variables di Vercel:
# - VITE_SUPABASE_URL
# - VITE_SUPABASE_ANON_KEY
vercel --prod
```
