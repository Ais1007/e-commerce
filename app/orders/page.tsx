import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { OrdersClient } from '@/components/store/OrdersClient';

export default function OrdersPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <StoreHeader />
      <OrdersClient />
      <StoreFooter />
    </div>
  );
}
