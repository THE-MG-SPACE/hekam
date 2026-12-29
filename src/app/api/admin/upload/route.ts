import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { authorizeAdminMutation, jsonError } from '@/lib/admin-api';
import { getUploadsDirectory } from '@/lib/site-content';

export const runtime = 'nodejs';

const maxImageSize = 5 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function detectImageType(bytes: Uint8Array) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: 'image/png', extension: 'png' };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', extension: 'jpg' };
  }
  if (bytes.length >= 6 && (new TextDecoder().decode(bytes.subarray(0, 6)) === 'GIF87a' || new TextDecoder().decode(bytes.subarray(0, 6)) === 'GIF89a')) {
    return { mime: 'image/gif', extension: 'gif' };
  }
  if (
    bytes.length >= 12 &&
    new TextDecoder().decode(bytes.subarray(0, 4)) === 'RIFF' &&
    new TextDecoder().decode(bytes.subarray(8, 12)) === 'WEBP'
  ) {
    return { mime: 'image/webp', extension: 'webp' };
  }
  return null;
}

export async function POST(request: Request) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > maxImageSize + 64 * 1024) {
    return jsonError('Image must be 5 MB or smaller.', 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError('Choose a supported image file to upload.', 400);
  }

  const file = formData.get('file');
  if (!(file instanceof File) || !allowedTypes.has(file.type)) {
    return jsonError('Upload a JPEG, PNG, WebP, or GIF image.', 400);
  }
  if (!file.size || file.size > maxImageSize) {
    return jsonError('Image must be between 1 byte and 5 MB.', 413);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const imageType = detectImageType(bytes);
  if (!imageType || imageType.mime !== file.type) {
    return jsonError('The selected file contents do not match a supported image format.', 400);
  }

  const filename = `${randomUUID()}.${imageType.extension}`;
  const directory = await getUploadsDirectory();
  await writeFile(join(directory, filename), bytes, { flag: 'wx' });
  return Response.json({ image: `/api/uploads/${filename}` }, { status: 201 });
}
