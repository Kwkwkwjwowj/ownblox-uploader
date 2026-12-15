import { list } from "@vercel/blob";

// Link domain sendiri: /f/<namafile> -> stream file dari Blob
export default async function handler(req, res) {
  const name = req.query.name;
  if (!name || /[^a-zA-Z0-9._-]/.test(name)) return res.status(400).send("Nama file tidak valid");
  const page = await list({ prefix: name, limit: 1 });
  const blob = page.blobs.find((b) => b.pathname === name);
  if (!blob) return res.status(404).send("File tidak ditemukan / sudah expired");
  const upstream = await fetch(blob.url);
  if (!upstream.ok) return res.status(502).send("Gagal mengambil file");
  res.setHeader("content-type", upstream.headers.get("content-type") || "application/octet-stream");
  const len = upstream.headers.get("content-length");
  if (len) res.setHeader("content-length", len);
  res.setHeader("cache-control", "public, max-age=3600");
  const buffer = Buffer.from(await upstream.arrayBuffer());
  return res.status(200).send(buffer);
}
