import 'server-only';

import { Prisma, prisma } from '@plumbing/db';
import { invalidatePublicCatalogSettings } from '@/lib/catalogCacheInvalidation';

export type CatalogSettings = {
  procurementModeEnabled: boolean;
};

const CATALOG_SETTINGS_KEY = 'catalog';

export const DEFAULT_CATALOG_SETTINGS: CatalogSettings = {
  procurementModeEnabled: false,
};

type SettingRow = {
  value: unknown;
};

const isMissingSettingsTableError = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2010' &&
  typeof error.meta?.code === 'string' &&
  error.meta.code === '42P01';

const parseCatalogSettings = (value: unknown): CatalogSettings => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return DEFAULT_CATALOG_SETTINGS;
  }

  const raw = value as Record<string, unknown>;
  return {
    procurementModeEnabled:
      typeof raw.procurementModeEnabled === 'boolean'
        ? raw.procurementModeEnabled
        : DEFAULT_CATALOG_SETTINGS.procurementModeEnabled,
  };
};

export const getCatalogSettings = async (): Promise<CatalogSettings> => {
  let rows: SettingRow[] = [];
  try {
    rows = await prisma.$queryRaw<SettingRow[]>`
      SELECT "value"
      FROM "AppSetting"
      WHERE "key" = ${CATALOG_SETTINGS_KEY}
      LIMIT 1
    `;
  } catch (error) {
    if (isMissingSettingsTableError(error)) {
      return DEFAULT_CATALOG_SETTINGS;
    }
    throw error;
  }

  if (!rows[0]) {
    return DEFAULT_CATALOG_SETTINGS;
  }

  return parseCatalogSettings(rows[0].value);
};

export const updateCatalogSettings = async (
  patch: Partial<CatalogSettings>
): Promise<CatalogSettings> => {
  const current = await getCatalogSettings();
  const next: CatalogSettings = {
    ...current,
    ...patch,
  };

  await prisma.$executeRaw`
    INSERT INTO "AppSetting" ("key", "value", "updatedAt")
    VALUES (
      ${CATALOG_SETTINGS_KEY},
      CAST(${JSON.stringify(next)} AS jsonb),
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("key")
    DO UPDATE SET
      "value" = EXCLUDED."value",
      "updatedAt" = CURRENT_TIMESTAMP
  `;

  invalidatePublicCatalogSettings();
  return next;
};
