import { handleUpload } from '@vercel/blob/client';
import { isAdmin, json } from './_lib.js';

// Hands the admin page a short-lived token so the browser uploads straight to Vercel Blob
export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  try {
    const result = await handleUpload({
      body, request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let pw = '';
        try { pw = JSON.parse(clientPayload || '{}').password; } catch {}
        if (!isAdmin(pw)) throw new Error('Wrong password');
        return {
          allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return json(result);
  } catch (e) {
    return json({ error: e.message || 'Upload refused' }, 400);
  }
}
