import { handleUpload } from "@vercel/blob/client";

// Jalur upload langsung (client upload): browser/bot minta token sebentar
// ke sini, lalu file dikirim LANGSUNG ke Vercel Blob tanpa lewat function.
// Ini yang membuat file >4,5 MB bisa naik (batas body function Vercel).
//
// Keamanan: token hanya diterbitkan kalau header x-upload-key cocok dengan
// env UPLOAD_KEY (kalau env itu diset). Callback "upload-completed" dari
// Vercel tidak membawa kunci itu, tapi handleUpload memverifikasi tanda
// tangannya sendiri, jadi callback tidak perlu dicek kunci.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body = req.body;
  if (!body || typeof body !== "object") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return res.status(400).json({ error: "Body bukan JSON" });
    }
  }

  const key = process.env.UPLOAD_KEY;
  if (key && body.type === "blob.generate-client-token" && req.headers["x-upload-key"] !== key) {
    return res.status(401).json({ error: "Kunci upload salah" });
  }

  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/*", "video/*", "audio/*"],
        maximumSizeInBytes: 100 * 1024 * 1024, // 100 MB
        addRandomSuffix: true,
        validUntil: Date.now() + 10 * 60 * 1000, // token berlaku 10 menit
      }),
      onUploadCompleted: async ({ blob }) => {
        console.log(`[client-upload] selesai: ${blob.pathname}`);
      },
    });
    return res.status(200).json(json);
  } catch (err) {
    console.log(`[client-upload] gagal: ${err.message}`);
    return res.status(400).json({ error: err.message });
  }
}
