'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Database, Loader2, LogIn, Sparkles } from 'lucide-react';
import { CatalogClient } from '@/components/store/CatalogClient';
import { useStore } from '@/components/providers/StoreProvider';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '@/lib/seed-data';
import {
  fetchPublicCategories,
  fetchPublicProducts,
  seedInitialCatalogToFirestore,
} from '@/lib/firebase-service';
import type { Category, Product } from '@/lib/types';

export function CatalogLoader({ showHero = true }: { showHero?: boolean }) {
  const { user, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        fetchPublicProducts(),
        fetchPublicCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch {
      setProducts([]);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPublicProducts(), fetchPublicCategories()])
      .then(([prods, cats]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setCategories([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isFirebaseAdmin = user?.role === 'ADMIN' && user.authProvider !== 'dummy';

  function handleLoadDemoCatalog() {
    setProducts(SEED_PRODUCTS.filter((p) => p.isActive));
    setCategories(SEED_CATEGORIES.filter((c) => c.isActive));
    showToast('Katalog demo lokal berhasil ditampilkan');
  }

  async function handleSeedCatalog() {
    if (!isFirebaseAdmin || !user) {
      showToast(
        'Untuk menulis ke Cloud Firestore, silakan masuk dengan akun Google Admin.',
        'error'
      );
      return;
    }
    setSeeding(true);
    try {
      await seedInitialCatalogToFirestore(user.id);
      showToast('Katalog awal berhasil disimpan ke Cloud Firestore');
      await loadCatalog();
    } catch {
      showToast('Gagal memuat katalog awal ke Firestore', 'error');
    } finally {
      setSeeding(false);
    }
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section-gap flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-light-primary" aria-hidden="true" />
        <p className="font-body text-body-md text-light-on-surface-variant">
          Memuat katalog unit dari Cloud Firestore...
        </p>
      </main>
    );
  }

  if (products.length === 0) {
    return (
      <main className="flex-1 max-w-4xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center flex flex-col items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-primary">
            <Database className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Katalog Firestore Belum Berisi Unit
          </h1>
          <p className="text-body-md text-light-on-surface-variant max-w-md">
            {user?.authProvider === 'dummy'
              ? 'Anda sedang masuk menggunakan akun Dummy. Penulisan ke Cloud Firestore memerlukan akun Google Admin terverifikasi, atau tampilkan katalog demo lokal untuk mencoba aplikasi.'
              : 'Database aplikasi terhubung ke Cloud Firestore. Masuk sebagai Admin Google untuk memuat 4 kategori dan 8 unit awal secara satu kali ke database, atau lihat katalog demo lokal.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {isFirebaseAdmin ? (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalog()}
                className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
              >
                {seeding ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan ke Firestore...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4" aria-hidden="true" />
                    <span>Muat Katalog Awal ke Firestore</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                href="/login?next=/"
                className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Masuk dengan Google (Admin)</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleLoadDemoCatalog}
              className="inline-flex items-center gap-2 px-gutter-lg py-2.5 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
            >
              <Sparkles className="w-4 h-4 text-light-primary" aria-hidden="true" />
              <span>Tampilkan Katalog Demo Lokal</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <CatalogClient
      initialProducts={products}
      categories={categories}
      showHero={showHero}
    />
  );
}
