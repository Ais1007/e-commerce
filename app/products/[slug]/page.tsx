import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductDetailLoader } from '@/components/store/ProductDetailLoader';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <ProductDetailLoader slug={slug} />
      <StoreFooter />
    </div>
  );
}
