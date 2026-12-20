import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminProductsClient } from '@/components/admin/AdminProductsClient';

export default function AdminProductsPage() {
  return (
    <AdminShell>
      <AdminProductsClient />
    </AdminShell>
  );
}
