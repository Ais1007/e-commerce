'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Menu, ShoppingCart, User, Users, X } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { cn } from '@/lib/utils';

export function StoreHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartCount, logout } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Beranda', active: pathname === '/' },
    {
      href: '/#katalog',
      label: 'Katalog Unit',
      active: pathname.startsWith('/products'),
    },
    {
      href: '/orders',
      label: 'Riwayat Pesanan',
      active: pathname.startsWith('/orders') || pathname.startsWith('/payment'),
    },
  ];

  async function handleLogout() {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await logout();
    router.push('/');
  }

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl min-w-0">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm shrink-0"
          >
            <span
              className="w-8 h-8 bg-light-primary text-light-on-primary rounded-sm flex items-center justify-center font-headline text-title-md font-bold"
              aria-hidden="true"
            >
              K
            </span>
            <span className="font-headline text-headline-sm font-bold tracking-tight text-light-on-surface whitespace-nowrap shrink-0">
              KENDASTORE
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-gutter-lg">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'font-label text-label-lg py-gutter-xs transition-colors whitespace-nowrap shrink-0 border-b-2',
                  link.active
                    ? 'text-light-primary border-light-primary'
                    : 'text-light-on-surface-variant border-transparent hover:text-light-on-surface'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-primary rounded-sm border border-light-outline-variant font-label text-label-lg transition-colors hover:bg-light-surface-container-low hover:border-light-primary whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-md p-2 z-40"
                >
                  <div className="px-3 py-2 border-b border-light-outline-variant mb-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-title text-title-md text-light-on-surface truncate">
                        {user.name}
                      </p>
                      {user.authProvider === 'dummy' ? (
                        <span className="px-1.5 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary font-mono text-[10px] font-bold uppercase shrink-0">
                          Demo
                        </span>
                      ) : null}
                    </div>
                    <p className="text-label-sm text-light-on-surface-variant truncate">
                      {user.email}
                    </p>
                  </div>
                  {user.role === 'ADMIN' ? (
                    <Link
                      href={user.authProvider === 'dummy' ? '/admin/users' : '/admin/dashboard'}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-body-md text-light-primary hover:bg-light-surface-container-low rounded-sm font-medium"
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                      <span>Dashboard Admin</span>
                    </Link>
                  ) : null}
                  <Link
                    href={user.role === 'ADMIN' ? '/admin/users' : '/login#kelola-akun'}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-body-md text-light-on-surface hover:bg-light-surface-container-low rounded-sm"
                  >
                    <Users className="w-4 h-4" aria-hidden="true" />
                    <span>Akun Dummy (CRUD)</span>
                  </Link>
                  <Link
                    href="/orders"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-body-md text-light-on-surface hover:bg-light-surface-container-low rounded-sm"
                  >
                    <User className="w-4 h-4" aria-hidden="true" />
                    <span>Riwayat Pesanan</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-body-md text-light-error hover:bg-light-error-container/40 rounded-sm text-left"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-primary rounded-sm border border-light-outline-variant font-label text-label-lg transition-colors hover:bg-light-surface-container-low hover:border-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>Masuk</span>
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={`Buka keranjang belanja, ${cartCount} item`}
            className="relative inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded-sm border border-light-primary font-label text-label-lg transition-colors hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Keranjang</span>
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs bg-light-secondary text-light-on-secondary rounded-sm font-mono text-mono-sm tabular-nums"
            >
              {cartCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle menu navigasi"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-sm border border-light-outline-variant text-light-on-surface"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileNavOpen ? (
        <nav
          aria-label="Navigasi mobile"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-page-margin py-3 flex flex-col gap-2"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                'px-3 py-2 rounded-sm font-label text-label-lg',
                link.active
                  ? 'bg-light-surface-container-low text-light-primary'
                  : 'text-light-on-surface-variant'
              )}
            >
              {link.label}
            </Link>
          ))}
          {user?.role === 'ADMIN' ? (
            <Link
              href="/admin/dashboard"
              onClick={() => setMobileNavOpen(false)}
              className="px-3 py-2 rounded-sm font-label text-label-lg text-light-primary"
            >
              Dashboard Admin
            </Link>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}
