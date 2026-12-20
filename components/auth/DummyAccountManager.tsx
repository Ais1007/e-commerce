'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  LogIn,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import {
  createDummyAccount,
  deleteDummyAccount,
  getDummyAccounts,
  resetDummyAccounts,
  updateDummyAccount,
  type DummyAccount,
} from '@/lib/dummy-auth';
import { formatDateWIB } from '@/lib/format';
import type { SafeUser, UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';

interface AccountFormState {
  id: string | null;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  password: string;
  confirmPassword: string;
}

const EMPTY_FORM: AccountFormState = {
  id: null,
  name: '',
  email: '',
  phone: '',
  role: 'CUSTOMER',
  password: '',
  confirmPassword: '',
};

interface DummyAccountManagerProps {
  refreshKey?: number;
  title?: string;
  subtitle?: string;
  onAccountLogin?: (profile: SafeUser) => void;
  onAccountsChange?: () => void;
  className?: string;
}

export function DummyAccountManager({
  refreshKey = 0,
  title = 'Kelola Akun Dummy (CRUD)',
  subtitle = 'Tambah, lihat, ubah, dan hapus data akun simulasi yang tersimpan di penyimpanan browser (localStorage).',
  onAccountLogin,
  onAccountsChange,
  className,
}: DummyAccountManagerProps) {
  const { user, loginWithDummyId, syncDummySession, showToast } = useStore();

  const [accounts, setAccounts] = useState<DummyAccount[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AccountFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DummyAccount | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const loadAccounts = useCallback(() => {
    setAccounts(getDummyAccounts());
    setHydrated(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadAccounts();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAccounts, refreshKey]);

  const counts = useMemo(() => {
    const admin = accounts.filter((a) => a.role === 'ADMIN').length;
    const customer = accounts.filter((a) => a.role === 'CUSTOMER').length;
    return { total: accounts.length, admin, customer };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'ALL' && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        (acc.phone && acc.phone.toLowerCase().includes(q))
      );
    });
  }, [accounts, roleFilter, search]);

  function openCreateModal() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowPassword(false);
    setModalOpen(true);
  }

  function openEditModal(account: DummyAccount) {
    setForm({
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone || '',
      role: account.role,
      password: '',
      confirmPassword: '',
    });
    setFormError(null);
    setShowPassword(false);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const isEditing = Boolean(form.id);
    if (!isEditing && form.password.length < 6) {
      setFormError('Password minimal 6 karakter.');
      return;
    }
    if (form.password && form.password !== form.confirmPassword) {
      setFormError('Konfirmasi password tidak cocok.');
      return;
    }

    try {
      if (form.id) {
        updateDummyAccount(form.id, {
          name: form.name,
          email: form.email,
          phone: form.phone,
          role: form.role,
          password: form.password || undefined,
        });
        syncDummySession();
        showToast(`Akun ${form.name.trim()} berhasil diperbarui`);
      } else {
        createDummyAccount({
          name: form.name,
          email: form.email,
          phone: form.phone,
          role: form.role,
          password: form.password,
        });
        showToast(`Akun dummy ${form.name.trim()} berhasil ditambahkan`);
      }
      loadAccounts();
      onAccountsChange?.();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data akun.');
    }
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      const { deletedActiveSession } = deleteDummyAccount(deleteTarget.id);
      if (deletedActiveSession) {
        syncDummySession();
        showToast(`Akun aktif ${deleteTarget.name} dihapus & Anda telah keluar`);
      } else {
        showToast(`Akun ${deleteTarget.name} berhasil dihapus`);
      }
      loadAccounts();
      onAccountsChange?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus akun.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  }

  function handleConfirmReset() {
    try {
      resetDummyAccounts();
      syncDummySession();
      loadAccounts();
      onAccountsChange?.();
      showToast('Data akun dummy dikembalikan ke 3 akun default');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mereset akun.', 'error');
    } finally {
      setResetConfirmOpen(false);
    }
  }

  function handleQuickLogin(account: DummyAccount) {
    try {
      const profile = loginWithDummyId(account.id);
      showToast(`Masuk sebagai ${profile.name} (${profile.role})`);
      onAccountLogin?.(profile);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal masuk dengan akun ini.', 'error');
    }
  }

  return (
    <section
      id="kelola-akun"
      className={cn(
        'bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm',
        className
      )}
    >
      <div className="p-card-padding border-b border-light-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm font-bold text-light-on-surface">
              {title}
            </h2>
          </div>
          <p className="text-body-md text-light-on-surface-variant mt-1">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-low transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Akun</span>
          </button>
        </div>
      </div>

      {/* Summary & Filters */}
      <div className="p-card-padding bg-light-surface-container-low/60 border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'ALL', label: `Semua (${counts.total})` },
              { key: 'ADMIN', label: `Admin (${counts.admin})` },
              { key: 'CUSTOMER', label: `Customer (${counts.customer})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRoleFilter(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors border',
                roleFilter === tab.key
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-on-surface'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, telepon..."
            aria-label="Cari akun dummy"
            className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary"
          />
        </div>
      </div>

      {/* Table (Desktop) / Cards (Mobile) */}
      {!hydrated ? (
        <div className="p-10 text-center text-body-md text-light-on-surface-variant">
          Memuat data akun dummy...
        </div>
      ) : filteredAccounts.length === 0 ? (
        <div className="p-10 text-center flex flex-col items-center gap-3">
          <Users className="w-8 h-8 text-light-on-surface-variant/60" aria-hidden="true" />
          <p className="text-body-md text-light-on-surface-variant">
            {accounts.length === 0
              ? 'Belum ada akun dummy. Tambahkan akun baru atau klik Reset Default.'
              : 'Tidak ada akun dummy yang cocok dengan filter pencarian.'}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low/40">
                  <th className="py-3 px-4 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Pengguna
                  </th>
                  <th className="py-3 px-4 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Telepon
                  </th>
                  <th className="py-3 px-4 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Peran
                  </th>
                  <th className="py-3 px-4 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Diperbarui
                  </th>
                  <th className="py-3 px-4 font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredAccounts.map((acc) => {
                  const isActiveSession = user?.authProvider === 'dummy' && user.id === acc.id;
                  return (
                    <tr
                      key={acc.id}
                      className={cn(
                        'transition-colors hover:bg-light-surface-container-low/50',
                        isActiveSession && 'bg-light-primary/5'
                      )}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              'w-9 h-9 rounded-sm flex items-center justify-center shrink-0 font-label font-bold',
                              acc.role === 'ADMIN'
                                ? 'bg-light-primary text-light-on-primary'
                                : 'bg-light-surface-container-high text-light-on-surface'
                            )}
                            aria-hidden="true"
                          >
                            {acc.role === 'ADMIN' ? (
                              <Shield className="w-4 h-4" />
                            ) : (
                              <UserIcon className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-title text-title-md font-semibold text-light-on-surface truncate">
                                {acc.name}
                              </span>
                              {isActiveSession ? (
                                <span className="px-1.5 py-0.5 rounded-sm bg-[#DCFCE7] text-[#166534] font-label text-[11px] font-semibold">
                                  Aktif
                                </span>
                              ) : null}
                            </div>
                            <p className="text-label-sm text-light-on-surface-variant font-mono truncate">
                              {acc.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-body-md text-light-on-surface-variant font-mono whitespace-nowrap">
                        {acc.phone || '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[11px] font-bold uppercase',
                            acc.role === 'ADMIN'
                              ? 'bg-light-secondary/15 text-light-secondary'
                              : 'bg-light-surface-container-high text-light-on-surface-variant'
                          )}
                        >
                          {acc.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-label-sm text-light-on-surface-variant whitespace-nowrap">
                        {formatDateWIB(acc.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleQuickLogin(acc)}
                            disabled={isActiveSession}
                            title={isActiveSession ? 'Sedang masuk dengan akun ini' : 'Masuk dengan akun ini'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low disabled:opacity-45 disabled:cursor-not-allowed font-label text-label-sm transition-colors"
                          >
                            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isActiveSession ? 'Aktif' : 'Masuk'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            aria-label={`Edit ${acc.name}`}
                            className="inline-flex items-center justify-center p-1.5 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(acc)}
                            aria-label={`Hapus ${acc.name}`}
                            className="inline-flex items-center justify-center p-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-light-error-container/40 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-light-outline-variant">
            {filteredAccounts.map((acc) => {
              const isActiveSession = user?.authProvider === 'dummy' && user.id === acc.id;
              return (
                <div
                  key={acc.id}
                  className={cn(
                    'p-4 flex flex-col gap-3',
                    isActiveSession && 'bg-light-primary/5'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-title-md font-semibold text-light-on-surface">
                          {acc.name}
                        </span>
                        {isActiveSession ? (
                          <span className="px-1.5 py-0.5 rounded-sm bg-[#DCFCE7] text-[#166534] font-label text-[11px] font-semibold">
                            Aktif
                          </span>
                        ) : null}
                      </div>
                      <p className="text-label-sm text-light-on-surface-variant font-mono truncate">
                        {acc.email}
                      </p>
                      <p className="text-label-sm text-light-on-surface-variant font-mono mt-0.5">
                        {acc.phone || 'Tanpa nomor telepon'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[11px] font-bold uppercase shrink-0',
                        acc.role === 'ADMIN'
                          ? 'bg-light-secondary/15 text-light-secondary'
                          : 'bg-light-surface-container-high text-light-on-surface-variant'
                      )}
                    >
                      {acc.role}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-label-sm text-light-on-surface-variant">
                      {formatDateWIB(acc.updatedAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(acc)}
                        disabled={isActiveSession}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-light-outline-variant text-light-primary disabled:opacity-45 font-label text-label-sm"
                      >
                        <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isActiveSession ? 'Aktif' : 'Masuk'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(acc)}
                        aria-label={`Edit ${acc.name}`}
                        className="p-1.5 rounded-sm border border-light-outline-variant text-light-on-surface"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(acc)}
                        aria-label={`Hapus ${acc.name}`}
                        className="p-1.5 rounded-sm border border-light-outline-variant text-light-error"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-light-on-surface/50"
              onClick={() => setModalOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="dummy-account-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-lg overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
                <h3
                  id="dummy-account-modal-title"
                  className="font-headline text-title-lg font-bold text-light-on-surface"
                >
                  {form.id ? 'Edit Akun Dummy' : 'Tambah Akun Dummy'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Tutup modal"
                  className="p-1 text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-5 flex flex-col gap-3.5">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 bg-light-error-container text-light-on-error-container rounded-sm text-body-md"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <div>
                  <label className="block font-label text-label-sm text-light-on-surface mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Contoh: Andi Pratama"
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div>
                  <label className="block font-label text-label-sm text-light-on-surface mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="contoh@kendastore.id"
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-label-sm text-light-on-surface mb-1">
                      No. Telepon
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm text-light-on-surface mb-1">
                      Peran (Role) *
                    </label>
                    <select
                      value={form.role}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, role: e.target.value as UserRole }))
                      }
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface bg-light-surface-container-lowest focus:outline-none focus:border-light-primary"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-label text-label-sm text-light-on-surface mb-1">
                    {form.id ? 'Password Baru (opsional)' : 'Password *'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!form.id}
                      minLength={form.id ? undefined : 6}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder={form.id ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
                      className="w-full pl-3 pr-10 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {(!form.id || form.password) ? (
                  <div>
                    <label className="block font-label text-label-sm text-light-on-surface mb-1">
                      Konfirmasi Password *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.confirmPassword}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, confirmPassword: e.target.value }))
                      }
                      placeholder="Ulangi password"
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-low"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container"
                  >
                    {form.id ? 'Simpan Perubahan' : 'Buat Akun'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-light-on-surface/50"
              onClick={() => setDeleteTarget(null)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-lg p-5"
            >
              <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                Hapus Akun Dummy?
              </h3>
              <p className="text-body-md text-light-on-surface-variant mt-2">
                Akun <strong>{deleteTarget.name}</strong> ({deleteTarget.email}) akan dihapus dari
                penyimpanan browser.
              </p>
              <div className="flex items-center justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-low"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 bg-light-error text-light-on-error rounded-sm font-label text-label-sm hover:opacity-90"
                >
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Reset Default Confirmation Modal */}
      <AnimatePresence>
        {resetConfirmOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-light-on-surface/50"
              onClick={() => setResetConfirmOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-lg p-5"
            >
              <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                Reset ke Akun Default?
              </h3>
              <p className="text-body-md text-light-on-surface-variant mt-2">
                Semua perubahan akun dummy akan diganti kembali dengan 3 akun demo bawaan
                (Admin, Budi, Siti).
              </p>
              <div className="flex items-center justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="px-4 py-2 border border-light-outline-variant text-light-on-surface rounded-sm font-label text-label-sm hover:bg-light-surface-container-low"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container"
                >
                  Reset Data
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
