import { mapMidtransStatus } from './format';
import type { CartItem, Order, OrderItemSnapshot, SafeUser } from './types';

export const DUMMY_ORDERS_STORAGE_KEY = 'kendastore_dummy_orders_v1';

const SHIPPING_MAP = {
  towing: { label: 'Towing Resmi KENDASTORE', cost: 350000 },
  pickup: { label: 'Ambil di Showroom Jakarta', cost: 0 },
} as const;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function makeOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `KND-DEMO-${datePart}-${rand}`;
}

function makeVirtualAccount(): string {
  const suffix = String(Math.floor(10000000 + Math.random() * 90000000));
  return `8801${suffix}`;
}

export function getDummyOrders(): Order[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(DUMMY_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o): o is Order =>
        Boolean(o) &&
        typeof o === 'object' &&
        typeof (o as Order).id === 'string' &&
        typeof (o as Order).orderNumber === 'string'
    );
  } catch {
    return [];
  }
}

function saveDummyOrders(orders: Order[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DUMMY_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    throw new Error('Gagal menyimpan pesanan demo ke penyimpanan browser.');
  }
}

export function getDummyOrdersForUser(user: SafeUser): Order[] {
  const all = getDummyOrders();
  if (user.role === 'ADMIN') return all;
  return all.filter((o) => o.userId === user.id);
}

export function findDummyOrderByIdOrNumber(idOrNumber: string): Order | null {
  return (
    getDummyOrders().find(
      (o) => o.id === idOrNumber || o.orderNumber === idOrNumber
    ) || null
  );
}

export function createDummyOrder(input: {
  user: SafeUser;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  shippingAddress: string;
  shippingMethodKey: 'towing' | 'pickup';
  orderNote?: string | null;
  items: CartItem[];
}): Order {
  if (!input.items.length) {
    throw new Error('Keranjang belanja kosong.');
  }

  const shipping = SHIPPING_MAP[input.shippingMethodKey] || SHIPPING_MAP.towing;
  const orderItems: OrderItemSnapshot[] = input.items.map((item, idx) => ({
    id: `demo-item-${Date.now()}-${idx}`,
    productId: item.productId,
    productName: item.name,
    categoryName: item.categoryName,
    imageUrl: item.imageUrl,
    price: Number(item.price),
    quantity: Math.max(1, Math.floor(item.quantity)),
    subtotal: Number(item.price) * Math.max(1, Math.floor(item.quantity)),
  }));

  const subtotal = orderItems.reduce((sum, i) => sum + i.subtotal, 0);
  const discount = 0;
  const totalAmount = subtotal - discount + shipping.cost;
  const now = new Date().toISOString();
  const id = `demo-ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const orderNumber = makeOrderNumber();
  const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const order: Order = {
    id,
    orderNumber,
    userId: input.user.id,
    customerEmail: input.user.email,
    recipientName: input.recipientName,
    recipientPhone: input.recipientPhone,
    recipientEmail: input.recipientEmail,
    shippingAddress: input.shippingAddress,
    shippingMethod: shipping.label,
    shippingCost: shipping.cost,
    orderNote: input.orderNote || null,
    subtotal,
    discount,
    totalAmount,
    orderStatus: 'PENDING_PAYMENT',
    paymentStatus: 'PENDING',
    paymentMethod: null,
    midtransTransactionId: null,
    snapToken: `DEMO-SNAP-${Date.now().toString(36).toUpperCase()}`,
    virtualAccountNumber: makeVirtualAccount(),
    paymentDeadline: deadline,
    stockDeducted: false,
    items: orderItems,
    createdAt: now,
    updatedAt: now,
  };

  saveDummyOrders([order, ...getDummyOrders()]);
  return order;
}

export function applyDummyPaymentStatus(input: {
  orderId: string;
  transactionStatus: 'settlement' | 'pending' | 'deny' | 'expire' | 'cancel';
  paymentType: string;
}): Order | null {
  const orders = getDummyOrders();
  const idx = orders.findIndex((o) => o.id === input.orderId);
  if (idx === -1) return null;

  const current = orders[idx];
  const nextPaymentStatus = mapMidtransStatus(
    input.transactionStatus,
    input.transactionStatus === 'settlement' ? 'accept' : null
  );
  const nextOrderStatus =
    nextPaymentStatus === 'PAID'
      ? 'PROCESSING'
      : nextPaymentStatus === 'FAILED' ||
          nextPaymentStatus === 'EXPIRED' ||
          nextPaymentStatus === 'CANCELLED'
        ? 'CANCELLED'
        : 'PENDING_PAYMENT';

  const updated: Order = {
    ...current,
    paymentStatus: nextPaymentStatus,
    orderStatus: nextOrderStatus,
    paymentMethod: input.paymentType,
    midtransTransactionId: `DEMO-TX-${Date.now().toString(36).toUpperCase()}`,
    stockDeducted: nextPaymentStatus === 'PAID' ? true : current.stockDeducted,
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...orders];
  nextList[idx] = updated;
  saveDummyOrders(nextList);
  return updated;
}

export function updateDummyOrderStatus(
  orderId: string,
  orderStatus: 'PROCESSING' | 'SHIPPED' | 'COMPLETED'
): Order | null {
  const orders = getDummyOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const updated: Order = {
    ...orders[idx],
    orderStatus,
    updatedAt: new Date().toISOString(),
  };
  const nextList = [...orders];
  nextList[idx] = updated;
  saveDummyOrders(nextList);
  return updated;
}
