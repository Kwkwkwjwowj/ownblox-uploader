import { list, del } from "@vercel/blob";

export default async function handler(req, res) {
  const expireHours = Number(process.env.EXPIRE_HOURS || 6);
  const cutoff = Date.now() - expireHours * 60 * 60 * 1000;
  let cursor;
  let deleted = 0;
  do {
    const page = await list({ cursor, limit: 1000 });
    const old = page.blobs.filter((b) => new Date(b.uploadedAt).getTime() < cutoff);
    if (old.length) {
      await del(old.map((b) => b.url));
      deleted += old.length;
    }
    cursor = page.cursor;
  } while (cursor);
  console.log(`[cleanup] ${deleted} file expired dihapus (>${expireHours} jam)`);
  return res.status(200).json({ deleted, expireHours });
}
