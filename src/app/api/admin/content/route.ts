import { authorizeAdminRead } from '@/lib/admin-api';
import { readSiteContent } from '@/lib/site-content';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const unauthorized = await authorizeAdminRead(request);
  if (unauthorized) return unauthorized;

  return Response.json(await readSiteContent(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
