import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { CheckoutClient } from '@/components/store/CheckoutClient';

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <StoreHeader />
      <CheckoutClient />
      <StoreFooter />
    </div>
  );
}
