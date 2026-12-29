import {
  authorizeAdminMutation,
  jsonError,
  parseProduct,
  readJsonBody,
} from '@/lib/admin-api';
import { updateSiteContent } from '@/lib/site-content';
import type { Product } from '@/types/site';

export const runtime = 'nodejs';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  const productDetails = parseProduct(body.data);
  if (!productDetails) {
    return jsonError('Check the product fields and use an uploaded or existing site image.', 400);
  }

  const { id } = await context.params;
  let updatedProduct: Product | undefined;
  await updateSiteContent((current) => {
    const products = current.products.map((product) => {
      if (product.id !== id) return product;
      updatedProduct = { id, ...productDetails };
      return updatedProduct;
    });
    return { ...current, products };
  });

  if (!updatedProduct) return jsonError('Product not found.', 404);
  return Response.json({ product: updatedProduct });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  let found = false;
  await updateSiteContent((current) => {
    const products = current.products.filter((product) => {
      if (product.id === id) found = true;
      return product.id !== id;
    });
    return { ...current, products };
  });

  if (!found) return jsonError('Product not found.', 404);
  return Response.json({ deleted: true });
}
