import { revalidateTag } from 'next/cache';

export const PUBLIC_CATALOG_TAG = 'avant-public-catalog';
export const PUBLIC_CATALOG_SETTINGS_TAG = 'avant-public-catalog-settings';

export const invalidatePublicCatalog = () => {
  revalidateTag(PUBLIC_CATALOG_TAG, { expire: 0 });
};

export const invalidatePublicCatalogSettings = () => {
  revalidateTag(PUBLIC_CATALOG_SETTINGS_TAG, { expire: 0 });
};

// Run after authorization and validation. Invalidate after the write commits,
// including partial imports that fail after changing some catalog rows.
export const withCatalogMutation = async <T>(mutation: () => Promise<T>): Promise<T> => {
  try {
    return await mutation();
  } finally {
    invalidatePublicCatalog();
  }
};
