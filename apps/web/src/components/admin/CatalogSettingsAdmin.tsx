'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ExternalLink, FileText, Loader2, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminPageShell } from './admin-ui';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { CatalogSettings } from '@/lib/catalogSettings';

type Props = {
  initialSettings: CatalogSettings;
};

export default function CatalogSettingsAdmin({ initialSettings }: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [isSaving, setIsSaving] = useState(false);

  const updateProcurementMode = async (enabled: boolean) => {
    if (isSaving) return;

    const previous = settings;
    setSettings({ ...settings, procurementModeEnabled: enabled });
    setIsSaving(true);

    try {
      const response = await fetch('/api/catalog/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ procurementModeEnabled: enabled }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(payload?.message || 'Не удалось сохранить настройки.');
      }

      const payload = (await response.json()) as { settings?: CatalogSettings };
      if (payload.settings) {
        setSettings(payload.settings);
      }
      toastSuccess('Настройки каталога сохранены.');
    } catch (error) {
      setSettings(previous);
      toastError(error instanceof Error ? error.message : 'Не удалось сохранить настройки.');
    } finally {
      setIsSaving(false);
    }
  };

  const procurementModeEnabled = settings.procurementModeEnabled;

  return (
    <AdminPageShell
      title="Настройки каталога"
      subtitle="Управление публичным каталогом и экспортом товарной базы."
      actions={
        <Button asChild variant="outline" className="rounded-md">
          <Link href="/">
            <ArrowLeft className="size-4" />
            <span>Назад в каталог</span>
          </Link>
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr),360px]">
        <section className="rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ShoppingCart className="size-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">Режим закупок</h2>
                <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                  Когда режим включен, в публичном каталоге появляются добавление товаров,
                  нижняя корзина и отправка заявки менеджеру. Когда выключен, каталог
                  работает в текущем обычном режиме.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={procurementModeEnabled}
              disabled={isSaving}
              onClick={() => updateProcurementMode(!procurementModeEnabled)}
              className={cn(
                'relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-60',
                procurementModeEnabled
                  ? 'border-primary bg-primary'
                  : 'border-border bg-muted'
              )}
            >
              <span
                className={cn(
                  'inline-block size-6 rounded-full bg-white shadow-sm transition',
                  procurementModeEnabled ? 'translate-x-7' : 'translate-x-1'
                )}
              />
            </button>
          </div>
          <div className="mt-5 flex items-center gap-2 text-sm">
            {isSaving ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
            <span className={procurementModeEnabled ? 'font-semibold text-primary' : 'text-muted-foreground'}>
              {procurementModeEnabled ? 'Включено для всех пользователей' : 'Выключено'}
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brandTint/30 text-foreground">
                <FileText className="size-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">Экспорт PDF</h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  Сформировать клиентский каталог со всеми активными товарами, фото,
                  описаниями и ценами.
                </p>
              </div>
            </div>
            <Button asChild className="w-full rounded-md">
              <a href="/catalog-settings/print?print=1" target="_blank" rel="noreferrer">
                <FileText className="size-4" />
                <span>Экспортировать в PDF</span>
                <ExternalLink className="size-4" />
              </a>
            </Button>
          </div>
        </section>
      </div>
    </AdminPageShell>
  );
}
