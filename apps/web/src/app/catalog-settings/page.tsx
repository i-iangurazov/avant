import type { Metadata } from 'next';
import { getCatalogSettings } from '@/lib/catalogSettings';
import CatalogSettingsAdmin from '@/components/admin/CatalogSettingsAdmin';

export const metadata: Metadata = {
  title: 'Настройки каталога',
};

export default async function PublicCatalogSettingsPage() {
  const settings = await getCatalogSettings();
  return <CatalogSettingsAdmin initialSettings={settings} />;
}
