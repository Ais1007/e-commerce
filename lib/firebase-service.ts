'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import { SEED_CATEGORIES, SEED_PRODUCTS, STITCH_IMAGES } from './seed-data';
import {
  canTransitionPaymentStatus,
  mapMidtransStatus,
  slugify,
} from './format';
import type {
  CartItem,
  Category,
  DashboardSummary,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PaymentNotification,
  PaymentRecord,
  PaymentStatus,
  Product,
  SafeUser,
} from './types';

export const BOOTSTRAP_ADMIN_EMAIL = 'aissyahriztaaira@gmail.com';

const SHIPPING_MAP = {
  towing: { label: 'Towing Resmi KENDASTORE', cost: 350000 },
  pickup: { label: 'Ambil di Showroom Jakarta', cost: 0 },
} as const;

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

function sanitizeSlug(raw: string): string {
  const s = slugify(raw);
  return (s || 'item').slice(0, 160);
}

function mapCategoryDoc(id: string, data: Record<string, unknown>): Category {
  return {
    id,
    name: String(data.name || ''),
    slug: String(data.slug || ''),
    isActive: Boolean(data.isActive),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapProductDoc(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    sku: String(data.sku || ''),
    categoryId: String(data.categoryId || ''),
    categoryName: String(data.categoryName || ''),
    name: String(data.name || ''),
    slug: String(data.slug || ''),
    shortSpec: String(data.shortSpec || ''),
    description: String(data.description || ''),
    price: Number(data.price || 0),
    stock: Math.floor(Number(data.stock || 0)),
    imageUrl: String(data.imageUrl || ''),
    gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    specs: Array.isArray(data.specs)
      ? data.specs.map((s) => {
          const obj = s as Record<string, unknown>;
          return { label: String(obj.label || ''), value: String(obj.value || '') };
        })
      : [],
    isFeatured: Boolean(data.isFeatured),
    isActive: Boolean(data.isActive),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapOrderDoc(id: string, data: Record<string, unknown>): Order {
  return {
    id,
    orderNumber: String(data.orderNumber || id),
    userId: String(data.userId || ''),
    customerEmail: String(data.customerEmail || ''),
    recipientName: String(data.recipientName || ''),
    recipientPhone: String(data.recipientPhone || ''),
    recipientEmail: String(data.recipientEmail || ''),
    shippingAddress: String(data.shippingAddress || ''),
    shippingMethod: String(data.shippingMethod || ''),
    shippingCost: Number(data.shippingCost || 0),
    orderNote: data.orderNote ? String(data.orderNote) : null,
    subtotal: Number(data.subtotal || 0),
    discount: Number(data.discount || 0),
    totalAmount: Number(data.totalAmount || 0),
    orderStatus: (data.orderStatus as OrderStatus) || 'PENDING_PAYMENT',
    paymentStatus: (data.paymentStatus as PaymentStatus) || 'PENDING',
    paymentMethod: data.paymentMethod ? String(data.paymentMethod) : null,
    midtransTransactionId: data.midtransTransactionId
      ? String(data.midtransTransactionId)
      : null,
    snapToken: data.snapToken ? String(data.snapToken) : null,
    virtualAccountNumber: data.virtualAccountNumber
      ? String(data.virtualAccountNumber)
      : null,
    paymentDeadline: data.paymentDeadline ? String(data.paymentDeadline) : null,
    stockDeducted: Boolean(data.stockDeducted),
    items: Array.isArray(data.items)
      ? data.items.map((item) => {
          const o = item as Record<string, unknown>;
          return {
            id: String(o.id || ''),
            productId: o.productId ? String(o.productId) : null,
            productName: String(o.productName || ''),
            categoryName: String(o.categoryName || ''),
            imageUrl: String(o.imageUrl || ''),
            price: Number(o.price || 0),
            quantity: Math.floor(Number(o.quantity || 1)),
            subtotal: Number(o.subtotal || 0),
          };
        })
      : [],
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapPaymentDoc(id: string, data: Record<string, unknown>): PaymentRecord {
  return {
    id,
    orderId: String(data.orderId || ''),
    orderNumber: String(data.orderNumber || ''),
    transactionId: String(data.transactionId || ''),
    transactionToken: data.transactionToken ? String(data.transactionToken) : null,
    paymentType: String(data.paymentType || ''),
    transactionStatus: String(data.transactionStatus || ''),
    appStatus: (data.appStatus as PaymentStatus) || 'PENDING',
    fraudStatus: data.fraudStatus ? String(data.fraudStatus) : null,
    amount: Number(data.amount || 0),
    paidAt: data.paidAt ? String(data.paidAt) : null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapNotificationDoc(
  id: string,
  data: Record<string, unknown>
): PaymentNotification {
  return {
    id,
    orderId: data.orderId ? String(data.orderId) : null,
    orderNumber: String(data.orderNumber || ''),
    transactionId: String(data.transactionId || ''),
    eventType: (data.eventType as PaymentNotification['eventType']) || 'CREATED',
    title: String(data.title || ''),
    summary: String(data.summary || ''),
    paymentType: data.paymentType ? String(data.paymentType) : null,
    processingStatus:
      (data.processingStatus as PaymentNotification['processingStatus']) ||
      'PROCESSED',
    receivedAt: toIsoString(data.receivedAt),
  };
}

// ==================== Users & Auth Profile ====================

export async function ensureUserProfile(fbUser: FirebaseUser): Promise<SafeUser> {
  const uid = fbUser.uid;
  const userRef = doc(db, 'users', uid);
  const email = (fbUser.email || '').toLowerCase();
  const isBootstrapAdmin =
    Boolean(fbUser.emailVerified) && email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  let hasAdminMarker = false;
  if (!isBootstrapAdmin && fbUser.emailVerified) {
    try {
      const markerSnap = await getDoc(doc(db, 'admins', uid));
      hasAdminMarker = markerSnap.exists();
    } catch {
      hasAdminMarker = false;
    }
  }

  const effectiveAdmin = isBootstrapAdmin || hasAdminMarker;

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data() as Record<string, unknown>;
    const role = effectiveAdmin ? 'ADMIN' : ((data.role as SafeUser['role']) || 'CUSTOMER');
    return {
      id: uid,
      name: String(data.name || fbUser.displayName || email.split('@')[0] || 'Customer'),
      email: String(data.email || email),
      role,
      phone: data.phone ? String(data.phone) : null,
      photoURL: data.photoURL ? String(data.photoURL) : fbUser.photoURL || null,
      emailVerified: fbUser.emailVerified,
      createdAt: toIsoString(data.createdAt),
    };
  }

  const initialName = (
    fbUser.displayName ||
    email.split('@')[0] ||
    'Pelanggan KENDASTORE'
  ).slice(0, 120);

  const payload = {
    uid,
    name: initialName,
    email: email.slice(0, 160),
    phone: fbUser.phoneNumber ? fbUser.phoneNumber.slice(0, 30) : null,
    photoURL: fbUser.photoURL ? fbUser.photoURL.slice(0, 500) : null,
    role: effectiveAdmin ? 'ADMIN' : 'CUSTOMER',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
  }

  return {
    id: uid,
    name: initialName,
    email: payload.email,
    role: effectiveAdmin ? 'ADMIN' : 'CUSTOMER',
    phone: payload.phone,
    photoURL: payload.photoURL,
    emailVerified: fbUser.emailVerified,
    createdAt: new Date().toISOString(),
  };
}

export async function updateUserProfile(
  uid: string,
  updates: { name: string; phone?: string | null }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: updates.name.trim().slice(0, 120),
      phone: updates.phone ? updates.phone.trim().slice(0, 30) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

function requireFirebaseUser() {
  if (!auth.currentUser) {
    throw new Error(
      'Aksi ini memerlukan login Google (Firebase Auth). Akun dummy hanya untuk simulasi lokal.'
    );
  }
  return auth.currentUser;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const message = (err as { message?: unknown }).message;
  return (
    code === 'permission-denied' ||
    (typeof message === 'string' && message.includes('Missing or insufficient permissions'))
  );
}

// ==================== Public Catalog ====================

export async function fetchPublicCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      console.warn('Firestore public categories blocked by rules; falling back to empty list.');
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllCategories(): Promise<Category[]> {
  requireFirebaseUser();
  const path = 'categories';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPublicProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      console.warn('Firestore public products blocked by rules; falling back to empty list.');
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllProducts(): Promise<Product[]> {
  requireFirebaseUser();
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchProductBySlugOrId(slugOrId: string): Promise<Product | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      where('slug', '==', slugOrId),
      limit(1)
    );
    const bySlug = await getDocs(q);
    if (!bySlug.empty) {
      const d = bySlug.docs[0];
      return mapProductDoc(d.id, d.data() as Record<string, unknown>);
    }
    const safeId = sanitizeId(slugOrId);
    const direct = await getDoc(doc(db, path, safeId));
    if (direct.exists()) {
      return mapProductDoc(direct.id, direct.data() as Record<string, unknown>);
    }
    return null;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      console.warn(`Firestore product read blocked for ${slugOrId}; returning null.`);
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `${path}/${slugOrId}`);
  }
}

// ==================== One-Time Guarded Seed (Admin Action Only) ====================

export async function isCatalogSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'meta', 'seedState'));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch {
    return false;
  }
}

export async function seedInitialCatalogToFirestore(adminUid: string): Promise<void> {
  requireFirebaseUser();
  const batch = writeBatch(db);

  for (const cat of SEED_CATEGORIES) {
    const catRef = doc(db, 'categories', sanitizeId(cat.id));
    batch.set(catRef, {
      name: cat.name.slice(0, 80),
      slug: sanitizeSlug(cat.slug),
      isActive: cat.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const prod of SEED_PRODUCTS) {
    const prodRef = doc(db, 'products', sanitizeId(prod.id));
    batch.set(prodRef, {
      sku: prod.sku.slice(0, 40),
      categoryId: sanitizeId(prod.categoryId),
      categoryName: prod.categoryName.slice(0, 80),
      name: prod.name.slice(0, 140),
      slug: sanitizeSlug(prod.slug),
      shortSpec: prod.shortSpec.slice(0, 200),
      description: prod.description.slice(0, 2000),
      price: Number(prod.price),
      stock: Math.floor(Number(prod.stock)),
      imageUrl: prod.imageUrl.slice(0, 1000),
      gallery: prod.gallery.slice(0, 8),
      specs: prod.specs.slice(0, 12),
      isFeatured: prod.isFeatured,
      isActive: prod.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'meta', 'seedState'), {
    seeded: true,
    seededBy: sanitizeId(adminUid),
    seededAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}

// ==================== Admin Catalog CRUD ====================

export async function adminCreateCategory(
  name: string,
  slug?: string
): Promise<Category> {
  requireFirebaseUser();
  const cleanName = name.trim().slice(0, 80);
  const cleanSlug = sanitizeSlug(slug?.trim() || cleanName);
  const id = sanitizeId(`cat-${cleanSlug}-${Date.now().toString(36)}`);
  const path = `categories/${id}`;

  try {
    await setDoc(doc(db, 'categories', id), {
      name: cleanName,
      slug: cleanSlug,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  const now = new Date().toISOString();
  return {
    id,
    name: cleanName,
    slug: cleanSlug,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}

export async function adminUpdateCategory(
  id: string,
  updates: { name?: string; slug?: string; isActive?: boolean }
): Promise<Category> {
  requireFirebaseUser();
  const safeId = sanitizeId(id);
  const path = `categories/${safeId}`;
  const ref = doc(db, 'categories', safeId);

  let currentSnap;
  try {
    currentSnap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
  if (!currentSnap.exists()) {
    throw new Error('Kategori tidak ditemukan.');
  }
  const current = mapCategoryDoc(currentSnap.id, currentSnap.data() as Record<string, unknown>);
  const nextName = (updates.name?.trim() || current.name).slice(0, 80);
  const nextSlug = sanitizeSlug(updates.slug?.trim() || current.slug);
  const nextActive = updates.isActive ?? current.isActive;

  try {
    await updateDoc(ref, {
      name: nextName,
      slug: nextSlug,
      isActive: nextActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...current,
    name: nextName,
    slug: nextSlug,
    isActive: nextActive,
    updatedAt: new Date().toISOString(),
  };
}

export async function adminDeleteCategory(id: string): Promise<void> {
  requireFirebaseUser();
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'categories', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${safeId}`);
  }
}

export async function adminCreateProduct(input: {
  name: string;
  sku?: string;
  categoryId: string;
  categoryName: string;
  price: number;
  stock: number;
  shortSpec?: string;
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}): Promise<Product> {
  requireFirebaseUser();
  const cleanName = input.name.trim().slice(0, 140);
  const cleanSlug = sanitizeSlug(cleanName);
  const id = sanitizeId(`prod-${cleanSlug.slice(0, 40)}-${Date.now().toString(36)}`);
  const sku = (input.sku?.trim() || `KND-${Date.now().toString().slice(-5)}`).slice(0, 40);
  const imageUrl = (input.imageUrl?.trim() || STITCH_IMAGES.alva).slice(0, 1000);
  const shortSpec = (input.shortSpec?.trim() || 'Unit resmi showroom KENDASTORE').slice(0, 200);
  const description = (
    input.description?.trim() ||
    `${cleanName} tersedia resmi melalui showroom KENDASTORE dengan pembayaran terverifikasi Midtrans.`
  ).slice(0, 2000);
  const price = Math.max(0, Number(input.price || 0));
  const stock = Math.max(0, Math.floor(Number(input.stock || 0)));
  const isActive = input.isActive ?? true;
  const specs = [
    { label: 'SKU', value: sku },
    { label: 'Kategori', value: input.categoryName.slice(0, 80) },
  ];

  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      sku,
      categoryId: sanitizeId(input.categoryId),
      categoryName: input.categoryName.slice(0, 80),
      name: cleanName,
      slug: cleanSlug,
      shortSpec,
      description,
      price,
      stock,
      imageUrl,
      gallery: [imageUrl],
      specs,
      isFeatured: false,
      isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  const now = new Date().toISOString();
  return {
    id,
    sku,
    categoryId: sanitizeId(input.categoryId),
    categoryName: input.categoryName.slice(0, 80),
    name: cleanName,
    slug: cleanSlug,
    shortSpec,
    description,
    price,
    stock,
    imageUrl,
    gallery: [imageUrl],
    specs,
    isFeatured: false,
    isActive,
    createdAt: now,
    updatedAt: now,
  };
}

export async function adminUpdateProduct(
  id: string,
  updates: Partial<{
    name: string;
    sku: string;
    categoryId: string;
    categoryName: string;
    price: number;
    stock: number;
    shortSpec: string;
    description: string;
    imageUrl: string;
    isActive: boolean;
  }>
): Promise<Product> {
  requireFirebaseUser();
  const safeId = sanitizeId(id);
  const path = `products/${safeId}`;
  const ref = doc(db, 'products', safeId);

  let currentSnap;
  try {
    currentSnap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
  if (!currentSnap.exists()) {
    throw new Error('Produk tidak ditemukan.');
  }
  const current = mapProductDoc(currentSnap.id, currentSnap.data() as Record<string, unknown>);
  const nextName = (updates.name?.trim() || current.name).slice(0, 140);
  const nextImageUrl = (updates.imageUrl?.trim() || current.imageUrl).slice(0, 1000);
  const nextGallery =
    updates.imageUrl && updates.imageUrl.trim() !== current.imageUrl
      ? [nextImageUrl]
      : current.gallery.slice(0, 8);

  const nextData = {
    sku: (updates.sku?.trim() || current.sku).slice(0, 40),
    categoryId: sanitizeId(updates.categoryId || current.categoryId),
    categoryName: (updates.categoryName || current.categoryName).slice(0, 80),
    name: nextName,
    slug: sanitizeSlug(updates.name ? nextName : current.slug),
    shortSpec: (updates.shortSpec ?? current.shortSpec).slice(0, 200),
    description: (updates.description ?? current.description).slice(0, 2000),
    price: updates.price !== undefined ? Math.max(0, Number(updates.price)) : current.price,
    stock:
      updates.stock !== undefined
        ? Math.max(0, Math.floor(Number(updates.stock)))
        : current.stock,
    imageUrl: nextImageUrl,
    gallery: nextGallery,
    specs: current.specs.slice(0, 12),
    isFeatured: current.isFeatured,
    isActive: updates.isActive ?? current.isActive,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(ref, nextData);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...current,
    ...nextData,
    updatedAt: new Date().toISOString(),
  };
}

export async function adminDeleteProduct(id: string): Promise<void> {
  requireFirebaseUser();
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${safeId}`);
  }
}

// ==================== Orders & Payments ====================

export async function createOrderInFirestore(input: {
  user: SafeUser;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  shippingAddress: string;
  shippingMethodKey: 'towing' | 'pickup';
  orderNote?: string | null;
  items: CartItem[];
}): Promise<Order> {
  requireFirebaseUser();
  if (!input.items.length) {
    throw new Error('Keranjang belanja kosong.');
  }

  // Re-validate prices & stock against live Firestore product documents
  const verifiedItems: OrderItemSnapshot[] = [];
  for (const cartItem of input.items.slice(0, 20)) {
    const pSnap = await getDoc(doc(db, 'products', sanitizeId(cartItem.productId)));
    if (!pSnap.exists()) {
      throw new Error(`Produk ${cartItem.name} tidak ditemukan di Firestore.`);
    }
    const prod = mapProductDoc(pSnap.id, pSnap.data() as Record<string, unknown>);
    if (!prod.isActive) {
      throw new Error(`Produk ${prod.name} sedang nonaktif.`);
    }
    if (prod.stock < cartItem.quantity) {
      throw new Error(`Stok ${prod.name} tidak mencukupi (sisa ${prod.stock} unit).`);
    }
    verifiedItems.push({
      id: makeId('item'),
      productId: prod.id,
      productName: prod.name,
      categoryName: prod.categoryName,
      imageUrl: prod.imageUrl,
      price: prod.price,
      quantity: cartItem.quantity,
      subtotal: prod.price * cartItem.quantity,
    });
  }

  const shipping = SHIPPING_MAP[input.shippingMethodKey];
  const subtotal = verifiedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = 0;
  const totalAmount = subtotal - discount + shipping.cost;
  const orderId = makeId('ord');
  const orderNumber = `KND-${new Date().getFullYear()}-${String(
    Math.floor(1000 + Math.random() * 9000)
  )}`;
  const transactionId = `MID-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const snapToken = `SNAP-${orderId.slice(-10).toUpperCase()}`;
  const vaNumber = `8801${Date.now().toString().slice(-12)}`;
  const paymentDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const orderDoc = {
    orderNumber,
    userId: input.user.id,
    customerEmail: input.user.email.toLowerCase().slice(0, 160),
    recipientName: input.recipientName.trim().slice(0, 120),
    recipientPhone: input.recipientPhone.trim().slice(0, 30),
    recipientEmail: input.recipientEmail.trim().toLowerCase().slice(0, 160),
    shippingAddress: input.shippingAddress.trim().slice(0, 500),
    shippingMethod: shipping.label,
    shippingCost: shipping.cost,
    orderNote: input.orderNote ? input.orderNote.trim().slice(0, 300) : null,
    subtotal,
    discount,
    totalAmount,
    orderStatus: 'PENDING_PAYMENT' as OrderStatus,
    paymentStatus: 'PENDING' as PaymentStatus,
    paymentMethod: 'BCA Virtual Account',
    midtransTransactionId: transactionId,
    snapToken,
    virtualAccountNumber: vaNumber,
    paymentDeadline,
    stockDeducted: false,
    items: verifiedItems,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const paymentId = makeId('pay');
  const notifId = makeId('notif');

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', orderId), orderDoc);
  batch.set(doc(db, 'payments', paymentId), {
    orderId,
    orderNumber,
    userId: input.user.id,
    transactionId,
    transactionToken: snapToken,
    paymentType: 'bca_va',
    transactionStatus: 'pending',
    appStatus: 'PENDING',
    fraudStatus: null,
    amount: totalAmount,
    paidAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'paymentNotifications', notifId), {
    orderId,
    orderNumber,
    userId: input.user.id,
    transactionId,
    eventType: 'CREATED',
    title: 'Pesanan Baru Dibuat',
    summary: `Pesanan ${orderNumber} senilai Rp ${totalAmount.toLocaleString('id-ID')} menunggu pembayaran.`,
    paymentType: 'bca_va',
    processingStatus: 'PROCESSED',
    receivedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
  }

  const now = new Date().toISOString();
  return {
    id: orderId,
    ...orderDoc,
    createdAt: now,
    updatedAt: now,
  };
}

export async function fetchCustomerOrders(uid: string): Promise<Order[]> {
  requireFirebaseUser();
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  requireFirebaseUser();
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapOrderDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllPayments(): Promise<PaymentRecord[]> {
  requireFirebaseUser();
  const path = 'payments';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => mapPaymentDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchOrderByIdOrNumber(
  idOrNumber: string,
  user: SafeUser
): Promise<Order | null> {
  requireFirebaseUser();
  const path = 'orders';
  try {
    const safeId = sanitizeId(idOrNumber);
    const direct = await getDoc(doc(db, path, safeId));
    if (direct.exists()) {
      return mapOrderDoc(direct.id, direct.data() as Record<string, unknown>);
    }
  } catch {
    // Try orderNumber query below
  }

  try {
    const constraints =
      user.role === 'ADMIN'
        ? [where('orderNumber', '==', idOrNumber), limit(1)]
        : [
            where('userId', '==', user.id),
            where('orderNumber', '==', idOrNumber),
            limit(1),
          ];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return mapOrderDoc(d.id, d.data() as Record<string, unknown>);
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${path}/${idOrNumber}`);
  }
}

export async function applyPaymentStatusInFirestore(input: {
  order: Order;
  user: SafeUser;
  transactionStatus: 'settlement' | 'pending' | 'deny' | 'expire' | 'cancel';
  paymentType: string;
}): Promise<Order> {
  requireFirebaseUser();
  const { order, user, transactionStatus, paymentType } = input;
  const nextPaymentStatus = mapMidtransStatus(
    transactionStatus,
    transactionStatus === 'settlement' ? 'accept' : null
  );

  if (!canTransitionPaymentStatus(order.paymentStatus, nextPaymentStatus)) {
    return order;
  }

  let nextOrderStatus: OrderStatus = order.orderStatus;
  if (nextPaymentStatus === 'PAID') nextOrderStatus = 'PROCESSING';
  else if (nextPaymentStatus === 'PENDING') nextOrderStatus = 'PENDING_PAYMENT';
  else if (
    nextPaymentStatus === 'FAILED' ||
    nextPaymentStatus === 'EXPIRED' ||
    nextPaymentStatus === 'CANCELLED'
  ) {
    nextOrderStatus = 'CANCELLED';
  }

  const labelMap: Record<string, string> = {
    bca_va: 'BCA Virtual Account',
    qris: 'QRIS (Semua E-Wallet)',
    credit_card: 'Kartu Kredit / Debit',
  };
  const paymentMethodLabel = labelMap[paymentType] || paymentType;
  const eventType =
    transactionStatus === 'settlement'
      ? 'SETTLEMENT'
      : transactionStatus === 'pending'
        ? 'PENDING'
        : transactionStatus === 'deny'
          ? 'DENY'
          : transactionStatus === 'expire'
            ? 'EXPIRE'
            : 'CANCEL';

  const notifTitle =
    nextPaymentStatus === 'PAID'
      ? 'Pembayaran Terverifikasi (PAID)'
      : nextPaymentStatus === 'PENDING'
        ? 'Menunggu Pembayaran'
        : 'Pembayaran Gagal / Dibatalkan';

  const txId = order.midtransTransactionId || `MID-${Date.now()}`;
  const notifId = makeId('notif');
  const payId = makeId('pay');

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', order.id);

  // If current user is ADMIN and payment settles, atomically deduct stock once
  let stockDeducted = order.stockDeducted;
  if (nextPaymentStatus === 'PAID' && !order.stockDeducted && user.role === 'ADMIN') {
    for (const item of order.items) {
      if (!item.productId) continue;
      const pRef = doc(db, 'products', sanitizeId(item.productId));
      const pSnap = await getDoc(pRef);
      if (pSnap.exists()) {
        const currentStock = Math.floor(Number(pSnap.data()?.stock || 0));
        batch.update(pRef, {
          stock: Math.max(0, currentStock - item.quantity),
          updatedAt: serverTimestamp(),
        });
      }
    }
    stockDeducted = true;
  }

  const orderUpdate: Record<string, unknown> = {
    paymentStatus: nextPaymentStatus,
    orderStatus: nextOrderStatus,
    paymentMethod: paymentMethodLabel,
    midtransTransactionId: txId,
    updatedAt: serverTimestamp(),
  };
  if (user.role === 'ADMIN') {
    orderUpdate.stockDeducted = stockDeducted;
  }
  batch.update(orderRef, orderUpdate);

  batch.set(doc(db, 'payments', payId), {
    orderId: order.id,
    orderNumber: order.orderNumber,
    userId: user.id,
    transactionId: txId,
    transactionToken: order.snapToken || null,
    paymentType: paymentType.slice(0, 60),
    transactionStatus,
    appStatus: nextPaymentStatus,
    fraudStatus: transactionStatus === 'settlement' ? 'accept' : null,
    amount: order.totalAmount,
    paidAt: nextPaymentStatus === 'PAID' ? new Date().toISOString() : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'paymentNotifications', notifId), {
    orderId: order.id,
    orderNumber: order.orderNumber,
    userId: user.id,
    transactionId: txId,
    eventType,
    title: notifTitle,
    summary: `Status transaksi ${order.orderNumber} diperbarui menjadi ${nextPaymentStatus} (${paymentMethodLabel}).`,
    paymentType: paymentType.slice(0, 60),
    processingStatus: 'PROCESSED',
    receivedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${order.id}`);
  }

  return {
    ...order,
    paymentStatus: nextPaymentStatus,
    orderStatus: nextOrderStatus,
    paymentMethod: paymentMethodLabel,
    midtransTransactionId: txId,
    stockDeducted,
    updatedAt: new Date().toISOString(),
  };
}

export async function adminUpdateOrderStatus(
  orderId: string,
  orderStatus: 'PROCESSING' | 'SHIPPED' | 'COMPLETED'
): Promise<void> {
  requireFirebaseUser();
  const safeId = sanitizeId(orderId);
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      orderStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${safeId}`);
  }
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  requireFirebaseUser();
  const [products, orders, notifSnap] = await Promise.all([
    fetchAllProducts(),
    fetchAllOrders(),
    getDocs(query(collection(db, 'paymentNotifications'), limit(20))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'paymentNotifications');
    }),
  ]);

  const notifications = notifSnap.docs
    .map((d) => mapNotificationDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
    .slice(0, 8);

  const activeProducts = products.filter((p) => p.isActive);
  const outOfStock = activeProducts.filter((p) => p.stock <= 0);
  const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID');
  const pendingOrders = orders.filter((o) => o.paymentStatus === 'PENDING');
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    totalActiveProducts: activeProducts.length,
    outOfStockCount: outOfStock.length,
    outOfStockNames: outOfStock.map((p) => p.name),
    totalOrders: orders.length,
    pendingOrders: pendingOrders.length,
    paidTransactions: paidOrders.length,
    totalRevenue,
    recentOrders: orders.slice(0, 6),
    recentNotifications: notifications,
  };
}
