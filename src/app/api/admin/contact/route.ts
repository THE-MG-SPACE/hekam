import {
  authorizeAdminMutation,
  isRecord,
  jsonError,
  readJsonBody,
} from '@/lib/admin-api';
import { updateSiteContent } from '@/lib/site-content';
import type { ContactInfo } from '@/types/site';

export const runtime = 'nodejs';

function validHttpsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 1000) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function parseContact(value: unknown): ContactInfo | null {
  if (!isRecord(value)) return null;

  const mapEmbedUrl = typeof value.mapEmbedUrl === 'string' ? value.mapEmbedUrl.trim() : '';
  const mapLink = typeof value.mapLink === 'string' ? value.mapLink.trim() : '';
  if (
    typeof value.address !== 'string' ||
    typeof value.phone !== 'string' ||
    typeof value.whatsapp !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.instagram !== 'string' ||
    typeof value.weekdayHours !== 'string' ||
    typeof value.sundayHours !== 'string' ||
    !validHttpsUrl(mapEmbedUrl) ||
    !validHttpsUrl(mapLink)
  ) {
    return null;
  }

  const contact: ContactInfo = {
    address: value.address.trim(),
    phone: value.phone.trim(),
    whatsapp: value.whatsapp.trim(),
    email: value.email.trim(),
    instagram: value.instagram.trim(),
    weekdayHours: value.weekdayHours.trim(),
    sundayHours: value.sundayHours.trim(),
    mapEmbedUrl,
    mapLink,
  };
  const phoneDigits = contact.phone.replace(/\D/g, '');
  const whatsappDigits = contact.whatsapp.replace(/\D/g, '');

  if (!contact.address || contact.address.length > 1000) return null;
  if (phoneDigits.length < 8 || phoneDigits.length > 15 || whatsappDigits.length < 8 || whatsappDigits.length > 15) return null;
  if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) return null;
  if (contact.email.length > 254 || contact.instagram.length > 1000) return null;
  if (contact.instagram && !validHttpsUrl(contact.instagram)) return null;
  if (contact.weekdayHours.length > 120 || contact.sundayHours.length > 120) return null;

  return contact;
}

export async function PUT(request: Request) {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  const contact = parseContact(body.data);
  if (!contact) return jsonError('Check the contact, opening-hours, and HTTPS map/social URL fields.', 400);

  await updateSiteContent((current) => ({ ...current, contact }));
  return Response.json({ contact });
}
