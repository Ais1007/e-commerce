import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { CatalogLoader } from '@/components/store/CatalogLoader';

export default function ProductsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <CatalogLoader showHero={false} />
      <StoreFooter />
    </div>
  );
}
