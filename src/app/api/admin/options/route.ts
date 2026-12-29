import { authorizeAdminMutation, isRecord, jsonError, readJsonBody } from '@/lib/admin-api';
import { updateSiteContent } from '@/lib/site-content';

export const runtime = 'nodejs';

type OptionType = 'brands' | 'categories';

export async function POST(request: Request) {
  return mutateOption(request, 'add');
}

export async function PUT(request: Request) {
  return mutateOption(request, 'rename');
}

export async function DELETE(request: Request) {
  return mutateOption(request, 'delete');
}

async function mutateOption(request: Request, action: 'add' | 'rename' | 'delete') {
  const unauthorized = await authorizeAdminMutation(request);
  if (unauthorized) return unauthorized;

  const body = await readJsonBody(request);
  if ('error' in body) return body.error;
  if (!isRecord(body.data) || (body.data.type !== 'brands' && body.data.type !== 'categories')) {
    return jsonError('Choose a valid brand or category list.', 400);
  }

  const type: OptionType = body.data.type;
  const value = typeof body.data.value === 'string' ? body.data.value.trim() : '';
  const newValue = typeof body.data.newValue === 'string' ? body.data.newValue.trim() : '';
  if (!value || value.length > 60 || (action === 'rename' && (!newValue || newValue.length > 60))) {
    return jsonError('Option names must contain 1 to 60 characters.', 400);
  }

  let failure: Response | undefined;
  await updateSiteContent((current) => {
    const options = current[type];
    if (action === 'add') {
      if (options.some((option) => option.toLowerCase() === value.toLowerCase())) {
        failure = jsonError('That option already exists.', 409);
        return current;
      }
      return { ...current, [type]: [...options, value] };
    }

    if (!options.includes(value)) {
      failure = jsonError('Option not found.', 404);
      return current;
    }

    if (action === 'rename') {
      if (options.some((option) => option !== value && option.toLowerCase() === newValue.toLowerCase())) {
        failure = jsonError('That option already exists.', 409);
        return current;
      }
      const field = type === 'brands' ? 'brand' : 'category';
      return {
        ...current,
        [type]: options.map((option) => option === value ? newValue : option),
        products: current.products.map((product) => product[field] === value
          ? { ...product, [field]: newValue }
          : product),
      };
    }

    if (current.products.some((product) => product[type === 'brands' ? 'brand' : 'category'] === value)) {
      failure = jsonError('This option is used by products. Reassign those products before deleting it.', 409);
      return current;
    }
    return { ...current, [type]: options.filter((option) => option !== value) };
  });

  if (failure) return failure;
  return Response.json({ updated: true });
}
