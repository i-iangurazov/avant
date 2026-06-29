'use client';

import { useEffect } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CatalogPrintActions() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('print') !== '1') return;

    const timerId = window.setTimeout(() => {
      window.print();
    }, 400);

    return () => window.clearTimeout(timerId);
  }, []);

  return (
    <div className="print:hidden sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl justify-end px-4 py-3">
        <Button type="button" className="rounded-md" onClick={() => window.print()}>
          <Printer className="size-4" />
          <span>Печать / сохранить PDF</span>
        </Button>
      </div>
    </div>
  );
}
