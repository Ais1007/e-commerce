import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminOrdersClient } from '@/components/admin/AdminOrdersClient';

export default function AdminOrdersPage() {
  return (
    <AdminShell>
      <AdminOrdersClient />
    </AdminShell>
  );
}
