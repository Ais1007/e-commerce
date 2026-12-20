'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Car, Search, ShoppingCart } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { StockBadge } from '@/components/store/StatusBadge';
import { formatIDR } from '@/lib/format';
import { STITCH_IMAGES } from '@/lib/seed-data';
import type { Category, Product } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CatalogClientProps {
  initialProducts: Product[];
  categories: Array<Category & { productCount?: number }>;
  showHero?: boolean;
}

export function CatalogClient({
  initialProducts,
  categories,
  showHero = true,
}: CatalogClientProps) {
  const router = useRouter();
  const { addToCart } = useStore();
  const [searchInput, setSearchInput] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortMode, setSortMode] = useState('featured');

  const featured = useMemo(
    () => initialProducts.find((p) => p.isFeatured) || initialProducts[0],
    [initialProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      const matchCat =
        activeCategory === 'all' || p.categoryName === activeCategory;
      const matchStock = !inStockOnly || p.stock > 0;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.shortSpec.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCat && matchStock && matchQuery;
    });

    const sorted = [...list];
    if (sortMode === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortMode === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortMode === 'newest') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return sorted;
  }, [initialProducts, searchInput, activeCategory, inStockOnly, sortMode]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = document.getElementById('katalog');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleResetFilters() {
    setSearchInput('');
    setActiveCategory('all');
    setInStockOnly(false);
    setSortMode('featured');
  }

  function handleFeaturedBuyNow() {
    if (!featured) return;
    const ok = addToCart(featured, 1);
    if (ok) {
      router.push('/checkout');
    }
  }

  return (
    <main className="flex-1">
      {showHero && featured ? (
        <section className="bg-light-surface-container-low border-b border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
              <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
                <h1 className="font-headline text-display-lg-mobile lg:text-display-lg font-bold text-light-on-surface text-balance">
                  Katalog Kendaraan &amp; Pembayaran Langsung Midtrans
                </h1>
                <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
                  Pilih motor listrik, motor harian, mobil kompak, dan aksesori resmi dengan status stok real-time dan checkout terverifikasi.
                </p>
              </div>
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  className="flex items-stretch w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-sm overflow-hidden focus-within:border-light-primary"
                >
                  <input
                    id="catalog-search-input"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    aria-label="Cari kendaraan atau aksesori"
                    placeholder="Cari model, merek, atau tipe (mis. Alva, NMAX, EV)..."
                    className="flex-1 min-w-0 bg-transparent border-0 px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Cari unit"
                    className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary font-label text-label-lg transition-colors hover:bg-light-primary-container whitespace-nowrap shrink-0"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>Cari Unit</span>
                  </button>
                </form>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-light-primary-container text-light-on-primary rounded-lg shadow-md overflow-hidden"
            >
              <div className="lg:col-span-7 relative bg-light-primary overflow-hidden min-h-[260px]">
                <ProductImage
                  src={featured.gallery[0] || STITCH_IMAGES.heroEvSpotlight}
                  alt={featured.name}
                  fallbackTitle={featured.name}
                  className="w-full h-64 sm:h-80 lg:h-full object-cover"
                />
              </div>
              <div className="lg:col-span-5 p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-on-primary-container tracking-wider">
                      Unit Unggulan · EV-2026
                    </span>
                    <span
                      role="status"
                      className="inline-flex items-center px-gutter-md py-gutter-xs bg-success text-on-success rounded-full font-label text-label-sm whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {featured.stock > 0
                        ? `Stok Tersedia (${featured.stock} Unit)`
                        : 'Stok Habis'}
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-lg font-bold text-light-on-primary text-balance">
                    {featured.name}
                  </h2>
                  <p className="font-body text-body-md text-light-on-primary-container">
                    Skuter sport listrik jarak tempuh 125 km dengan pengisian cepat Boost Charge dan sistem pengereman ABS dual-channel.
                  </p>

                  <dl className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm">
                    <div className="bg-light-primary rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-primary-container">
                        Jarak Tempuh
                      </dt>
                      <dd className="font-mono text-mono-md font-bold text-light-on-primary tabular-nums">
                        125 km
                      </dd>
                    </div>
                    <div className="bg-light-primary rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-primary-container">
                        Tenaga
                      </dt>
                      <dd className="font-mono text-mono-md font-bold text-light-on-primary tabular-nums">
                        9.8 kW
                      </dd>
                    </div>
                    <div className="bg-light-primary rounded-sm p-gutter-sm flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-primary-container">
                        Kecepatan
                      </dt>
                      <dd className="font-mono text-mono-md font-bold text-light-on-primary tabular-nums">
                        103 km/j
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-primary">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-on-primary-container">
                      Harga OTR Jakarta
                    </span>
                    <span className="font-headline text-headline-md font-semibold text-light-on-primary tabular-nums">
                      {formatIDR(featured.price)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <Link
                      href={`/products/${featured.slug}`}
                      className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-primary rounded-sm font-label text-label-lg transition-colors hover:bg-light-surface-container-low whitespace-nowrap"
                    >
                      Lihat Detail
                    </Link>
                    <button
                      type="button"
                      disabled={featured.stock <= 0}
                      onClick={handleFeaturedBuyNow}
                      className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-secondary text-light-on-secondary rounded-sm font-label text-label-lg transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                    >
                      <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                      <span>Beli Sekarang</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      ) : null}

      <section
        id="katalog"
        className="max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-md border-b border-light-outline-variant pb-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg font-bold text-light-on-surface">
                Katalog Unit Aktif
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                Menampilkan {filteredProducts.length} dari {initialProducts.length} unit aktif
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              {!showHero ? (
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari unit atau SKU..."
                  className="w-64 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
              ) : null}

              <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded-sm border-light-outline-variant accent-light-primary"
                />
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  Hanya stok tersedia
                </span>
              </label>

              <label className="inline-flex items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Urutkan
                </span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value)}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="featured">Paling Relevan</option>
                  <option value="price-asc">Harga: Terendah</option>
                  <option value="price-desc">Harga: Tertinggi</option>
                  <option value="newest">Unit Terbaru</option>
                </select>
              </label>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori kendaraan"
            className="flex flex-wrap items-center gap-gutter-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={cn(
                'px-gutter-md py-gutter-xs rounded-full border font-label text-label-lg transition-colors whitespace-nowrap shrink-0',
                activeCategory === 'all'
                  ? 'border-light-primary bg-light-primary text-light-on-primary shadow-sm'
                  : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
              )}
            >
              Semua Unit
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={cn(
                  'px-gutter-md py-gutter-xs rounded-full border font-label text-label-lg transition-colors whitespace-nowrap shrink-0',
                  activeCategory === cat.name
                    ? 'border-light-primary bg-light-primary text-light-on-primary shadow-sm'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col justify-between bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-[transform,box-shadow] duration-200 overflow-hidden h-full"
                >
                  <div>
                    <Link
                      href={`/products/${product.slug}`}
                      className="block bg-light-surface-container border-b border-light-outline-variant overflow-hidden"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        fallbackTitle={product.name}
                        className={cn(
                          'w-full h-44 object-cover transition-transform duration-200 group-hover:scale-105',
                          outOfStock && 'opacity-80'
                        )}
                      />
                    </Link>
                    <div className="p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                          {product.categoryName}
                        </span>
                        <StockBadge stock={product.stock} />
                      </div>
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-light-primary transition-colors"
                      >
                        <h3 className="font-title text-title-md font-semibold text-light-on-surface">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {product.shortSpec}
                      </p>
                    </div>
                  </div>
                  <footer className="p-gutter-md pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                    <p
                      className={cn(
                        'font-mono text-mono-md font-bold tabular-nums',
                        outOfStock ? 'text-light-on-surface-variant' : 'text-light-primary'
                      )}
                    >
                      {formatIDR(product.price)}
                    </p>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(product, 1)}
                      className={cn(
                        'w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-sm border font-label text-label-lg transition-colors whitespace-nowrap',
                        outOfStock
                          ? 'bg-light-surface-container-high text-light-on-surface-variant border-light-outline-variant cursor-not-allowed'
                          : 'bg-light-primary text-light-on-primary border-light-primary hover:bg-light-primary-container'
                      )}
                    >
                      {outOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <Car className="w-10 h-10 text-light-on-surface-variant" aria-hidden="true" />
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h3 className="font-headline text-headline-sm font-semibold text-light-on-surface">
                Unit tidak ditemukan
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Tidak ada kendaraan atau aksesori yang sesuai dengan kata kunci atau filter kategori yang dipilih.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              Reset Filter
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
