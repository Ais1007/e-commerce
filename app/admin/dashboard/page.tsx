import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <AdminDashboardClient />
    </AdminShell>
  );
}
