import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { CartClient } from '@/components/store/CartClient';

export default function CartPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <StoreHeader />
      <CartClient />
      <StoreFooter />
    </div>
  );
}
