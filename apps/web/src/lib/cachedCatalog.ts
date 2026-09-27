import 'server-only';

import { unstable_cache } from 'next/cache';
import { Locale } from '@plumbing/db';
import { getCatalogCategories } from '@plumbing/catalog/catalogData';
import { buildCatalogVersion } from '@plumbing/catalog/catalogVersion';
import { getCatalogSettings } from '@/lib/catalogSettings';
import { PUBLIC_CATALOG_TAG, PUBLIC_CATALOG_SETTINGS_TAG } from '@/lib/catalogCacheInvalidation';

// Admin writes expire these entries immediately. The ten-minute fallback also
// picks up changes made by external import tools or another deployment.
const REVALIDATE_SECONDS = 10 * 60;

export const getCachedCatalog = unstable_cache(
  async (locale: Locale) => {
    const categories = await getCatalogCategories(locale);
    return { categories, version: buildCatalogVersion(categories) };
  },
  ['avant-public-catalog-v1'],
  { tags: [PUBLIC_CATALOG_TAG], revalidate: REVALIDATE_SECONDS }
);

export const getCachedCatalogSettings = unstable_cache(
  getCatalogSettings,
  ['avant-public-catalog-settings-v1'],
  { tags: [PUBLIC_CATALOG_SETTINGS_TAG], revalidate: REVALIDATE_SECONDS }
);
