import { changeAdminPassword, clearAdminSessionCookie } from '@/lib/admin-auth';
import {
  authorizeAdminMutation,
  isRecord,
  jsonError,
  readJsonBody,
} from '@/lib/admin-api';

export const runtime = 'nodejs';

export async function PUT(request: Request) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  if (
    !isRecord(body.data) ||
    typeof body.data.currentPassword !== 'string' ||
    typeof body.data.newPassword !== 'string'
  ) {
    return jsonError('Enter your current password and a new password.', 400);
  }

  const { currentPassword, newPassword } = body.data;
  if (currentPassword.length > 1024 || newPassword.length > 1024) {
    return jsonError('Password must be 1024 characters or fewer.', 400);
  }
  if (newPassword.length < 12) {
    return jsonError('New password must be at least 12 characters.', 400);
  }
  if (currentPassword === newPassword) {
    return jsonError('Choose a new password different from your current password.', 400);
  }

  if (!(await changeAdminPassword(currentPassword, newPassword))) {
    return jsonError('Current password is incorrect.', 401);
  }

  return Response.json(
    { changed: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': clearAdminSessionCookie(),
      },
    },
  );
}
