import { randomUUID } from 'node:crypto';

import {
  authorizeAdminMutation,
  jsonError,
  parseProduct,
  readJsonBody,
} from '@/lib/admin-api';
import { updateSiteContent } from '@/lib/site-content';
import type { Product } from '@/types/site';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  const productDetails = parseProduct(body.data);
  if (!productDetails) {
    return jsonError('Check the product fields and use an uploaded or existing site image.', 400);
  }

  const product: Product = { id: randomUUID(), ...productDetails };
  await updateSiteContent((current) => ({ ...current, products: [...current.products, product] }));
  return Response.json({ product }, { status: 201 });
}
