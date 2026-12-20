import React from 'react';
import type { PaymentStatus } from '@/lib/types';

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return (
      <span
        role="status"
        className="inline-flex items-center px-gutter-sm py-gutter-xs bg-light-error-container text-light-on-error-container rounded-full font-label text-label-sm whitespace-nowrap shrink-0"
      >
        Stok Habis
      </span>
    );
  }
  if (stock <= 2) {
    return (
      <span
        role="status"
        className="inline-flex items-center px-gutter-sm py-gutter-xs bg-warning text-on-warning rounded-full font-label text-label-sm whitespace-nowrap shrink-0 tabular-nums"
      >
        Sisa {stock} Unit
      </span>
    );
  }
  return (
    <span
      role="status"
      className="inline-flex items-center px-gutter-sm py-gutter-xs bg-success text-on-success rounded-full font-label text-label-sm whitespace-nowrap shrink-0 tabular-nums"
    >
      Tersedia ({stock})
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  suffix,
}: {
  status: PaymentStatus;
  suffix?: string | null;
}) {
  const label = suffix ? `${status} · ${suffix}` : status;
  if (status === 'PAID') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-gutter-sm py-gutter-xs bg-success text-on-success rounded-full font-label text-label-sm whitespace-nowrap shrink-0"
      >
        {label}
      </span>
    );
  }
  if (status === 'PENDING') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-gutter-sm py-gutter-xs bg-warning text-on-warning rounded-full font-label text-label-sm whitespace-nowrap shrink-0"
      >
        {label}
      </span>
    );
  }
  return (
    <span
      role="status"
      className="inline-flex items-center px-gutter-sm py-gutter-xs bg-light-error-container text-light-on-error-container rounded-full font-label text-label-sm whitespace-nowrap shrink-0"
    >
      {label}
    </span>
  );
}
