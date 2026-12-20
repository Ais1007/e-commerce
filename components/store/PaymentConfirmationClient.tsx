'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  LogIn,
  MapPin,
  Receipt,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { PaymentStatusBadge } from '@/components/store/StatusBadge';
import {
  formatDateWIB,
  formatIDR,
  getOrderStatusLabel,
  getPaymentStatusLabel,
} from '@/lib/format';
import {
  applyPaymentStatusInFirestore,
  fetchOrderByIdOrNumber,
} from '@/lib/firebase-service';
import {
  applyDummyPaymentStatus,
  findDummyOrderByIdOrNumber,
} from '@/lib/dummy-orders';
import type { Order } from '@/lib/types';

type PreviewTab = 'PAID' | 'PENDING' | 'FAILED';

export function PaymentConfirmationClient({
  orderId,
  initialPreview,
}: {
  orderId: string;
  initialPreview?: PreviewTab;
}) {
  const { user, authLoaded, signInWithGoogle, showToast } = useStore();
  const isDummyOrder = orderId.startsWith('demo-ord-') || orderId.startsWith('KND-DEMO-');
  const isDummyUser = user?.authProvider === 'dummy';
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PreviewTab>(initialPreview || 'PENDING');
  const [simulating, setSimulating] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!user) return;
    if (isDummyUser || isDummyOrder) {
      const found = findDummyOrderByIdOrNumber(orderId);
      setOrder(found);
      setError(found ? null : 'Pesanan demo tidak ditemukan di penyimpanan browser.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const found = await fetchOrderByIdOrNumber(orderId, user);
      if (!found) {
        setError('Pesanan tidak ditemukan di Firestore.');
        setOrder(null);
        return;
      }
      setOrder(found);
      if (!initialPreview) {
        if (found.paymentStatus === 'PAID') setActiveTab('PAID');
        else if (found.paymentStatus === 'PENDING') setActiveTab('PENDING');
        else setActiveTab('FAILED');
      }
    } catch {
      setError('Gagal memuat detail konfirmasi pembayaran dari Firestore.');
    } finally {
      setLoading(false);
    }
  }, [orderId, initialPreview, user, isDummyOrder, isDummyUser]);

  useEffect(() => {
    if (!authLoaded || !user) return;
    let active = true;
    const loader =
      isDummyUser || isDummyOrder
        ? Promise.resolve(findDummyOrderByIdOrNumber(orderId))
        : fetchOrderByIdOrNumber(orderId, user);
    loader
      .then((found) => {
        if (!active) return;
        if (!found) {
          setError(
            isDummyUser || isDummyOrder
              ? 'Pesanan demo tidak ditemukan di penyimpanan browser.'
              : 'Pesanan tidak ditemukan di Firestore.'
          );
          setOrder(null);
          return;
        }
        setOrder(found);
        setError(null);
        if (!initialPreview) {
          if (found.paymentStatus === 'PAID') setActiveTab('PAID');
          else if (found.paymentStatus === 'PENDING') setActiveTab('PENDING');
          else setActiveTab('FAILED');
        }
      })
      .catch(() => {
        if (active) setError('Gagal memuat detail konfirmasi pembayaran.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, initialPreview, authLoaded, user, isDummyUser, isDummyOrder]);

  async function handleCopyVA() {
    const va = order?.virtualAccountNumber || '8801202604129910';
    try {
      await navigator.clipboard.writeText(va);
      showToast('Nomor Virtual Account disalin');
    } catch {
      showToast(`VA: ${va}`);
    }
  }

  async function handleTabSwitch(target: PreviewTab) {
    setActiveTab(target);
    if (!order || !user) return;

    if (order.paymentStatus === 'PAID' && target !== 'PAID') {
      showToast('Pesanan sudah lunas — status Firestore tetap PAID (preview tampilan)');
      return;
    }

    const txStatus =
      target === 'PAID' ? 'settlement' : target === 'PENDING' ? 'pending' : 'deny';
    setSimulating(true);
    try {
      const paymentType = order.paymentMethod?.toLowerCase().includes('qris') ? 'qris' : 'bca_va';
      const updated =
        isDummyUser || order.id.startsWith('demo-ord-')
          ? applyDummyPaymentStatus({
              orderId: order.id,
              transactionStatus: txStatus,
              paymentType,
            })
          : await applyPaymentStatusInFirestore({
              order,
              user,
              transactionStatus: txStatus,
              paymentType,
            });
      if (updated) setOrder(updated);
      if (target === 'PAID') {
        showToast(
          isDummyUser || order.id.startsWith('demo-ord-')
            ? 'Pembayaran demo dikonfirmasi lunas'
            : 'Pembayaran dikonfirmasi lunas di Cloud Firestore'
        );
      } else if (target === 'PENDING') {
        showToast('Status disinkronkan: Menunggu Pembayaran');
      } else {
        showToast('Status disinkronkan: Pembayaran Gagal', 'error');
      }
    } catch {
      showToast('Gagal memperbarui status pembayaran', 'error');
    } finally {
      setSimulating(false);
    }
  }

  if (!authLoaded) {
    return (
      <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-section-gap flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <LogIn className="w-10 h-10 text-light-primary mx-auto mb-3" aria-hidden="true" />
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Masuk untuk Melihat Konfirmasi Pembayaran
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-6">
            Data transaksi dilindungi aturan keamanan Firestore berdasarkan pemilik pesanan.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Masuk dengan Google</span>
          </button>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-section-gap flex items-center justify-center min-h-[50vh]">
        <div className="flex items-center gap-3 text-light-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-light-primary" aria-hidden="true" />
          <span className="font-body text-body-md">Memuat konfirmasi pembayaran dari Firestore...</span>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <AlertCircle className="w-10 h-10 text-light-error mx-auto mb-3" aria-hidden="true" />
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            {error || 'Pesanan tidak ditemukan'}
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-6">
            Pastikan ID pesanan benar dan Anda masuk dengan akun pembeli yang sesuai.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/orders"
              className="px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg"
            >
              Lihat Riwayat Pesanan
            </Link>
            <Link
              href="/"
              className="px-gutter-lg py-gutter-sm border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-lg"
            >
              Kembali ke Katalog
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const vaNumber = order.virtualAccountNumber || '8801202604129910';

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section-gap">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Riwayat Pesanan</span>
          </Link>
          <h1 className="font-headline text-headline-lg font-bold text-light-on-surface">
            Konfirmasi Pembayaran
          </h1>
          <p className="font-mono text-mono-md text-light-on-surface-variant mt-1 tabular-nums">
            {order.orderNumber} · {formatDateWIB(order.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PaymentStatusBadge
            status={order.paymentStatus}
            suffix={getPaymentStatusLabel(order.paymentStatus)}
          />
          <button
            type="button"
            onClick={() => void loadOrder()}
            aria-label="Muat ulang status pesanan"
            className="p-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Simulasi status pembayaran Midtrans"
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-light-surface-container-low border border-light-outline-variant rounded-sm mb-gutter-lg"
      >
        {(
          [
            { id: 'PAID', label: 'Berhasil (PAID)' },
            { id: 'PENDING', label: 'Menunggu (PENDING)' },
            { id: 'FAILED', label: 'Gagal (FAILED)' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={simulating}
              onClick={() => void handleTabSwitch(tab.id)}
              className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <motion.section
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding"
          >
            {activeTab === 'PAID' ? (
              <div className="flex flex-col sm:flex-row gap-gutter-md items-start">
                <div className="w-12 h-12 rounded-md bg-success/15 text-success flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
                    Pembayaran Berhasil Dikonfirmasi
                  </h2>
                  <p className="text-body-md text-light-on-surface-variant mt-1">
                    Terima kasih, {order.recipientName}. Pembayaran telah dicatat di Cloud Firestore
                    dan pesanan masuk tahap pemrosesan showroom.
                  </p>
                  <div className="mt-gutter-md flex flex-wrap gap-gutter-md text-label-sm">
                    <span className="px-2.5 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono tabular-nums">
                      Status Pesanan: {getOrderStatusLabel(order.orderStatus)}
                    </span>
                    {order.midtransTransactionId ? (
                      <span className="px-2.5 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono tabular-nums">
                        Ref: {order.midtransTransactionId}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : activeTab === 'PENDING' ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-col sm:flex-row gap-gutter-md items-start">
                  <div className="w-12 h-12 rounded-md bg-warning/15 text-warning flex items-center justify-center shrink-0">
                    <Clock className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
                      Menunggu Penyelesaian Pembayaran
                    </h2>
                    <p className="text-body-md text-light-on-surface-variant mt-1">
                      Segera selesaikan transfer sebelum batas waktu berakhir agar pesanan tidak
                      kedaluwarsa secara otomatis.
                    </p>
                  </div>
                </div>

                <div className="p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                  <div>
                    <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      {order.paymentMethod || 'BCA Virtual Account'}
                    </p>
                    <p className="font-mono text-headline-sm font-bold text-light-primary tracking-wider mt-0.5 tabular-nums">
                      {vaNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyVA()}
                    className="inline-flex items-center justify-center gap-2 px-gutter-md py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
                  >
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Salin Nomor VA</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => void handleTabSwitch('PAID')}
                    className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-success text-on-success rounded-sm font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Simulasikan Pembayaran Berhasil</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-gutter-md items-start">
                <div className="w-12 h-12 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
                  <XCircle className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
                    Pembayaran Gagal / Dibatalkan
                  </h2>
                  <p className="text-body-md text-light-on-surface-variant mt-1">
                    Transaksi tidak berhasil diproses oleh gateway pembayaran. Anda dapat mencoba
                    pembayaran ulang.
                  </p>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => void handleTabSwitch('PENDING')}
                    className="mt-gutter-md inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-secondary text-light-on-secondary rounded-sm font-label text-label-lg hover:bg-light-secondary/90 disabled:opacity-60 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Coba Bayar Ulang</span>
                  </button>
                </div>
              </div>
            )}
          </motion.section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
            <div className="p-card-padding border-b border-light-outline-variant flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                Unit yang Dipesan (Snapshot Harga)
              </h2>
            </div>
            <ul className="divide-y divide-light-outline-variant">
              {order.items.map((item) => (
                <li key={item.id} className="p-card-padding flex items-center gap-gutter-md">
                  <div className="w-20 h-16 rounded-sm overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      {item.categoryName}
                    </p>
                    <p className="font-title text-title-md font-bold text-light-on-surface">
                      {item.productName}
                    </p>
                    <p className="text-label-sm text-light-on-surface-variant tabular-nums mt-0.5">
                      {item.quantity} × {formatIDR(item.price)}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatIDR(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding">
            <div className="flex items-center gap-2 mb-gutter-sm">
              <MapPin className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                Informasi Pengiriman
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-body-md">
              <div>
                <p className="text-label-sm text-light-on-surface-variant">Penerima</p>
                <p className="font-semibold text-light-on-surface mt-0.5">{order.recipientName}</p>
                <p className="text-light-on-surface-variant tabular-nums">{order.recipientPhone}</p>
                <p className="text-light-on-surface-variant">{order.recipientEmail}</p>
              </div>
              <div>
                <p className="text-label-sm text-light-on-surface-variant">
                  Metode: {order.shippingMethod}
                </p>
                <p className="text-light-on-surface mt-0.5">{order.shippingAddress}</p>
                {order.orderNote ? (
                  <p className="text-label-sm text-light-on-surface-variant mt-2 italic">
                    Catatan: {order.orderNote}
                  </p>
                ) : null}
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding flex flex-col gap-gutter-md">
            <div className="flex items-center gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <Receipt className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
                Ringkasan Transaksi
              </h2>
            </div>

            <dl className="flex flex-col gap-gutter-xs text-body-md">
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Metode Bayar</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-light-on-surface">
                  <CreditCard className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  {order.paymentMethod || 'Midtrans Snap'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Subtotal Unit</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {formatIDR(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Pengiriman</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {order.shippingCost === 0 ? 'Gratis' : formatIDR(order.shippingCost)}
                </dd>
              </div>
              <div className="flex justify-between items-baseline gap-2 border-t border-light-outline-variant pt-gutter-sm mt-gutter-xs">
                <dt className="font-title text-title-md font-bold text-light-on-surface">
                  Total Tagihan
                </dt>
                <dd className="font-mono text-headline-sm font-bold text-light-primary tabular-nums">
                  {formatIDR(order.totalAmount)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2 pt-2">
              <Link
                href="/orders"
                className="w-full inline-flex items-center justify-center py-2.5 px-gutter-md bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                Lihat Riwayat Pesanan
              </Link>
              <Link
                href="/"
                className="w-full inline-flex items-center justify-center py-2.5 px-gutter-md border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
              >
                Kembali ke Katalog
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
