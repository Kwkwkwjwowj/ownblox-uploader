import { put, list, del } from "@vercel/blob";

export const config = { api: { bodyParser: false } };

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED = /^(image|video|audio)\//;

function randomName(original) {
  const ext = (original.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
  const id = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  return `${id}.${ext}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  // Kunci API opsional: set UPLOAD_KEY di env Vercel, bot kirim header x-upload-key
  const key = process.env.UPLOAD_KEY;
  if (key && req.headers["x-upload-key"] !== key) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const filename = req.headers["x-filename"] || "file.bin";
  const contentType = req.headers["content-type"] || "application/octet-stream";
  if (!ALLOWED.test(contentType)) {
    return res.status(415).json({ error: "Hanya gambar, video, dan audio" });
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) return res.status(413).json({ error: "File terlalu besar (maks 100 MB)" });
    chunks.push(chunk);
  }
  const buffer = Buffer.concat(chunks);
  if (buffer.length === 0) return res.status(400).json({ error: "File kosong" });

  // Bersih-bersih sekalian: hapus file expired (cron Hobby cuma 1x sehari)
  try {
    const expireMs = Number(process.env.EXPIRE_HOURS || 6) * 60 * 60 * 1000;
    const page = await list({ limit: 1000 });
    const old = page.blobs.filter((b) => Date.now() - new Date(b.uploadedAt).getTime() > expireMs);
    if (old.length) await del(old.map((b) => b.url));
  } catch {}

  const name = randomName(filename);
  const blob = await put(name, buffer, {
    access: "public",
    contentType,
    addRandomSuffix: false,
  });

  const expireHours = Number(process.env.EXPIRE_HOURS || 6);
  return res.status(200).json({
    url: process.env.PUBLIC_BASE_URL ? `${process.env.PUBLIC_BASE_URL.replace(/\/$/, '')}/f/${blob.pathname}` : blob.url,
    pathname: blob.pathname,
    size: buffer.length,
    expires: `${expireHours} jam`,
  });
}
