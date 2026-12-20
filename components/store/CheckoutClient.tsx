'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CreditCard,
  Loader2,
  Lock,
  LogIn,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { formatIDR } from '@/lib/format';
import {
  applyPaymentStatusInFirestore,
  createOrderInFirestore,
} from '@/lib/firebase-service';
import {
  applyDummyPaymentStatus,
  createDummyOrder,
} from '@/lib/dummy-orders';
import type { Order } from '@/lib/types';

type ShippingMethodKey = 'towing' | 'pickup';
type SnapPaymentMethod = 'BCA Virtual Account' | 'QRIS (Semua E-Wallet)' | 'Kartu Kredit / Debit';
type SnapOutcome = 'settlement' | 'pending' | 'deny';

const SHIPPING_OPTIONS: {
  key: ShippingMethodKey;
  title: string;
  subtitle: string;
  cost: number;
}[] = [
  {
    key: 'towing',
    title: 'Towing Resmi KENDASTORE',
    subtitle: 'Pengiriman armada tertutup & asuransi penuh (Jabodetabek 1–2 hari kerja).',
    cost: 350000,
  },
  {
    key: 'pickup',
    title: 'Ambil di Showroom Jakarta',
    subtitle: 'Serah terima unit & verifikasi surat di Showroom Kemang Raya No. 48.',
    cost: 0,
  },
];

const PAYMENT_METHODS: {
  id: SnapPaymentMethod;
  paymentType: string;
  label: string;
  desc: string;
}[] = [
  {
    id: 'BCA Virtual Account',
    paymentType: 'bca_va',
    label: 'BCA Virtual Account',
    desc: 'Verifikasi otomatis 24 jam melalui m-BCA, KlikBCA, atau ATM.',
  },
  {
    id: 'QRIS (Semua E-Wallet)',
    paymentType: 'qris',
    label: 'QRIS (Semua E-Wallet)',
    desc: 'Bayar instan via GoPay, OVO, DANA, ShopeePay, dan Mobile Banking.',
  },
  {
    id: 'Kartu Kredit / Debit',
    paymentType: 'credit_card',
    label: 'Kartu Kredit / Debit',
    desc: 'Visa, Mastercard, dan JCB dengan perlindungan 3D Secure.',
  },
];

export function CheckoutClient() {
  const router = useRouter();
  const { user, authLoaded, cart, cartSubtotal, clearCart, signInWithGoogle, showToast } =
    useStore();

  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingMethodKey, setShippingMethodKey] = useState<ShippingMethodKey>('towing');
  const [orderNote, setOrderNote] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [snapOpen, setSnapOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<SnapPaymentMethod>('BCA Virtual Account');
  const [selectedOutcome, setSelectedOutcome] = useState<SnapOutcome>('settlement');
  const [processingSnap, setProcessingSnap] = useState(false);

  const effectiveRecipientName = recipientName || user?.name || '';
  const effectiveRecipientPhone = recipientPhone || user?.phone || '';
  const effectiveRecipientEmail = recipientEmail || user?.email || '';

  const selectedShipping =
    SHIPPING_OPTIONS.find((opt) => opt.key === shippingMethodKey) || SHIPPING_OPTIONS[0];
  const grandTotal = cartSubtotal + selectedShipping.cost;

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError(
        'Silakan masuk dengan akun Google atau akun Dummy terlebih dahulu sebelum membuat pesanan.'
      );
      return;
    }
    if (cart.length === 0) {
      setFormError('Keranjang belanja kosong. Tambahkan unit terlebih dahulu.');
      return;
    }
    if (effectiveRecipientName.trim().length < 2) {
      setFormError('Nama lengkap penerima wajib diisi minimal 2 karakter.');
      return;
    }
    if (effectiveRecipientPhone.trim().length < 6) {
      setFormError('Nomor telepon aktif wajib diisi dengan benar.');
      return;
    }
    if (!effectiveRecipientEmail.includes('@')) {
      setFormError('Format email konfirmasi tidak valid.');
      return;
    }
    if (shippingAddress.trim().length < 8) {
      setFormError('Alamat pengiriman lengkap wajib diisi minimal 8 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const orderInput = {
        user,
        recipientName: effectiveRecipientName.trim(),
        recipientPhone: effectiveRecipientPhone.trim(),
        recipientEmail: effectiveRecipientEmail.trim(),
        shippingAddress: shippingAddress.trim(),
        shippingMethodKey,
        orderNote: orderNote.trim() || null,
        items: cart,
      };
      const isDummy = user.authProvider === 'dummy';
      const order = isDummy
        ? createDummyOrder(orderInput)
        : await createOrderInFirestore(orderInput);

      setCreatedOrder(order);
      clearCart();
      setSnapOpen(true);
      showToast(
        isDummy
          ? `Pesanan demo ${order.orderNumber} berhasil dibuat`
          : `Pesanan ${order.orderNumber} tersimpan di Firestore`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat pesanan.';
      setFormError(
        msg.startsWith('{')
          ? 'Gagal menyimpan pesanan. Pastikan stok tersedia dan akun terverifikasi.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmSnapPayment() {
    if (!createdOrder || !user) return;
    setProcessingSnap(true);
    const methodObj =
      PAYMENT_METHODS.find((m) => m.id === selectedMethod) || PAYMENT_METHODS[0];
    try {
      if (user.authProvider === 'dummy' || createdOrder.id.startsWith('demo-ord-')) {
        applyDummyPaymentStatus({
          orderId: createdOrder.id,
          transactionStatus: selectedOutcome,
          paymentType: methodObj.paymentType,
        });
      } else {
        await applyPaymentStatusInFirestore({
          order: createdOrder,
          user,
          transactionStatus: selectedOutcome,
          paymentType: methodObj.paymentType,
        });
      }
      setSnapOpen(false);
      router.push(`/payment/${createdOrder.id}`);
    } catch {
      showToast('Gagal memperbarui status pembayaran', 'error');
    } finally {
      setProcessingSnap(false);
    }
  }

  if (cart.length === 0 && !createdOrder) {
    return (
      <main className="flex-1 max-w-4xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <div className="w-14 h-14 mx-auto mb-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant">
            <ShoppingBag className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Tidak ada unit untuk checkout
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-gutter-lg">
            Silakan tambahkan unit kendaraan atau aksesori resmi ke keranjang terlebih dahulu.
          </p>
          <Link
            href="/#katalog"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section-gap">
      <nav aria-label="Tahap checkout" className="mb-gutter-xl">
        <ol className="flex items-center gap-gutter-sm sm:gap-gutter-lg text-label-sm sm:text-label-lg">
          <li className="flex items-center gap-2 text-success font-label">
            <span className="w-6 h-6 rounded-full bg-success text-on-success flex items-center justify-center text-label-sm shrink-0">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <Link href="/cart" className="hover:underline whitespace-nowrap">
              Keranjang
            </Link>
          </li>
          <li className="flex-1 h-px bg-light-outline-variant" aria-hidden="true" />
          <li className="flex items-center gap-2 text-light-primary font-label font-semibold">
            <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-mono text-label-sm shrink-0">
              2
            </span>
            <span className="whitespace-nowrap">Data &amp; Pengiriman</span>
          </li>
          <li className="flex-1 h-px bg-light-outline-variant" aria-hidden="true" />
          <li className="flex items-center gap-2 text-light-on-surface-variant font-label">
            <span className="w-6 h-6 rounded-full bg-light-surface-container-high text-light-on-surface-variant flex items-center justify-center font-mono text-label-sm shrink-0">
              3
            </span>
            <span className="whitespace-nowrap">Pembayaran Midtrans</span>
          </li>
        </ol>
      </nav>

      <div className="mb-gutter-lg">
        <h1 className="font-headline text-headline-lg font-bold text-light-on-surface">
          Checkout &amp; Pembayaran
        </h1>
        <p className="text-body-md text-light-on-surface-variant mt-1">
          Pesanan disimpan langsung ke Cloud Firestore dengan validasi harga dan stok dari dokumen
          katalog.
        </p>
      </div>

      {authLoaded && !user ? (
        <div className="mb-gutter-lg p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-body-md text-light-on-surface">
            Masuk dengan akun <strong>Google</strong> untuk menyimpan pesanan ke Cloud Firestore,
            atau gunakan <strong>akun Dummy</strong> untuk simulasi lokal.
          </p>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center justify-center gap-2 px-gutter-md py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Masuk dengan Google</span>
            </button>
            <Link
              href="/login?next=/checkout"
              className="inline-flex items-center justify-center gap-2 px-gutter-md py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-lowest whitespace-nowrap"
            >
              <span>Masuk Akun Dummy</span>
            </Link>
          </div>
        </div>
      ) : authLoaded && user?.authProvider === 'dummy' ? (
        <div className="mb-gutter-lg p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-body-md text-light-on-surface">
            <strong className="text-light-primary">Mode Akun Dummy ({user.name}):</strong> Pesanan
            akan disimpan secara lokal di browser untuk simulasi checkout &amp; pembayaran.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center justify-center gap-2 px-gutter-md py-2 border border-light-primary text-light-primary rounded-sm font-label text-label-sm hover:bg-light-surface-container-lowest whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Ganti ke Google (Firestore)</span>
          </button>
        </div>
      ) : null}

      <form
        onSubmit={handleCheckoutSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
      >
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm p-gutter-md bg-light-error-container text-light-on-error-container rounded-md border border-light-error/30"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-body-md font-medium">{formError}</p>
            </div>
          ) : null}

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm font-bold text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
              1. Data Penerima Unit
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="sm:col-span-2">
                <label
                  htmlFor="recipientName"
                  className="block font-label text-label-lg text-light-on-surface mb-1.5"
                >
                  Nama Lengkap Penerima <span className="text-light-error">*</span>
                </label>
                <input
                  id="recipientName"
                  type="text"
                  required
                  value={effectiveRecipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Contoh: Raka Pratama"
                  className="w-full px-3.5 py-2.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="recipientPhone"
                  className="block font-label text-label-lg text-light-on-surface mb-1.5"
                >
                  Nomor Telepon / WhatsApp <span className="text-light-error">*</span>
                </label>
                <input
                  id="recipientPhone"
                  type="tel"
                  required
                  value={effectiveRecipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="w-full px-3.5 py-2.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="recipientEmail"
                  className="block font-label text-label-lg text-light-on-surface mb-1.5"
                >
                  Email Konfirmasi <span className="text-light-error">*</span>
                </label>
                <input
                  id="recipientEmail"
                  type="email"
                  required
                  value={effectiveRecipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="nama@email.id"
                  className="w-full px-3.5 py-2.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingAddress"
                  className="block font-label text-label-lg text-light-on-surface mb-1.5"
                >
                  Alamat Pengiriman Lengkap <span className="text-light-error">*</span>
                </label>
                <textarea
                  id="shippingAddress"
                  required
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan, kota, dan kode pos"
                  className="w-full px-3.5 py-2.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>
            </div>
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm font-bold text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
              2. Metode Serah Terima
            </h2>

            <div className="grid grid-cols-1 gap-gutter-sm">
              {SHIPPING_OPTIONS.map((opt) => {
                const selected = shippingMethodKey === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={`cursor-pointer flex items-start gap-gutter-md p-gutter-md rounded-md border transition-colors ${
                      selected
                        ? 'border-light-primary bg-light-surface-container-low'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethodKey"
                      value={opt.key}
                      checked={selected}
                      onChange={() => setShippingMethodKey(opt.key)}
                      className="mt-1 accent-[#002555]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-title text-title-md font-bold text-light-on-surface">
                          {opt.key === 'towing' ? (
                            <Truck className="w-4 h-4 text-light-primary" aria-hidden="true" />
                          ) : (
                            <Store className="w-4 h-4 text-light-primary" aria-hidden="true" />
                          )}
                          {opt.title}
                        </span>
                        <span className="font-mono text-mono-md font-semibold text-light-primary tabular-nums whitespace-nowrap">
                          {opt.cost === 0 ? 'Gratis' : formatIDR(opt.cost)}
                        </span>
                      </div>
                      <p className="text-body-md text-light-on-surface-variant mt-1">
                        {opt.subtitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="orderNote"
                className="block font-label text-label-lg text-light-on-surface mb-1.5"
              >
                Catatan Tambahan (Opsional)
              </label>
              <input
                id="orderNote"
                type="text"
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                placeholder="Contoh: Jadwal serah terima akhir pekan, warna helm, dll."
                className="w-full px-3.5 py-2.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm font-bold text-light-on-surface border-b border-light-outline-variant pb-gutter-sm">
              Ringkasan Pesanan
            </h2>

            <ul className="divide-y divide-light-outline-variant">
              {cart.map((item) => (
                <li key={item.productId} className="py-gutter-sm flex items-center gap-gutter-sm">
                  <div className="w-16 h-14 rounded-sm overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-title-md text-light-on-surface font-semibold truncate">
                      {item.name}
                    </p>
                    <p className="text-label-sm text-light-on-surface-variant tabular-nums">
                      {item.quantity} × {formatIDR(item.price)}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md font-medium text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatIDR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="border-t border-light-outline-variant pt-gutter-sm flex flex-col gap-gutter-xs text-body-md">
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">Subtotal Unit</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {formatIDR(cartSubtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-light-on-surface-variant">{selectedShipping.title}</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {selectedShipping.cost === 0 ? 'Gratis' : formatIDR(selectedShipping.cost)}
                </dd>
              </div>
              <div className="flex justify-between items-baseline gap-2 border-t border-light-outline-variant pt-gutter-sm mt-gutter-xs">
                <dt className="font-title text-title-md font-bold text-light-on-surface">
                  Total Tagihan
                </dt>
                <dd className="font-mono text-headline-sm font-bold text-light-primary tabular-nums">
                  {formatIDR(grandTotal)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-3 bg-light-secondary text-light-on-secondary rounded-sm font-label text-label-lg hover:bg-light-secondary/90 disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan ke Firestore...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Bayar via Midtrans</span>
                </>
              )}
            </button>

            <div className="flex items-start gap-2 text-label-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded-sm p-gutter-sm">
              <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Seluruh transaksi, status pembayaran, dan notifikasi dicatat langsung di Cloud
                Firestore.
              </span>
            </div>
          </div>
        </aside>
      </form>

      <AnimatePresence>
        {snapOpen && createdOrder ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="snap-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md bg-light-surface-container-lowest rounded-md border border-light-outline-variant overflow-hidden shadow-lg"
            >
              <div className="bg-light-primary text-light-on-primary p-card-padding flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-label-sm uppercase tracking-wider text-light-on-primary/80">
                    Midtrans Snap Sandbox
                  </p>
                  <h2 id="snap-modal-title" className="font-headline text-headline-sm font-bold mt-0.5">
                    KENDASTORE Official
                  </h2>
                  <p className="font-mono text-mono-sm text-light-on-primary/85 mt-1 tabular-nums">
                    {createdOrder.orderNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSnapOpen(false);
                    router.push(`/payment/${createdOrder.id}`);
                  }}
                  aria-label="Tutup jendela pembayaran dan lanjutkan nanti"
                  className="p-1.5 rounded-sm text-light-on-primary/80 hover:text-light-on-primary hover:bg-light-primary-container transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-card-padding flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between p-gutter-sm bg-light-surface-container-low rounded-sm border border-light-outline-variant">
                  <span className="text-body-md text-light-on-surface-variant">Total Bayar</span>
                  <span className="font-mono text-headline-sm font-bold text-light-primary tabular-nums">
                    {formatIDR(createdOrder.totalAmount)}
                  </span>
                </div>

                <div>
                  <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant mb-2">
                    Pilih Metode Pembayaran
                  </p>
                  <div className="flex flex-col gap-2">
                    {PAYMENT_METHODS.map((m) => {
                      const active = selectedMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethod(m.id)}
                          className={`text-left p-gutter-sm rounded-sm border flex items-start gap-3 transition-colors ${
                            active
                              ? 'border-light-primary bg-light-surface-container-low'
                              : 'border-light-outline-variant hover:bg-light-surface-container-low/50'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-primary shrink-0 mt-0.5">
                            {m.paymentType === 'bca_va' ? (
                              <Building2 className="w-4 h-4" aria-hidden="true" />
                            ) : m.paymentType === 'qris' ? (
                              <QrCode className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <CreditCard className="w-4 h-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-title text-title-md font-semibold text-light-on-surface">
                              {m.label}
                            </p>
                            <p className="text-label-sm text-light-on-surface-variant">{m.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant mb-2">
                    Simulasi Hasil Webhook
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'settlement', label: 'Berhasil' },
                        { id: 'pending', label: 'Menunggu' },
                        { id: 'deny', label: 'Gagal' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOutcome(opt.id)}
                        className={`py-2 px-2 rounded-sm border font-label text-label-sm transition-colors whitespace-nowrap ${
                          selectedOutcome === opt.id
                            ? opt.id === 'settlement'
                              ? 'bg-success text-on-success border-success'
                              : opt.id === 'pending'
                                ? 'bg-warning text-on-warning border-warning'
                                : 'bg-light-error text-light-on-error border-light-error'
                            : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={processingSnap}
                  onClick={() => void handleConfirmSnapPayment()}
                  className="w-full inline-flex items-center justify-center gap-gutter-xs py-3 px-gutter-lg bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                >
                  {processingSnap ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Menyinkronkan ke Firestore...</span>
                    </>
                  ) : (
                    <span>Konfirmasi Pembayaran</span>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
