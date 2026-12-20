import type { OrderStatus, PaymentStatus } from './types';

export function formatIDR(amount: number): string {
  return 'Rp ' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatDateWIB(iso: string): string {
  try {
    const d = new Date(iso);
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day} ${month} ${year} · ${hh}:${mm} WIB`;
  } catch {
    return iso;
  }
}

export function formatTimeWIB(iso: string): string {
  try {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm} WIB`;
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'PENDING_PAYMENT':
      return 'Menunggu Pembayaran';
    case 'PROCESSING':
      return 'Diproses Showroom';
    case 'SHIPPED':
      return 'Dikirim';
    case 'COMPLETED':
      return 'Selesai Diterima';
    case 'CANCELLED':
      return 'Dibatalkan Otomatis';
    default:
      return status;
  }
}

export function getOrderStatusShortLabel(status: OrderStatus): string {
  switch (status) {
    case 'PENDING_PAYMENT':
      return 'Menunggu Pembayaran';
    case 'PROCESSING':
      return 'Diproses';
    case 'SHIPPED':
      return 'Dikirim';
    case 'COMPLETED':
      return 'Selesai';
    case 'CANCELLED':
      return 'Dibatalkan';
    default:
      return status;
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return 'Lunas';
    case 'PENDING':
      return 'Menunggu';
    case 'FAILED':
      return 'Gagal';
    case 'EXPIRED':
      return 'Kedaluwarsa';
    case 'CANCELLED':
      return 'Dibatalkan';
    case 'REFUNDED':
      return 'Dikembalikan';
    case 'PARTIALLY_REFUNDED':
      return 'Refund Sebagian';
    default:
      return status;
  }
}

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string | null
): PaymentStatus {
  const s = transactionStatus.toLowerCase();
  if (s === 'settlement') return 'PAID';
  if (s === 'capture') {
    if (!fraudStatus || fraudStatus === 'accept') return 'PAID';
    return 'PENDING';
  }
  if (s === 'pending') return 'PENDING';
  if (s === 'deny') return 'FAILED';
  if (s === 'expire') return 'EXPIRED';
  if (s === 'cancel') return 'CANCELLED';
  if (s === 'refund') return 'REFUNDED';
  if (s === 'partial_refund') return 'PARTIALLY_REFUNDED';
  return 'PENDING';
}

export function canTransitionPaymentStatus(
  current: PaymentStatus,
  next: PaymentStatus
): boolean {
  if (current === 'PAID') {
    // Paid orders cannot regress to PENDING/EXPIRED/FAILED/CANCELLED
    return next === 'REFUNDED' || next === 'PARTIALLY_REFUNDED' || next === 'PAID';
  }
  if (current === 'REFUNDED') {
    return false;
  }
  return true;
}
