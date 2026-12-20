'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { ensureUserProfile } from '@/lib/firebase-service';
import {
  authenticateDummyAccount,
  clearActiveDummySession,
  createDummyAccount,
  getActiveDummySession,
  loginAsDummyAccountById,
  setActiveDummySession,
  toSafeUser,
  type CreateDummyAccountInput,
} from '@/lib/dummy-auth';
import { STITCH_IMAGES } from '@/lib/seed-data';
import type { CartItem, Product, SafeUser } from '@/lib/types';

const CART_STORAGE_KEY = 'kendastore_cart_v1';

const DEFAULT_DEMO_CART: CartItem[] = [
  {
    id: 'cart-prod-alva-cervo-q',
    productId: 'prod-alva-cervo-q',
    slug: 'alva-cervo-q-abs-2026',
    name: 'Alva Cervo Q ABS 2026',
    categoryName: 'Motor Listrik',
    price: 42750000,
    stock: 6,
    imageUrl: STITCH_IMAGES.alva,
    isActive: true,
    quantity: 1,
  },
  {
    id: 'cart-prod-helm-kyt-nz',
    productId: 'prod-helm-kyt-nz',
    slug: 'helm-carbon-full-face-kyt-nz',
    name: 'Helm Carbon Full-Face KYT NZ',
    categoryName: 'Aksesori Resmi',
    price: 3650000,
    stock: 14,
    imageUrl: STITCH_IMAGES.helm,
    isActive: true,
    quantity: 1,
  },
];

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface StoreContextValue {
  user: SafeUser | null;
  authLoaded: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  signInWithGoogle: () => Promise<SafeUser>;
  loginWithDummy: (email: string, password: string) => SafeUser;
  loginWithDummyId: (id: string) => SafeUser;
  registerWithDummy: (input: CreateDummyAccountInput) => SafeUser;
  syncDummySession: () => void;
  refreshUser: () => Promise<SafeUser | null>;
  logout: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => boolean;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  restoreDemoCart: () => void;
  showToast: (message: string, tone?: 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(DEFAULT_DEMO_CART);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2900);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        const dummyUser = getActiveDummySession();
        setUser(dummyUser);
        setAuthLoaded(true);
        return;
      }
      clearActiveDummySession();
      ensureUserProfile(fbUser)
        .then((profile) => {
          setUser({ ...profile, authProvider: 'firebase' });
        })
        .catch(() => {
          setUser({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
            email: fbUser.email || '',
            role: 'CUSTOMER',
            phone: fbUser.phoneNumber || null,
            photoURL: fbUser.photoURL || null,
            emailVerified: fbUser.emailVerified,
            authProvider: 'firebase',
            createdAt: new Date().toISOString(),
          });
        })
        .finally(() => {
          setAuthLoaded(true);
        });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (raw !== null) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) {
            setCart(parsed);
          }
        }
      } catch {
        // Keep default demo cart
      } finally {
        setCartHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartHydrated]);

  const signInWithGoogle = useCallback(async (): Promise<SafeUser> => {
    const cred = await signInWithPopup(auth, googleProvider);
    clearActiveDummySession();
    const profile = await ensureUserProfile(cred.user);
    const firebaseUser: SafeUser = { ...profile, authProvider: 'firebase' };
    setUser(firebaseUser);
    return firebaseUser;
  }, []);

  const loginWithDummy = useCallback((email: string, password: string): SafeUser => {
    const profile = authenticateDummyAccount(email, password);
    setUser(profile);
    return profile;
  }, []);

  const loginWithDummyId = useCallback((id: string): SafeUser => {
    const profile = loginAsDummyAccountById(id);
    setUser(profile);
    return profile;
  }, []);

  const registerWithDummy = useCallback((input: CreateDummyAccountInput): SafeUser => {
    const created = createDummyAccount(input);
    setActiveDummySession(created.id);
    const profile = toSafeUser(created);
    setUser(profile);
    return profile;
  }, []);

  const syncDummySession = useCallback(() => {
    if (auth.currentUser) return;
    setUser(getActiveDummySession());
  }, []);

  const refreshUser = useCallback(async (): Promise<SafeUser | null> => {
    if (!auth.currentUser) {
      const dummyUser = getActiveDummySession();
      setUser(dummyUser);
      return dummyUser;
    }
    const profile = await ensureUserProfile(auth.currentUser);
    const firebaseUser: SafeUser = { ...profile, authProvider: 'firebase' };
    setUser(firebaseUser);
    return firebaseUser;
  }, []);

  const logout = useCallback(async () => {
    clearActiveDummySession();
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    showToast('Anda telah keluar dari akun');
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, quantity = 1): boolean => {
      if (!product.isActive) {
        showToast('Produk sedang tidak aktif', 'error');
        return false;
      }
      if (product.stock <= 0) {
        showToast('Maaf, stok unit habis', 'error');
        return false;
      }
      const safeQty = Math.max(1, Math.floor(quantity));
      let added = true;
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + safeQty);
          if (existing.quantity >= product.stock) {
            added = false;
            return prev;
          }
          return prev.map((i) =>
            i.productId === product.id
              ? {
                  ...i,
                  quantity: nextQty,
                  price: product.price,
                  stock: product.stock,
                  imageUrl: product.imageUrl,
                }
              : i
          );
        }
        return [
          ...prev,
          {
            id: `cart-${product.id}`,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            categoryName: product.categoryName,
            price: product.price,
            stock: product.stock,
            imageUrl: product.imageUrl,
            isActive: product.isActive,
            quantity: Math.min(product.stock, safeQty),
          },
        ];
      });
      if (!added) {
        showToast(`Maksimal ${product.stock} unit sesuai stok tersedia`, 'error');
        return false;
      }
      showToast(
        safeQty > 1
          ? `${safeQty}× ${product.name} ditambahkan ke keranjang`
          : `${product.name} ditambahkan ke keranjang`
      );
      return true;
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const clamped = Math.max(1, Math.min(item.stock, Math.floor(quantity)));
        return { ...item, quantity: clamped };
      })
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const target = prev.find((i) => i.productId === productId);
        if (target) {
          showToast(`${target.name} dihapus dari keranjang`);
        }
        return prev.filter((i) => i.productId !== productId);
      });
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const restoreDemoCart = useCallback(() => {
    setCart(DEFAULT_DEMO_CART);
    showToast('Contoh keranjang berhasil dipulihkan');
  }, [showToast]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoaded,
        cart,
        cartCount,
        cartSubtotal,
        signInWithGoogle,
        loginWithDummy,
        loginWithDummyId,
        registerWithDummy,
        syncDummySession,
        refreshUser,
        logout,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        restoreDemoCart,
        showToast,
      }}
    >
      {children}

      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-inverse-surface text-light-inverse-on-surface rounded-sm border border-light-outline-variant shadow-md max-w-sm"
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#FFB4AB] shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
            )}
            <span className="text-body-md font-medium">{toast.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
