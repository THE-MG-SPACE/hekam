import { hasValidAdminSession, isSameOriginRequest } from '@/lib/admin-auth';
import type { Product } from '@/types/site';

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function authorizeAdminMutation(request: Request) {
  if (!(await hasValidAdminSession(request))) {
    return jsonError('Sign in to manage site content.', 401);
  }
  if (!isSameOriginRequest(request)) {
    return jsonError('Cross-origin requests are not allowed.', 403);
  }
  return null;
}

export async function authorizeAdminRead(request: Request) {
  return (await hasValidAdminSession(request)) ? null : jsonError('Sign in to manage site content.', 401);
}

export async function readJsonBody(request: Request): Promise<{ data: unknown } | { error: Response }> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return { error: jsonError('Send the request as JSON.', 415) };
  }
  try {
    return { data: await request.json() };
  } catch {
    return { error: jsonError('Request body must be valid JSON.', 400) };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validImagePath(value: unknown): value is string {
  return typeof value === 'string' && (
    /^\/(?:products|gallery|branding)\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) ||
    /^\/api\/uploads\/[0-9a-f-]{36}\.(?:png|jpe?g|webp|gif)$/.test(value)
  );
}

export function parseProduct(value: unknown): Omit<Product, 'id'> | null {
  if (
    !isRecord(value) ||
    typeof value.title !== 'string' ||
    typeof value.brand !== 'string' ||
    typeof value.category !== 'string' ||
    typeof value.description !== 'string' ||
    !Array.isArray(value.tags) ||
    !value.tags.every((tag) => typeof tag === 'string') ||
    !validImagePath(value.image) ||
    (value.images !== undefined && (
      !Array.isArray(value.images) ||
      value.images.length < 1 ||
      value.images.length > 10 ||
      !value.images.every(validImagePath)
    )) ||
    typeof value.featured !== 'boolean'
  ) {
    return null;
  }

  const images = value.images === undefined ? [value.image] : value.images;
  if (new Set(images).size !== images.length || images[0] !== value.image) return null;

  const title = value.title.trim();
  const brand = value.brand.trim();
  const category = value.category.trim();
  const description = value.description.trim();
  const tags = value.tags.map((tag) => tag.trim()).filter(Boolean);

  if (!title || title.length > 120 || !brand || brand.length > 60 || !category || category.length > 60 || !description || description.length > 1500) {
    return null;
  }
  if (tags.length > 8 || tags.some((tag) => tag.length > 60)) return null;

  return { title, brand, category, description, tags, image: images[0], images, featured: value.featured };
}
