import React from 'react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { PaymentConfirmationClient } from '@/components/store/PaymentConfirmationClient';

export default async function PaymentOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <StoreHeader />
      <PaymentConfirmationClient orderId={orderId} />
      <StoreFooter />
    </div>
  );
}
