'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, ShieldCheck } from 'lucide-react';
import { PaymentStatusBadge } from '@/components/store/StatusBadge';
import { useStore } from '@/components/providers/StoreProvider';
import { formatDateWIB, formatIDR, getOrderStatusLabel } from '@/lib/format';
import {
  adminUpdateOrderStatus,
  fetchAllOrders,
  fetchAllPayments,
} from '@/lib/firebase-service';
import { getDummyOrders, updateDummyOrderStatus } from '@/lib/dummy-orders';
import type { Order, PaymentRecord } from '@/lib/types';

export function AdminOrdersClient() {
  const { user, showToast } = useStore();
  const [tab, setTab] = useState<'orders' | 'payments'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(user?.authProvider !== 'dummy');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loader =
      user?.authProvider === 'dummy'
        ? Promise.resolve<[Order[], PaymentRecord[]]>([getDummyOrders(), []])
        : Promise.all([fetchAllOrders(), fetchAllPayments()]);
    loader
      .then(([ordList, payList]) => {
        if (!active) return;
        setOrders(ordList);
        setPayments(payList);
      })
      .catch(() => {
        // Keep empty state on failure
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.authProvider]);

  async function handleOrderStatusChange(
    orderId: string,
    orderStatus: 'PROCESSING' | 'SHIPPED' | 'COMPLETED'
  ) {
    setUpdatingId(orderId);
    try {
      if (user?.authProvider === 'dummy' || orderId.startsWith('demo-ord-')) {
        updateDummyOrderStatus(orderId, orderStatus);
      } else {
        await adminUpdateOrderStatus(orderId, orderStatus);
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus } : o))
      );
      showToast(`Status pesanan diubah menjadi ${getOrderStatusLabel(orderStatus)}`);
    } catch {
      showToast('Gagal memperbarui status pesanan', 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.recipientName.toLowerCase().includes(q) ||
        o.recipientEmail.toLowerCase().includes(q)
    );
  }, [orders, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.orderNumber.toLowerCase().includes(q) ||
        p.transactionId.toLowerCase().includes(q) ||
        p.paymentType.toLowerCase().includes(q)
    );
  }, [payments, search]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
          Operasional &amp; Rekonsiliasi · Cloud Firestore
        </p>
        <h1 className="font-headline text-headline-lg font-bold text-light-on-surface mt-0.5">
          Pesanan &amp; Pembayaran
        </h1>
      </div>

      {user?.authProvider === 'dummy' ? (
        <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded-md text-body-md text-light-on-surface-variant">
          <strong className="text-light-on-surface">Mode Akun Dummy:</strong> Menampilkan pesanan
          simulasi dari penyimpanan browser (localStorage). Masuk dengan{' '}
          <strong>Google Admin</strong> untuk mengelola transaksi Cloud Firestore.
        </div>
      ) : null}

      <div className="flex items-start gap-gutter-sm p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-md">
        <ShieldCheck className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-body-md text-light-on-surface-variant">
          <strong className="text-light-on-surface">Keamanan Firestore Rules:</strong> Data
          pesanan dan pembayaran dilindungi aturan akses berbasis pemilik dan peran Admin. Admin
          dapat memajukan status pemrosesan (Diproses, Dikirim, Selesai) untuk pesanan yang telah
          lunas.
        </p>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-gutter-md">
        <div
          role="tablist"
          aria-label="Tab pesanan dan transaksi pembayaran"
          className="inline-flex gap-1 p-1 bg-light-surface-container-low border border-light-outline-variant rounded-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'orders'}
            onClick={() => setTab('orders')}
            className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
              tab === 'orders'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Daftar Pesanan ({orders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'payments'}
            onClick={() => setTab('payments')}
            className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
              tab === 'payments'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Transaksi Midtrans ({payments.length})
          </button>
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
            placeholder={
              tab === 'orders' ? 'Cari no. pesanan / pelanggan...' : 'Cari transaksi ID / metode...'
            }
            className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
        </div>
      ) : tab === 'orders' ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-label-sm font-label uppercase tracking-wider text-light-on-surface-variant">
                  <th className="py-3 px-4">No. Pesanan</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Pengiriman</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Pembayaran</th>
                  <th className="py-3 px-4">Status Pemrosesan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-body-md">
                {filteredOrders.map((order) => {
                  const isPaid = order.paymentStatus === 'PAID';
                  return (
                    <tr key={order.id} className="hover:bg-light-surface-container-low/40">
                      <td className="py-3 px-4 font-mono text-mono-sm font-semibold text-light-primary whitespace-nowrap tabular-nums">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-light-on-surface">{order.recipientName}</p>
                        <p className="text-label-sm text-light-on-surface-variant">
                          {order.recipientEmail}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-label-sm text-light-on-surface-variant">
                        <p className="text-light-on-surface">{order.shippingMethod}</p>
                        <p className="truncate max-w-[180px]">{formatDateWIB(order.createdAt)}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-mono-sm font-medium whitespace-nowrap tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isPaid ? (
                          <select
                            aria-label={`Ubah status pemrosesan ${order.orderNumber}`}
                            disabled={updatingId === order.id}
                            value={
                              order.orderStatus === 'PENDING_PAYMENT'
                                ? 'PROCESSING'
                                : order.orderStatus
                            }
                            onChange={(e) =>
                              void handleOrderStatusChange(
                                order.id,
                                e.target.value as 'PROCESSING' | 'SHIPPED' | 'COMPLETED'
                              )
                            }
                            className="px-2.5 py-1.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-label-sm font-label text-light-on-surface focus:outline-none focus:border-light-primary disabled:opacity-60"
                          >
                            <option value="PROCESSING">Diproses</option>
                            <option value="SHIPPED">Dikirim</option>
                            <option value="COMPLETED">Selesai</option>
                          </select>
                        ) : (
                          <span className="text-label-sm text-light-on-surface-variant">
                            {getOrderStatusLabel(order.orderStatus)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-label-sm font-label uppercase tracking-wider text-light-on-surface-variant">
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">No. Pesanan</th>
                  <th className="py-3 px-4">Metode</th>
                  <th className="py-3 px-4">Nominal</th>
                  <th className="py-3 px-4">Status Midtrans</th>
                  <th className="py-3 px-4">Status App</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-body-md">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-light-surface-container-low/40">
                    <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface whitespace-nowrap tabular-nums">
                      {pay.transactionId}
                    </td>
                    <td className="py-3 px-4 font-mono text-mono-sm font-semibold text-light-primary whitespace-nowrap tabular-nums">
                      {pay.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-label-sm uppercase font-mono text-light-on-surface-variant whitespace-nowrap">
                      {pay.paymentType}
                    </td>
                    <td className="py-3 px-4 font-mono text-mono-sm font-medium whitespace-nowrap tabular-nums">
                      {formatIDR(pay.amount)}
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant whitespace-nowrap">
                      {pay.transactionStatus}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PaymentStatusBadge status={pay.appStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
