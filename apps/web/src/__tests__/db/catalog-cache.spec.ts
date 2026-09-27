import { afterEach, describe, expect, it, vi } from 'vitest';
import { Locale, prisma } from '@plumbing/db';
import * as catalogData from '@plumbing/catalog/catalogData';
import { GET as catalog } from '@/app/api/catalog/route';
import { GET as version } from '@/app/api/catalog/version/route';
import { GET as publicSettings, PATCH as patchSettings } from '@/app/api/catalog/settings/route';
import { PATCH as patchCategory } from '@/app/api/admin/taxonomy/categories/[id]/route';
import { PATCH as patchProduct } from '@/app/api/admin/products/[id]/route';
import { withCatalogMutation } from '@/lib/catalogCacheInvalidation';
import { createAdminSession, createCategory, createProduct, createVariant } from './helpers';
import { cacheState } from './cacheMock';

const readCatalog = async (locale = 'ru') =>
  (await catalog(new Request(`http://localhost/api/catalog?locale=${locale}`))).json();
const readVersion = async (locale = 'ru') =>
  (await version(new Request(`http://localhost/api/catalog/version?locale=${locale}`))).json();
const patch = (path: string, body: unknown, token?: string) => new Request(`http://localhost${path}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', ...(token ? { cookie: `session=${token}` } : {}) },
  body: JSON.stringify(body),
});

afterEach(() => vi.restoreAllMocks());

describe('public catalog caching with real database writes', () => {
  it('shares the catalog and version read while keeping locales separate', async () => {
    const category = await createCategory({ name: 'Трубы' });
    await prisma.categoryTranslation.create({ data: { categoryId: category.id, locale: Locale.en, name: 'Pipes' } });
    const query = vi.spyOn(catalogData, 'getCatalogCategories');
    const ru = await readCatalog();
    expect(await readVersion()).toEqual({ version: ru.version });
    expect(query).toHaveBeenCalledTimes(1);
    const en = await readCatalog('en');
    expect(en.categories[0].name).toBe('Pipes');
    expect(ru.categories[0].name).toBe('Трубы');
    expect(query).toHaveBeenCalledTimes(2);
    expect(await readVersion('invalid')).toEqual({ version: en.version });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('expires every locale after a category edit and preserves unauthorized cache reads', async () => {
    const { token } = await createAdminSession();
    const category = await createCategory({ name: 'Before' });
    const ru = await readCatalog();
    const en = await readCatalog('en');
    const response = await patchCategory(patch('/api/admin/taxonomy/categories/x', { name: 'After' }, token), {
      params: Promise.resolve({ id: category.id }),
    });
    expect(response.status).toBe(200);
    expect((await readCatalog()).categories[0].name).toBe('After');
    expect((await readVersion()).version).not.toBe(ru.version);
    expect((await readVersion('en')).version).not.toBe(en.version);
    const query = vi.spyOn(catalogData, 'getCatalogCategories');
    const denied = await patchCategory(patch('/api/admin/taxonomy/categories/x', { name: 'Denied' }), {
      params: Promise.resolve({ id: category.id }),
    });
    expect(denied.status).toBe(401);
    expect((await readCatalog()).categories[0].name).toBe('After');
    expect(query).not.toHaveBeenCalled();
  });

  it('shows new prices and a matching version only after a product transaction finishes', async () => {
    const { token } = await createAdminSession();
    const category = await createCategory({ name: 'Pipes' });
    const product = await createProduct({ categoryId: category.id, name: 'Pipe' });
    await createVariant({ productId: product.id, label: '20mm', price: 100 });
    const before = await readCatalog();
    const response = await patchProduct(patch('/api/admin/products/x', {
      name: 'Pipe', categoryId: category.id, variants: [{ label: '20mm', price: 250 }],
    }, token), { params: Promise.resolve({ id: product.id }) });
    expect(response.status).toBe(200);
    const after = await readCatalog();
    expect(after.categories[0].products[0].variants[0].price).toBe(250);
    expect(after.version).not.toBe(before.version);
    expect(await readVersion()).toEqual({ version: after.version });
  });

  it('invalidates after a partial write fails rather than serving the older catalog', async () => {
    const category = await createCategory({ name: 'Before' });
    await readCatalog();
    await expect(withCatalogMutation(async () => {
      await prisma.categoryTranslation.update({
        where: { categoryId_locale: { categoryId: category.id, locale: Locale.ru } },
        data: { name: 'Partial import' },
      });
      expect(cacheState.invalidations).toHaveLength(0);
      throw new Error('import failed');
    })).rejects.toThrow('import failed');
    expect((await readCatalog()).categories[0].name).toBe('Partial import');
  });

  it('shares public settings reads and refreshes after the existing settings write', async () => {
    const before = await (await publicSettings()).json();
    // A direct write leaves the existing cache entry intact until the app invalidates it.
    await prisma.appSetting.upsert({
      where: { key: 'catalog' },
      create: { key: 'catalog', value: { procurementModeEnabled: !before.procurementModeEnabled } },
      update: { value: { procurementModeEnabled: !before.procurementModeEnabled } },
    });
    expect(await (await publicSettings()).json()).toEqual(before);
    const response = await patchSettings(patch('/api/catalog/settings', {
      procurementModeEnabled: !before.procurementModeEnabled,
    }));
    expect(response.status).toBe(200);
    expect(await (await publicSettings()).json()).toEqual({ procurementModeEnabled: !before.procurementModeEnabled });
  });
});
