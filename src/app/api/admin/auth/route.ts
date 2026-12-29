import {
  clearAdminSessionCookie,
  createAdminSession,
  hasValidAdminSession,
  isSameOriginRequest,
  verifyAdminCredentials,
} from '@/lib/admin-auth';
import { isRecord, jsonError } from '@/lib/admin-api';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  return Response.json(
    { authenticated: await hasValidAdminSession(request) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonError('Cross-origin requests are not allowed.', 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Request body must be valid JSON.', 400);
  }

  if (!isRecord(body) || typeof body.username !== 'string' || typeof body.password !== 'string') {
    return jsonError('Enter a username and password.', 400);
  }
  if (body.username.length > 120 || body.password.length > 1024) {
    return jsonError('Invalid username or password.', 401);
  }
  if (!(await verifyAdminCredentials(body.username, body.password))) {
    return jsonError('Invalid username or password.', 401);
  }

  const session = await createAdminSession();
  return Response.json(
    { authenticated: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': session,
      },
    },
  );
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonError('Cross-origin requests are not allowed.', 403);
  }
  return Response.json(
    { authenticated: false },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': clearAdminSessionCookie(),
      },
    },
  );
}
