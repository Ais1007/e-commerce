'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { StockBadge } from '@/components/store/StatusBadge';
import { formatIDR } from '@/lib/format';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ProductDetailClientProps {
  product: Product;
  related: Product[];
}

export function ProductDetailClient({ product, related }: ProductDetailClientProps) {
  const router = useRouter();
  const { addToCart } = useStore();
  const gallery = product.gallery.length > 0 ? product.gallery : [product.imageUrl];
  const [selectedImage, setSelectedImage] = useState(gallery[0]);
  const [qty, setQty] = useState(1);

  const outOfStock = product.stock <= 0;

  function handleAddToCart() {
    addToCart(product, qty);
  }

  function handleBuyNow() {
    const ok = addToCart(product, qty);
    if (ok) {
      router.push('/checkout');
    }
  }

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-variant">
          <Link href="/" className="font-label text-label-sm hover:text-light-primary transition-colors">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <Link href="/#katalog" className="font-label text-label-sm hover:text-light-primary transition-colors">
            {product.categoryName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="font-label text-label-sm text-light-on-surface">{product.name}</span>
        </nav>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="bg-light-surface-container-lowest rounded-lg shadow-sm border border-light-outline-variant overflow-hidden">
              <ProductImage
                src={selectedImage}
                alt={product.name}
                fallbackTitle={product.name}
                className="w-full h-80 sm:h-96 object-cover"
              />
            </div>

            {gallery.length > 1 ? (
              <div className="grid grid-cols-4 gap-gutter-sm">
                {gallery.slice(0, 4).map((img, idx) => {
                  const active = selectedImage === img;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className={cn(
                        'bg-light-surface-container-lowest rounded-sm overflow-hidden transition-colors',
                        active
                          ? 'border-2 border-light-primary shadow-sm'
                          : 'border border-light-outline-variant hover:border-light-primary'
                      )}
                    >
                      <ProductImage
                        src={img}
                        alt={`${product.name} tampilan ${idx + 1}`}
                        className="w-full h-20 object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm p-gutter-lg flex flex-col gap-gutter-lg mt-gutter-sm">
              <div className="flex flex-col gap-gutter-sm">
                <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
                  Deskripsi &amp; Spesifikasi Teknis
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
                  {product.description}
                </p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="bg-light-surface-container-low rounded-sm p-gutter-md flex flex-col gap-gutter-xs"
                  >
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      {spec.label}
                    </dt>
                    <dd className="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {product.categoryName}
                </span>
                <StockBadge stock={product.stock} />
              </div>

              <h1 className="font-headline text-headline-lg font-bold text-light-on-surface text-balance">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Harga OTR Jakarta
                </span>
                <span className="font-headline text-headline-lg font-bold text-light-primary tabular-nums">
                  {formatIDR(product.price)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center justify-between">
                <label htmlFor="detail-qty-input" className="font-label text-label-lg text-light-on-surface">
                  Jumlah Unit
                </label>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Maks. {product.stock} unit
                </span>
              </div>

              <div className="flex items-center justify-between gap-gutter-md">
                <div className="inline-flex items-center border border-light-outline-variant rounded-sm bg-light-surface-container-lowest overflow-hidden">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah pembelian"
                    disabled={outOfStock || qty <= 1}
                    onClick={() => setQty((v) => Math.max(1, v - 1))}
                    className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    id="detail-qty-input"
                    type="text"
                    readOnly
                    value={outOfStock ? 0 : qty}
                    aria-label="Jumlah pembelian"
                    className="w-14 h-10 text-center border-0 border-x border-light-outline-variant bg-transparent font-mono text-mono-md font-bold text-light-on-surface tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Tambah jumlah pembelian"
                    disabled={outOfStock || qty >= product.stock}
                    onClick={() => setQty((v) => Math.min(product.stock, v + 1))}
                    className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-col items-end">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Subtotal
                  </span>
                  <span className="font-mono text-mono-md font-bold text-light-on-surface tabular-nums">
                    {formatIDR(outOfStock ? 0 : qty * product.price)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg transition-colors hover:bg-light-primary-container disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant"
              >
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                <span>{outOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}</span>
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-light-secondary text-light-on-secondary rounded-sm font-label text-label-lg transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                <span>Beli Sekarang via Midtrans</span>
              </button>
            </div>

            <div className="bg-light-surface-container-low rounded-sm p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <ShieldCheck className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span className="font-label text-label-lg text-light-on-surface">
                  Validasi Harga &amp; Stok Server
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Harga dan ketersediaan stok divalidasi ulang di server saat order dibuat sebelum token pembayaran Midtrans Snap diterbitkan.
              </p>
            </div>
          </aside>
        </section>

        <section className="flex flex-col gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
              Unit &amp; Aksesori Pendukung
            </h2>
            <Link href="/#katalog" className="font-label text-label-lg text-light-primary hover:underline">
              Lihat Semua Katalog
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                className="group flex flex-col justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-light-primary transition-[transform,box-shadow,border-color] duration-200 overflow-hidden"
              >
                <div>
                  <div className="overflow-hidden border-b border-light-outline-variant bg-light-surface-container">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackTitle={item.name}
                      className="w-full h-40 object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-gutter-md flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {item.categoryName}
                    </span>
                    <h3 className="font-title text-title-md font-semibold text-light-on-surface">
                      {item.name}
                    </h3>
                  </div>
                </div>
                <div className="px-gutter-md pb-gutter-md">
                  <p className="font-mono text-mono-md font-bold text-light-primary tabular-nums">
                    {formatIDR(item.price)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
