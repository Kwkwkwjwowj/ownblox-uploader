# OwnBlox Upload

Uploader media sendiri di Vercel Blob. Link expired otomatis (default 6 jam).

## Deploy
1. Import folder ini sebagai project baru di Vercel (atau `vercel deploy`).
2. Di dashboard Vercel: Storage -> Create -> Blob, sambungkan ke project.
3. (Opsional) Env: `EXPIRE_HOURS=6`, `UPLOAD_KEY=<kunci rahasia buat bot>`.
4. (Opsional) Domain: tambah `files.ownblox.web.id` di project, CNAME di Cloudflare.

## API
POST /api/upload
- Header: `content-type` tipe file, `x-filename` nama file, `x-upload-key` kalau UPLOAD_KEY diset
- Body: file mentah (maks 100 MB; lewat server Vercel efektif ~4,5 MB, file besar perlu client upload)
- Balas: `{ url, pathname, size, expires }`

GET /api/cleanup — hapus file expired (dijalankan cron tiap jam).
