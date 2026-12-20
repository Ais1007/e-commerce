'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Produk & Kategori', icon: Package },
  { href: '/admin/orders', label: 'Pesanan & Pembayaran', icon: ClipboardList },
  { href: '/admin/users', label: 'Akun Dummy (CRUD)', icon: Users },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoaded, logout } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  if (!authLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface px-page-margin">
        <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-sm font-bold text-light-on-surface">
            Akses Khusus Admin Showroom
          </h1>
          <p className="text-body-md text-light-on-surface-variant mt-2 mb-6">
            {user
              ? `Akun ${user.email} memiliki peran ${user.role}. Masuk menggunakan akun Admin terverifikasi untuk mengelola katalog dan pesanan di Firestore.`
              : 'Silakan masuk menggunakan akun Google Admin KENDASTORE untuk mengakses dashboard operasional Firestore.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Link
              href={`/login?next=${encodeURIComponent(pathname || '/admin/users')}`}
              className="px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              Masuk Admin
            </Link>
            <Link
              href="/"
              className="px-gutter-lg py-2.5 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
            >
              Lihat Toko
            </Link>
          </div>
          <p className="text-label-sm text-light-on-surface-variant mt-5 font-mono">
            Admin Google: aissyahriztaaira@gmail.com
          </p>
          <p className="text-label-sm text-light-on-surface-variant mt-1 font-mono">
            Admin Dummy: admin@kendastore.id / admin123
          </p>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
        <Link href="/admin/dashboard" className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 bg-light-primary text-light-on-primary rounded-sm flex items-center justify-center font-headline font-bold shrink-0">
            K
          </span>
          <span className="font-headline text-title-lg font-bold tracking-tight text-light-on-surface truncate">
            KENDASTORE
          </span>
          <span className="px-1.5 py-0.5 bg-light-secondary/15 text-light-secondary rounded-sm font-mono text-[11px] font-bold uppercase shrink-0">
            Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu admin"
          className="lg:hidden p-1 text-light-on-surface-variant"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Navigasi panel admin" className="flex-1 p-3 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-sm font-label text-label-lg transition-colors whitespace-nowrap',
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-light-outline-variant flex flex-col gap-2">
        <div className="px-2 py-1.5">
          <p className="font-title text-title-md font-semibold text-light-on-surface truncate">
            {user.name}
          </p>
          <p className="text-label-sm text-light-on-surface-variant truncate">{user.email}</p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm transition-colors"
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Lihat Toko</span>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex items-center gap-2 px-3 py-2 rounded-sm text-light-error hover:bg-light-error-container/40 font-label text-label-sm transition-colors text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-light-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-light-surface-container-lowest border-r border-light-outline-variant sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-light-on-surface/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-light-surface-container-lowest border-r border-light-outline-variant h-full">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden h-14 px-4 bg-light-surface-container-lowest border-b border-light-outline-variant flex items-center justify-between gap-2 sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Buka menu navigasi admin"
            className="p-2 rounded-sm border border-light-outline-variant text-light-on-surface"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-headline text-title-lg font-bold text-light-on-surface">
            KENDASTORE Admin
          </span>
          <Link href="/" className="font-label text-label-sm text-light-primary whitespace-nowrap">
            Toko
          </Link>
        </header>

        <main className="flex-1 p-page-margin max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
