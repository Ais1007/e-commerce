'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Info,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { formatIDR } from '@/lib/format';

export function CartClient() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    restoreDemoCart,
  } = useStore();

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section-gap">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant mb-1">
            Transaksi &amp; Reservasi Unit
          </p>
          <h1 className="font-headline text-headline-lg text-light-on-surface font-bold">
            Keranjang Belanja
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-1">
            Periksa kembali unit kendaraan dan aksesori resmi sebelum melanjutkan ke pembayaran.
          </p>
        </div>
        <Link
          href="/#katalog"
          className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Lanjut Belanja</span>
        </Link>
      </div>

      {cart.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center max-w-xl mx-auto"
        >
          <div className="w-14 h-14 mx-auto mb-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant">
            <ShoppingBag className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-headline text-headline-sm text-light-on-surface font-bold">
            Keranjang belanja Anda masih kosong
          </h2>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-gutter-lg">
            Jelajahi unit kendaraan listrik, motor sport, mobil kompak, atau aksesori resmi pilihan KENDASTORE.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
            <Link
              href="/#katalog"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
            >
              <span>Jelajahi Katalog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={restoreDemoCart}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-surface-container-lowest text-light-primary border border-light-outline-variant rounded-sm font-label text-label-lg hover:bg-light-surface-container-low transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Pulihkan Contoh Keranjang</span>
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Daftar Item */}
          <section
            aria-label="Daftar item dalam keranjang"
            className="lg:col-span-8 flex flex-col gap-gutter-md"
          >
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant overflow-hidden">
              {cart.map((item) => (
                <article
                  key={item.productId}
                  className="p-card-padding flex flex-col sm:flex-row gap-gutter-md items-start sm:items-center"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="w-full sm:w-32 h-28 rounded-sm overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0 block"
                  >
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackTitle={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      {item.categoryName}
                    </p>
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-headline text-title-lg font-bold text-light-on-surface hover:text-light-primary transition-colors block mt-0.5 line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    <p className="font-mono text-mono-md text-light-primary font-medium mt-1 tabular-nums">
                      {formatIDR(item.price)}
                      <span className="font-body text-label-sm text-light-on-surface-variant font-normal ml-1.5">
                        / unit
                      </span>
                    </p>
                    <p className="text-label-sm text-light-on-surface-variant mt-1 tabular-nums">
                      Stok tersedia di showroom: {item.stock} unit
                    </p>
                  </div>

                  <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-gutter-sm shrink-0">
                    <div className="flex items-center gap-gutter-xs">
                      <div className="inline-flex items-center border border-light-outline-variant rounded-sm bg-light-surface-container-lowest">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Kurangi jumlah ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span
                          aria-live="polite"
                          className="w-10 text-center font-mono text-mono-md font-medium text-light-on-surface tabular-nums"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          aria-label={`Tambah jumlah ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Hapus ${item.name} dari keranjang`}
                        className="w-9 h-9 flex items-center justify-center rounded-sm border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error hover:bg-light-error-container/30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-label-sm text-light-on-surface-variant">Subtotal</p>
                      <p className="font-mono text-mono-lg font-medium text-light-on-surface tabular-nums">
                        {formatIDR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="flex items-start gap-gutter-sm p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-md">
              <Info className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-body-md text-light-on-surface-variant leading-relaxed">
                <span className="font-semibold text-light-on-surface">
                  Validasi Harga &amp; Reservasi Stok Otomatis:
                </span>{' '}
                Harga akhir dan ketersediaan stok akan diverifikasi ulang oleh server saat Anda menekan{' '}
                <strong className="text-light-on-surface">Lanjut ke Checkout</strong>. Stok unit hanya
                akan dikurangi secara permanen setelah pembayaran berstatus{' '}
                <span className="font-mono text-label-sm font-semibold text-light-primary">PAID</span>{' '}
                melalui Midtrans.
              </div>
            </div>
          </section>

          {/* Ringkasan Belanja */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm font-bold text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
                Ringkasan Belanja
              </h2>

              <dl className="flex flex-col gap-gutter-sm text-body-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <dt className="text-light-on-surface-variant tabular-nums">
                    Total Item ({cartCount} unit)
                  </dt>
                  <dd className="font-mono text-mono-md text-light-on-surface font-medium tabular-nums">
                    {formatIDR(cartSubtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <dt className="text-light-on-surface-variant">Ongkos Kirim / Towing</dt>
                  <dd className="text-body-md text-light-on-surface-variant">
                    Dihitung saat checkout
                  </dd>
                </div>
              </dl>

              <div className="border-t border-light-outline-variant pt-gutter-sm flex items-baseline justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-light-on-surface font-semibold">
                  Estimasi Subtotal
                </span>
                <span className="font-mono text-headline-sm font-bold text-light-primary tabular-nums">
                  {formatIDR(cartSubtotal)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-3 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap"
              >
                <span>Lanjut ke Checkout</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <div className="flex items-center justify-center gap-gutter-xs text-label-sm text-light-on-surface-variant pt-1">
                <ShieldCheck className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                <span>Pembayaran aman via Midtrans Snap Gateway</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
