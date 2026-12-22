import { del } from '@vercel/blob';
import { readVideos, writeVideos, isAdmin, json, GROUPS } from './_lib.js';

// Public: the list of videos added from the admin page
export async function GET() {
  try { return json(await readVideos()); }
  catch { return json([]); }
}

// Admin only: check the password, add a video, or delete one
export async function POST(request) {
  if (!isAdmin(request.headers.get('x-admin-password'))) return json({ error: 'Wrong password' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  if (body.action === 'check') return json({ ok: true });

  const videos = await readVideos();
  if (body.action === 'add') {
    const v = body.video || {};
    const isBlob = u => typeof u === 'string' && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(u);
    if (!isBlob(v.src)) return json({ error: 'Upload the video first' }, 400);
    if (!GROUPS.includes(v.k)) return json({ error: 'Pick a category' }, 400);
    const t = String(v.t || '').trim().slice(0, 120);
    if (!t) return json({ error: 'Give the video a title' }, 400);
    const item = {
      id: crypto.randomUUID(), src: v.src, poster: isBlob(v.poster) ? v.poster : '',
      t, c: String(v.c || '').trim().slice(0, 140), k: v.k,
      d: String(v.d || '').slice(0, 8), tall: !!v.tall, added: new Date().toISOString(),
    };
    videos.push(item);
    await writeVideos(videos);
    return json({ ok: true, video: item });
  }
  if (body.action === 'delete') {
    const item = videos.find(x => x.id === body.id);
    if (!item) return json({ error: 'Not found' }, 404);
    await writeVideos(videos.filter(x => x.id !== body.id));
    await del([item.src, item.poster].filter(Boolean)).catch(() => {});
    return json({ ok: true });
  }
  return json({ error: 'Unknown action' }, 400);
}
