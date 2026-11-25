# Integrasi LMS Kelasku dengan Portal SSO

## Ringkas
- Frontend: kelasku-react (React 19 + Vite 8), hasil build statis. Backend: lms-backend (NestJS 12 + Prisma 6), port 3001, prefix `/api`.
- Database: PostgreSQL `db_lms`. Buat skema: `npx prisma migrate deploy` (jalan otomatis di Dockerfile backend).
- Reverse proxy: teruskan `/api` ke backend:3001; sisanya ke frontend statis. Satu domain, jadi CORS tidak diperlukan.
- Env: lihat `lms-backend/.env.example` dan `kelasku-react/.env.example`.

## Jawaban
- Sesi: cookie httpOnly `kelasku_token` berisi JWT HS256 (12 jam); header `Authorization: Bearer` juga diterima.
- Akun: tabel `lms_users` (hasil impor Excel). `username` = `identifier` = NIS/NIP. Login LMS tidak memakai password; autentikasi dilakukan portal.
- Peran: `siswa` / `guru` / `admin`, kolom `lms_users.role`.
- Tombol "Kembali ke Portal" mengarah ke `VITE_PORTAL_URL`. LMS tidak punya logout sendiri di UI.

## Endpoint login lewat portal
`POST /api/auth/portal-login` body `{ "token": "<token>" }` -> set cookie sesi, balas `{ accessToken, user }`.

Token = `base64url(payload) + "." + base64url(HMAC_SHA256(PORTAL_SSO_SECRET, base64url(payload)))`
payload = `{"identifier":"<NIS/NIP>","iat":<detik>,"exp":<detik>}` dengan `exp - iat <= 120`.

Portal mengarahkan user ke `https://<domain-lms>/?sso=<token>`. Frontend menukar token itu lalu menghapusnya dari URL.

Contoh pembuatan token (Node):
```js
const crypto = require('crypto');
function makePortalToken(identifier, secret) {
  const iat = Math.floor(Date.now() / 1000);
  const body = Buffer.from(JSON.stringify({ identifier, iat, exp: iat + 60 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}
```
`PORTAL_SSO_SECRET` dibuat bersama dan diisi di env kedua sisi (jangan lewat repo).
Di production, `/api/auth/login` (NIS tanpa password) dimatikan kecuali `ALLOW_DIRECT_LOGIN=true`, dan parameter `?nis=` hanya aktif di mode dev.
