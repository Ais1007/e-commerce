export type UserRole = 'CUSTOMER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
  authProvider?: 'firebase' | 'dummy';
  createdAt: string;
  updatedAt?: string;
}

export interface StoredUser extends SafeUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  shortSpec: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  gallery: string[];
  specs: ProductSpec[];
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  categoryName: string;
  price: number;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  quantity: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string | null;
  productName: string;
  categoryName: string;
  imageUrl: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  shippingAddress: string;
  shippingMethod: string;
  shippingCost: number;
  orderNote: string | null;
  subtotal: number;
  discount: number;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  midtransTransactionId: string | null;
  snapToken: string | null;
  virtualAccountNumber: string | null;
  paymentDeadline: string | null;
  stockDeducted: boolean;
  items: OrderItemSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  transactionId: string;
  transactionToken: string | null;
  paymentType: string;
  transactionStatus: string;
  appStatus: PaymentStatus;
  fraudStatus: string | null;
  amount: number;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentNotification {
  id: string;
  orderId: string | null;
  orderNumber: string;
  transactionId: string;
  eventType: 'CREATED' | 'SETTLEMENT' | 'PENDING' | 'EXPIRE' | 'DENY' | 'CANCEL';
  title: string;
  summary: string;
  paymentType: string | null;
  processingStatus: 'PROCESSED' | 'IGNORED_DUPLICATE' | 'IGNORED_OUTDATED';
  receivedAt: string;
}

export interface DashboardSummary {
  totalActiveProducts: number;
  outOfStockCount: number;
  outOfStockNames: string[];
  totalOrders: number;
  pendingOrders: number;
  paidTransactions: number;
  totalRevenue: number;
  recentOrders: Order[];
  recentNotifications: PaymentNotification[];
}
