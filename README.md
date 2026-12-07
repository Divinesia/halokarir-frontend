# HaloKarir Network Frontend V19.10

React / Vite / Tailwind, frontend universal. Identitas portal berasal dari hostname dan konfigurasi runtime; tidak perlu rebuild setiap penambahan domain.

Baca README-V19.10-FINAL.md pada root paket. Restore konfigurasi development dari `.env.example` (`VITE_API_URL=http://localhost:5000/api`), dan production dari `.env.production.example` (`VITE_API_URL=/api`, `VITE_SITE_URL=`). Install `npm ci`, `npm test`, `npm run build`. Prebuild menyiapkan font Inter dari dependency resmi yang dipin. Salin seluruh dist baru ke backend. Bundle pilot/satellite dan marker terdahulu dipertahankan untuk kompatibilitas. Jangan gunakan build lama untuk release baru.
