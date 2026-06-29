import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCatalogSettings, updateCatalogSettings } from '@/lib/catalogSettings';
import { jsonErrorFromZod, jsonOk } from '@/lib/apiResponse';

export const runtime = 'nodejs';

const settingsSchema = z.object({
  procurementModeEnabled: z.boolean(),
});

export async function GET() {
  const settings = await getCatalogSettings();
  return NextResponse.json(settings, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErrorFromZod(parsed.error);
  }

  const settings = await updateCatalogSettings(parsed.data);
  return jsonOk({ settings }, { headers: { 'Cache-Control': 'no-store' } });
}
