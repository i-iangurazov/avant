import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Locale, UserRole } from '@plumbing/db';
import { getCatalogCategories } from '@plumbing/catalog/catalogData';
import { formatPrice } from '@plumbing/catalog/format';
import { getSessionUser } from '@/lib/auth/session';
import AdminForbidden from '@/components/admin/AdminForbidden';
import CatalogPrintActions from '@/components/admin/CatalogPrintActions';

export const metadata: Metadata = {
  title: 'Каталог товаров — PDF',
};

const currencyLabel = 'сом';

export default async function CatalogPrintPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  if (user.role !== UserRole.ADMIN) {
    return <AdminForbidden />;
  }

  const categories = await getCatalogCategories(Locale.ru);
  const productCount = categories.reduce((sum, category) => sum + category.products.length, 0);
  const generatedAt = new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-white text-slate-950">
      <CatalogPrintActions />
      <main className="mx-auto max-w-5xl px-6 py-8 print:max-w-none print:px-0 print:py-0">
        <style>{`
          @page {
            size: A4;
            margin: 14mm;
          }

          @media print {
            body {
              background: #ffffff !important;
            }

            .catalog-product {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }

          .catalog-products {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
          }

          @media (max-width: 900px) {
            .catalog-products {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media (max-width: 640px) {
            .catalog-products {
              grid-template-columns: 1fr;
            }
          }

          @media print {
            .catalog-products {
              grid-template-columns: repeat(3, minmax(0, 1fr));
              gap: 8px;
            }
          }
        `}</style>

        <section className="mb-8 rounded-2xl border border-slate-200 bg-slate-50/60 px-6 py-6 print:rounded-none print:border-0 print:bg-white print:px-0 print:pt-0">
          <div className="flex items-start justify-between gap-6">
            <div>
              <Image
                src="/avantech/avant-logo.png"
                alt="Avantech Plumbing"
                width={180}
                height={45}
                className="h-12 w-auto"
                priority
              />
              <h1 className="mt-6 text-3xl font-bold tracking-normal text-slate-950">
                Каталог товаров
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Актуальная подборка активных товаров с вариантами и ценами.
              </p>
            </div>
            <div className="min-w-40 rounded-xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm print:shadow-none">
              <div className="text-xs uppercase text-slate-500">Дата</div>
              <div className="mt-1 text-sm font-semibold">{generatedAt}</div>
              <div className="mt-3 text-xs uppercase text-slate-500">Товаров</div>
              <div className="mt-1 text-sm font-semibold">{productCount}</div>
            </div>
          </div>
        </section>

        <div className="space-y-8">
          {categories.map((category) => (
            <section key={category.id} className="catalog-category">
              <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-slate-200 pb-2">
                <h2 className="text-xl font-bold text-slate-950">{category.name}</h2>
                <span className="text-xs font-semibold uppercase text-slate-500">
                  {category.products.length} товаров
                </span>
              </div>

              <div className="catalog-products">
                {category.products.map((product) => {
                  const subcategory = category.subcategories.find(
                    (item) => item.id === product.subcategoryId
                  );
                  return (
                    <article
                      key={product.id}
                      className="catalog-product overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm print:rounded-lg print:shadow-none"
                    >
                      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-50">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-contain p-3"
                          />
                        ) : (
                          <span className="text-[10px] font-semibold uppercase text-slate-400">
                            Avant
                          </span>
                        )}
                      </div>
                      <div className="flex min-h-[170px] flex-col p-3 print:min-h-[150px] print:p-2.5">
                        {subcategory ? (
                          <div className="mb-2 w-fit rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">
                            {subcategory.name}
                          </div>
                        ) : null}
                        <h3 className="line-clamp-3 text-sm font-bold leading-5 text-slate-950">
                          {product.name}
                        </h3>
                        {product.description ? (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600">
                            {product.description}
                          </p>
                        ) : null}
                        <div className="mt-auto grid gap-1.5 pt-3">
                          {product.variants.map((variant) => (
                            <div
                              key={variant.id}
                              className="grid grid-cols-[minmax(0,1fr),auto] items-start gap-2 rounded-md bg-slate-50 px-2.5 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="line-clamp-2 font-medium leading-4 text-slate-700">
                                  {variant.label}
                                </span>
                                {variant.sku ? (
                                  <span className="mt-0.5 block text-[10px] text-slate-500">
                                    SKU {variant.sku}
                                  </span>
                                ) : null}
                              </div>
                              <div className="whitespace-nowrap text-right font-bold text-slate-950">
                                {formatPrice(variant.price, 'ru', currencyLabel)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
