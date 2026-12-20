import React from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { DummyAccountManager } from '@/components/auth/DummyAccountManager';

export default function AdminUsersPage() {
  return (
    <AdminShell>
      <div className="flex flex-col gap-gutter-lg">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
            Simulasi Autentikasi · Penyimpanan Lokal
          </p>
          <h1 className="font-headline text-headline-lg font-bold text-light-on-surface mt-0.5">
            Manajemen Akun Dummy
          </h1>
        </div>
        <DummyAccountManager
          title="Daftar Akun Dummy (CRUD)"
          subtitle="Tambah akun baru, edit profil/peran/password, hapus akun, atau pindah sesi login secara instan untuk pengujian."
        />
      </div>
    </AdminShell>
  );
}
