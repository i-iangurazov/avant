import type { Metadata } from 'next';
import { UserRole } from '@plumbing/db';
import { getCatalogSettings } from '@/lib/catalogSettings';
import { getSessionUser } from '@/lib/auth/session';
import AdminForbidden from '@/components/admin/AdminForbidden';
import CatalogSettingsAdmin from '@/components/admin/CatalogSettingsAdmin';

export const metadata: Metadata = {
  title: 'Настройки каталога — Админ',
};

export default async function CatalogSettingsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== UserRole.ADMIN) {
    return <AdminForbidden />;
  }

  const settings = await getCatalogSettings();
  return <CatalogSettingsAdmin initialSettings={settings} />;
}
