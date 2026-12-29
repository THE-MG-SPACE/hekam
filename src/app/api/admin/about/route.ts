import { authorizeAdminMutation, isRecord, jsonError, readJsonBody } from '@/lib/admin-api';
import { sanitizeAboutHtml } from '@/lib/about-html';
import { updateSiteContent } from '@/lib/site-content';

export const runtime = 'nodejs';

const maxAboutHtmlLength = 30_000;

export async function PUT(request: Request) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  if (!isRecord(body.data) || typeof body.data.html !== 'string' || body.data.html.length > maxAboutHtmlLength) {
    return jsonError(`About Us HTML must be text no longer than ${maxAboutHtmlLength.toLocaleString()} characters.`, 400);
  }

  const aboutHtml = sanitizeAboutHtml(body.data.html);
  await updateSiteContent((current) => ({ ...current, aboutHtml }));
  return Response.json({ aboutHtml });
}
