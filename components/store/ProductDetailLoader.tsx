'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { ProductDetailClient } from '@/components/store/ProductDetailClient';
import {
  fetchProductBySlugOrId,
  fetchPublicProducts,
} from '@/lib/firebase-service';
import { SEED_PRODUCTS } from '@/lib/seed-data';
import type { Product } from '@/lib/types';

export function ProductDetailLoader({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProductBySlugOrId(slug), fetchPublicProducts()])
      .then(([prod, all]) => {
        if (!active) return;
        if (prod && prod.isActive) {
          setProduct(prod);
          setRelated(all.filter((p) => p.id !== prod.id).slice(0, 4));
          return;
        }
        if (all.length === 0) {
          const fallback = SEED_PRODUCTS.find(
            (p) => p.isActive && (p.slug === slug || p.id === slug)
          );
          if (fallback) {
            setProduct(fallback);
            setRelated(
              SEED_PRODUCTS.filter((p) => p.isActive && p.id !== fallback.id).slice(0, 4)
            );
            return;
          }
        }
        setProduct(null);
      })
      .catch(() => {
        if (!active) return;
        const fallback = SEED_PRODUCTS.find(
          (p) => p.isActive && (p.slug === slug || p.id === slug)
        );
        if (fallback) {
          setProduct(fallback);
          setRelated(
            SEED_PRODUCTS.filter((p) => p.isActive && p.id !== fallback.id).slice(0, 4)
          );
          return;
        }
        setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-section-gap flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-7 h-7 animate-spin text-light-primary" aria-hidden="true" />
      </main>
    );
  }

  if (!product) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section-gap">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-10 text-center">
          <AlertCircle className="w-10 h-10 text-light-error mx-auto mb-3" aria-hidden="true" />
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Unit Tidak Ditemukan
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-6">
            Produk ini tidak tersedia atau sudah dinonaktifkan di Firestore.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>
      </main>
    );
  }

  return <ProductDetailClient product={product} related={related} />;
}
