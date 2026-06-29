import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { jsonErrorFromZod, jsonOk } from '@/lib/apiResponse';
import { getCatalogSettings, updateCatalogSettings } from '@/lib/catalogSettings';

export const runtime = 'nodejs';

const settingsSchema = z.object({
  procurementModeEnabled: z.boolean(),
});

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const settings = await getCatalogSettings();
  return jsonOk({ settings });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErrorFromZod(parsed.error);
  }

  const settings = await updateCatalogSettings(parsed.data);
  return jsonOk({ settings });
}
