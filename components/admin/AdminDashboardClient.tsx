'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Database,
  Loader2,
  Package,
  RefreshCw,
} from 'lucide-react';
import { PaymentStatusBadge } from '@/components/store/StatusBadge';
import { useStore } from '@/components/providers/StoreProvider';
import { formatDateWIB, formatIDR, formatTimeWIB, getOrderStatusShortLabel } from '@/lib/format';
import {
  fetchDashboardSummary,
  seedInitialCatalogToFirestore,
} from '@/lib/firebase-service';
import type { DashboardSummary } from '@/lib/types';

export function AdminDashboardClient() {
  const { user, showToast } = useStore();
  const isDummyUser = user?.authProvider === 'dummy';
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(!isDummyUser);
  const [refreshing, setRefreshing] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadSummary = useCallback(
    async (isManual = false) => {
      if (user?.authProvider === 'dummy') {
        setSummary(null);
        setLoading(false);
        setRefreshing(false);
        if (isManual) {
          showToast(
            'Dashboard Firestore memerlukan akun Google Admin (Firebase Auth).',
            'error'
          );
        }
        return;
      }
      if (isManual) setRefreshing(true);
      else setLoading(true);
      try {
        const next = await fetchDashboardSummary();
        setSummary(next);
        if (isManual) showToast('Data dashboard diperbarui dari Firestore');
      } catch {
        if (isManual) showToast('Gagal memuat ulang dashboard Firestore', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast, user?.authProvider]
  );

  useEffect(() => {
    if (isDummyUser) return;
    let active = true;
    fetchDashboardSummary()
      .then((next) => {
        if (active) setSummary(next);
      })
      .catch(() => {
        // Leave summary null on initial fetch failure
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isDummyUser]);

  async function handleSeedCatalog() {
    if (!user) return;
    if (user.authProvider === 'dummy') {
      showToast(
        'Memuat data ke Cloud Firestore memerlukan akun Google Admin (Firebase Auth).',
        'error'
      );
      return;
    }
    setSeeding(true);
    try {
      await seedInitialCatalogToFirestore(user.id);
      showToast('4 kategori & 8 produk berhasil dimuat ke Firestore');
      await loadSummary(false);
    } catch {
      showToast('Gagal memuat data awal ke Firestore', 'error');
    } finally {
      setSeeding(false);
    }
  }

  if (loading && !isDummyUser) {
    return (
      <div className="py-24 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
      </div>
    );
  }

  if (isDummyUser || !summary) {
    return (
      <div className="py-12">
        <div className="max-w-lg mx-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-8 text-center">
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Data Firestore Belum Tersedia
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-6">
            {user?.authProvider === 'dummy'
              ? 'Anda sedang masuk menggunakan akun Dummy. Statistik Cloud Firestore memerlukan akun Google Admin terverifikasi, namun Anda tetap dapat mengelola akun dummy melalui menu Akun Dummy (CRUD).'
              : 'Tidak dapat memuat ringkasan operasional dari Cloud Firestore. Pastikan akun admin terverifikasi dan coba muat ulang.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/admin/users"
              className="px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container transition-colors"
            >
              Kelola Akun Dummy (CRUD)
            </Link>
            <button
              type="button"
              onClick={() => void loadSummary(true)}
              className="px-4 py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-low transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
            Ringkasan Operasional Showroom · Cloud Firestore
          </p>
          <h1 className="font-headline text-headline-lg font-bold text-light-on-surface mt-0.5">
            Dashboard Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap shrink-0">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Firebase Firestore: Terhubung</span>
          </span>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadSummary(true)}
            className="inline-flex items-center gap-2 px-gutter-md py-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {summary.totalActiveProducts === 0 ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
              Katalog Firestore Masih Kosong
            </h2>
            <p className="text-body-md text-light-on-surface-variant mt-0.5">
              Klik tombol di samping untuk memuat 4 kategori dan 8 unit awal secara satu kali ke
              Cloud Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedCatalog()}
            className="inline-flex items-center justify-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Database className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{seeding ? 'Menyimpan...' : 'Muat Katalog Awal'}</span>
          </button>
        </div>
      ) : null}

      <section aria-label="Metrik utama toko" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <div className="bg-light-primary text-light-on-primary rounded-md p-card-padding border border-light-primary flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-primary/80">
              Total Pendapatan (PAID)
            </span>
            <Banknote className="w-5 h-5 text-light-on-primary/85" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-headline-sm font-bold tabular-nums">
              {formatIDR(summary.totalRevenue)}
            </p>
            <p className="text-label-sm text-light-on-primary/75 mt-1 tabular-nums">
              Dari {summary.paidTransactions} transaksi lunas di Firestore
            </p>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest rounded-md p-card-padding border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Produk Aktif
            </span>
            <Package className="w-5 h-5 text-light-primary" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-headline-md font-bold text-light-on-surface tabular-nums">
              {summary.totalActiveProducts}
            </p>
            <p className="text-label-sm text-light-on-surface-variant mt-1 tabular-nums">
              {summary.outOfStockCount > 0
                ? `${summary.outOfStockCount} unit stok habis`
                : 'Semua unit tersedia'}
            </p>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest rounded-md p-card-padding border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Total Pesanan
            </span>
            <ClipboardList className="w-5 h-5 text-light-primary" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-headline-md font-bold text-light-on-surface tabular-nums">
              {summary.totalOrders}
            </p>
            <p className="text-label-sm text-light-on-surface-variant mt-1 tabular-nums">
              {summary.pendingOrders} menunggu pembayaran
            </p>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest rounded-md p-card-padding border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Transaksi Lunas
            </span>
            <CheckCircle2 className="w-5 h-5 text-success" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-headline-md font-bold text-light-on-surface tabular-nums">
              {summary.paidTransactions}
            </p>
            <p className="text-label-sm text-success mt-1">
              Tersimpan permanen di Firestore
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        <section className="xl:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="p-card-padding border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                Pesanan Terbaru
              </h2>
              <p className="text-label-sm text-light-on-surface-variant">
                Menampilkan transaksi terbaru masuk ke showroom
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline whitespace-nowrap shrink-0"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {summary.recentOrders.length === 0 ? (
            <p className="p-card-padding text-body-md text-light-on-surface-variant">
              Belum ada pesanan masuk di Cloud Firestore.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-label-sm font-label uppercase tracking-wider text-light-on-surface-variant">
                    <th className="py-3 px-4">No. Pesanan</th>
                    <th className="py-3 px-4">Pelanggan</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Pembayaran</th>
                    <th className="py-3 px-4">Pemrosesan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant text-body-md">
                  {summary.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-light-surface-container-low/50">
                      <td className="py-3 px-4 font-mono text-mono-sm font-semibold text-light-primary whitespace-nowrap tabular-nums">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-light-on-surface">{order.recipientName}</p>
                        <p className="text-label-sm text-light-on-surface-variant">
                          {formatDateWIB(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-mono-sm font-medium text-light-on-surface whitespace-nowrap tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="py-3 px-4 text-label-sm text-light-on-surface whitespace-nowrap">
                        {getOrderStatusShortLabel(order.orderStatus)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="p-card-padding border-b border-light-outline-variant">
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
              Notifikasi Pembayaran
            </h2>
            <p className="text-label-sm text-light-on-surface-variant">
              Log peristiwa transaksi di Firestore
            </p>
          </div>

          {summary.recentNotifications.length === 0 ? (
            <p className="p-card-padding text-body-md text-light-on-surface-variant">
              Belum ada notifikasi pembayaran.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant">
              {summary.recentNotifications.map((notif) => (
                <li key={notif.id} className="p-4 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-label-sm font-semibold text-light-primary tabular-nums">
                      {notif.orderNumber}
                    </span>
                    <span className="text-label-sm text-light-on-surface-variant tabular-nums">
                      {formatTimeWIB(notif.receivedAt)}
                    </span>
                  </div>
                  <p className="font-title text-title-md font-semibold text-light-on-surface">
                    {notif.title}
                  </p>
                  <p className="text-label-sm text-light-on-surface-variant leading-relaxed">
                    {notif.summary}
                  </p>
                  <div className="pt-1">
                    <span className="inline-flex px-2 py-0.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-[11px] text-light-on-surface-variant">
                      {notif.eventType} · {notif.processingStatus}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
