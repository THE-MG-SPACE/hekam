import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { getUploadsDirectory } from '@/lib/site-content';

export const runtime = 'nodejs';

const imageTypes: Record<string, string> = {
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  if (!/^[0-9a-f-]{36}\.(?:png|jpe?g|webp|gif)$/.test(filename)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const directory = await getUploadsDirectory();
    const image = await readFile(join(directory, filename));
    const extension = filename.split('.').at(-1) ?? '';
    return new Response(new Uint8Array(image), {
      headers: {
        'Content-Type': imageTypes[extension],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return new Response('Not found', { status: 404 });
    }
    throw error;
  }
}
