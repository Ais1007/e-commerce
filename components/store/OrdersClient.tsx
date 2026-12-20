'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CreditCard,
  Eye,
  Loader2,
  LogIn,
  Package,
  Search,
  X,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { PaymentStatusBadge } from '@/components/store/StatusBadge';
import { formatDateWIB, formatIDR, getOrderStatusLabel } from '@/lib/format';
import { fetchAllOrders, fetchCustomerOrders } from '@/lib/firebase-service';
import { getDummyOrdersForUser } from '@/lib/dummy-orders';
import type { Order } from '@/lib/types';

type FilterTab = 'all' | 'PAID' | 'PENDING' | 'EXPIRED';

export function OrdersClient() {
  const { user, authLoaded, signInWithGoogle } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!authLoaded || !user) return;
    let active = true;
    const loader =
      user.authProvider === 'dummy'
        ? Promise.resolve(getDummyOrdersForUser(user))
        : user.role === 'ADMIN'
          ? fetchAllOrders()
          : fetchCustomerOrders(user.id);
    loader
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoaded, user]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (filter === 'PAID' && order.paymentStatus !== 'PAID') return false;
      if (filter === 'PENDING' && order.paymentStatus !== 'PENDING') return false;
      if (
        filter === 'EXPIRED' &&
        order.paymentStatus !== 'EXPIRED' &&
        order.paymentStatus !== 'FAILED' &&
        order.paymentStatus !== 'CANCELLED'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.recipientName.toLowerCase().includes(q) ||
        order.items.some((item) => item.productName.toLowerCase().includes(q))
      );
    });
  }, [orders, filter, search]);

  if (!authLoaded) {
    return (
      <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section-gap flex items-center justify-center min-h-[45vh]">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <div className="w-14 h-14 mx-auto mb-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-primary">
            <LogIn className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Masuk untuk Melihat Riwayat Pesanan
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-gutter-lg max-w-md mx-auto">
            Riwayat transaksi disimpan aman di Cloud Firestore dan hanya dapat diakses oleh pemilik
            akun atau admin showroom.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              <span>Masuk dengan Google</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <Link
              href="/#katalog"
              className="inline-flex items-center gap-2 px-gutter-lg py-2.5 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
            >
              <span>Jelajahi Katalog</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section-gap">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant mb-1">
            Akun Firebase · {user.name}
          </p>
          <h1 className="font-headline text-headline-lg font-bold text-light-on-surface">
            Riwayat Pesanan
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-1">
            Seluruh transaksi Anda dibaca langsung dari Cloud Firestore dengan snapshot harga
            permanen.
          </p>
        </div>
        <Link
          href="/#katalog"
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline whitespace-nowrap shrink-0"
        >
          <span>Belanja Unit Lain</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {user.authProvider === 'dummy' ? (
        <div className="mb-gutter-lg p-4 bg-light-surface-container-low border border-light-outline-variant rounded-md text-body-md text-light-on-surface-variant">
          <strong className="text-light-on-surface">Mode Akun Dummy:</strong> Menampilkan riwayat
          pesanan simulasi yang tersimpan secara lokal di browser. Masuk dengan{' '}
          <strong>Google (Firebase Auth)</strong> untuk melihat transaksi Cloud Firestore.
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-gutter-md mb-gutter-lg">
        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="inline-flex flex-wrap gap-1 p-1 bg-light-surface-container-low border border-light-outline-variant rounded-sm"
        >
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'PAID', label: 'Lunas (PAID)' },
              { id: 'PENDING', label: 'Menunggu' },
              { id: 'EXPIRED', label: 'Gagal / Kedaluwarsa' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. pesanan atau unit..."
            className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <Package className="w-10 h-10 text-light-on-surface-variant mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Belum ada pesanan ditemukan
          </h2>
          <p className="text-body-md text-light-on-surface-variant mt-1">
            Mulai transaksi dari katalog atau ubah filter status pencarian Anda.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {filteredOrders.map((order) => {
            const firstItem = order.items[0];
            return (
              <article
                key={order.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden"
              >
                <div className="px-card-padding py-3 bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-mono text-mono-md font-semibold text-light-primary tabular-nums">
                      {order.orderNumber}
                    </span>
                    <span className="text-label-sm text-light-on-surface-variant">
                      {formatDateWIB(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="inline-flex items-center px-gutter-sm py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded-full font-label text-label-sm text-light-on-surface whitespace-nowrap">
                      {getOrderStatusLabel(order.orderStatus)}
                    </span>
                  </div>
                </div>

                <div className="p-card-padding flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    {firstItem ? (
                      <div className="w-20 h-16 rounded-sm overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                        <ProductImage
                          src={firstItem.imageUrl}
                          alt={firstItem.productName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <h2 className="font-title text-title-lg font-bold text-light-on-surface truncate">
                        {firstItem?.productName || 'Pesanan KENDASTORE'}
                      </h2>
                      <p className="text-body-md text-light-on-surface-variant mt-0.5">
                        {order.items.length > 1
                          ? `+${order.items.length - 1} produk lainnya · `
                          : ''}
                        {order.shippingMethod}
                      </p>
                      <p className="font-mono text-mono-md font-semibold text-light-primary mt-1 tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 border border-light-outline-variant rounded-sm font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>Detail Pesanan</span>
                    </button>
                    {order.paymentStatus === 'PENDING' ? (
                      <Link
                        href={`/payment/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-light-secondary text-light-on-secondary rounded-sm font-label text-label-sm hover:bg-light-secondary/90 transition-colors whitespace-nowrap"
                      >
                        <CreditCard className="w-4 h-4" aria-hidden="true" />
                        <span>Bayar Sekarang</span>
                      </Link>
                    ) : (
                      <Link
                        href={`/payment/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container transition-colors whitespace-nowrap"
                      >
                        <span>Lihat Bukti</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {selectedOrder ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-lg overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-card-padding bg-light-primary text-light-on-primary flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-label-sm text-light-on-primary/80 tabular-nums">
                    {selectedOrder.orderNumber}
                  </p>
                  <h2 id="order-detail-modal-title" className="font-headline text-headline-sm font-bold">
                    Snapshot Detail Pesanan
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Tutup modal detail pesanan"
                  className="p-1.5 rounded-sm text-light-on-primary/80 hover:text-light-on-primary hover:bg-light-primary-container"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-card-padding overflow-y-auto flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={selectedOrder.paymentStatus} />
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm">
                    {getOrderStatusLabel(selectedOrder.orderStatus)}
                  </span>
                </div>

                <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-sm">
                  {selectedOrder.items.map((item) => (
                    <li key={item.id} className="p-3 flex items-center gap-3">
                      <div className="w-16 h-12 rounded-sm overflow-hidden border border-light-outline-variant shrink-0">
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-title text-title-md font-semibold text-light-on-surface truncate">
                          {item.productName}
                        </p>
                        <p className="text-label-sm text-light-on-surface-variant tabular-nums">
                          {item.quantity} × {formatIDR(item.price)}
                        </p>
                      </div>
                      <span className="font-mono text-mono-md font-medium tabular-nums">
                        {formatIDR(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="text-body-md bg-light-surface-container-low border border-light-outline-variant rounded-sm p-3">
                  <p className="font-semibold text-light-on-surface">{selectedOrder.recipientName}</p>
                  <p className="text-light-on-surface-variant tabular-nums">
                    {selectedOrder.recipientPhone} · {selectedOrder.recipientEmail}
                  </p>
                  <p className="text-light-on-surface mt-1">{selectedOrder.shippingAddress}</p>
                </div>

                <div className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                  <span className="font-title text-title-md font-bold text-light-on-surface">
                    Total Pembayaran
                  </span>
                  <span className="font-mono text-headline-sm font-bold text-light-primary tabular-nums">
                    {formatIDR(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
