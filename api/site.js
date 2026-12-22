import { del } from '@vercel/blob';
import { readSite, writeSite, isAdmin, json } from './_lib.js';

const MEMBERS = ['alkhayr', 'uwaymir'];
const isBlob = u => typeof u === 'string' && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(u);

// Public: site settings (team photos)
export async function GET() {
  try { return json(await readSite()); }
  catch { return json({ team: {} }); }
}

// Admin only: set or clear a team member's photo
export async function POST(request) {
  if (!isAdmin(request.headers.get('x-admin-password'))) return json({ error: 'Wrong password' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  if (!MEMBERS.includes(body.member)) return json({ error: 'Unknown team member' }, 400);
  const site = await readSite();
  const old = site.team[body.member];
  if (body.action === 'setPhoto') {
    if (!isBlob(body.url)) return json({ error: 'Upload the photo first' }, 400);
    site.team[body.member] = body.url;
  } else if (body.action === 'clearPhoto') {
    delete site.team[body.member];
  } else return json({ error: 'Unknown action' }, 400);
  await writeSite(site);
  if (old && old !== site.team[body.member]) await del(old).catch(() => {});
  return json({ ok: true, site });
}
