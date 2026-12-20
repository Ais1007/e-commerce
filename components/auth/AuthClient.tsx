'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { DummyAccountManager } from '@/components/auth/DummyAccountManager';
import { DEMO_ACCOUNT_PRESETS, type DemoAccountPreset } from '@/lib/dummy-auth';
import type { SafeUser, UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';

export function AuthClient({ initialMode }: { initialMode: 'login' | 'register' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    signInWithGoogle,
    loginWithDummy,
    registerWithDummy,
    logout,
    showToast,
  } = useStore();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [submittingGoogle, setSubmittingGoogle] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('CUSTOMER');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const nextUrl = searchParams.get('next');

  function redirectAfterAuth(profile: SafeUser) {
    if (nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
      router.push(nextUrl);
      return;
    }
    if (profile.role === 'ADMIN') {
      router.push(profile.authProvider === 'dummy' ? '/admin/users' : '/admin/dashboard');
      return;
    }
    router.push('/');
  }

  function handleFillPreset(preset: DemoAccountPreset) {
    setMode('login');
    setError(null);
    setLoginEmail(preset.email);
    setLoginPassword(preset.password);
    showToast(`Form diisi dengan akun ${preset.name}`);
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const profile = loginWithDummy(loginEmail, loginPassword);
      showToast(`Selamat datang, ${profile.name.split(' ')[0]}`);
      redirectAfterAuth(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan akun dummy.');
    }
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (regPassword !== regConfirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    try {
      const profile = registerWithDummy({
        name: regName,
        email: regEmail,
        phone: regPhone,
        role: regRole,
        password: regPassword,
      });
      setRefreshKey((k) => k + 1);
      showToast(`Akun ${profile.name} berhasil didaftarkan`);
      redirectAfterAuth(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftarkan akun dummy.');
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setSubmittingGoogle(true);
    try {
      const profile = await signInWithGoogle();
      showToast(`Selamat datang, ${profile.name.split(' ')[0]}`);
      redirectAfterAuth(profile);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('Jendela masuk Google ditutup sebelum selesai.');
      } else if (msg.includes('popup-blocked')) {
        setError('Popup login diblokir browser. Izinkan popup lalu coba lagi.');
      } else {
        setError('Gagal masuk dengan akun Google. Silakan coba kembali.');
      }
    } finally {
      setSubmittingGoogle(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-gutter-sm shrink-0">
            <span
              className="w-8 h-8 bg-light-primary text-light-on-primary rounded-sm flex items-center justify-center font-headline text-title-md font-bold"
              aria-hidden="true"
            >
              K
            </span>
            <span className="font-headline text-headline-sm font-bold tracking-tight text-light-on-surface">
              KENDASTORE
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section-gap flex flex-col gap-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Auth Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-sm flex flex-col"
          >
            <div className="bg-light-primary text-light-on-primary p-card-padding">
              <p className="font-label text-label-sm uppercase tracking-wider text-light-on-primary/80">
                Akun Dummy (CRUD) · Firebase Auth
              </p>
              <h1 className="font-headline text-headline-md font-bold mt-1">
                {mode === 'register' ? 'Daftar Akun Baru' : 'Masuk ke Akun'}
              </h1>
              <p className="text-body-md text-light-on-primary/85 mt-1">
                Gunakan akun dummy lokal untuk mencoba alur login, register, dan CRUD akun, atau
                masuk langsung menggunakan Google.
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 border-b border-light-outline-variant bg-light-surface-container-low/60">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={cn(
                  'py-3 font-label text-label-lg border-b-2 transition-colors',
                  mode === 'login'
                    ? 'border-light-primary text-light-primary bg-light-surface-container-lowest'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                )}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={cn(
                  'py-3 font-label text-label-lg border-b-2 transition-colors',
                  mode === 'register'
                    ? 'border-light-primary text-light-primary bg-light-surface-container-lowest'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                )}
              >
                Daftar
              </button>
            </div>

            <div className="p-card-padding flex-1 flex flex-col justify-between gap-gutter-md">
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 bg-light-error-container text-light-on-error-container rounded-sm text-body-md"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              {user ? (
                <div className="p-6 bg-light-surface-container-low border border-light-outline-variant rounded-sm text-center flex flex-col items-center justify-center gap-4 my-auto">
                  <div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-secondary/15 text-light-secondary font-mono text-[11px] font-bold uppercase mb-1.5">
                      {user.authProvider === 'dummy' ? `Akun Dummy · ${user.role}` : `Firebase · ${user.role}`}
                    </span>
                    <p className="text-body-md text-light-on-surface">
                      Anda sedang masuk sebagai <strong>{user.name}</strong> ({user.email}).
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      href={
                        user.role === 'ADMIN'
                          ? user.authProvider === 'dummy'
                            ? '/admin/users'
                            : '/admin/dashboard'
                          : '/'
                      }
                      className="px-4 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm hover:bg-light-primary-container"
                    >
                      {user.role === 'ADMIN' ? 'Buka Panel Admin' : 'Lanjut ke Katalog'}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void logout()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-light-outline-variant text-light-error rounded-sm font-label text-label-sm hover:bg-light-error-container/40"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              ) : mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block font-label text-label-sm text-light-on-surface mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@kendastore.id"
                      autoComplete="email"
                      className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block font-label text-label-sm text-light-on-surface mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan password"
                        autoComplete="current-password"
                        className="w-full pl-3 pr-10 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((v) => !v)}
                        aria-label={showLoginPassword ? 'Sembunyikan password' : 'Lihat password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 px-gutter-lg bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
                  >
                    Masuk dengan Akun Dummy
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block font-label text-label-sm text-light-on-surface mb-1"
                    >
                      Nama Lengkap *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Contoh: Rina Wijaya"
                      className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block font-label text-label-sm text-light-on-surface mb-1"
                    >
                      Email *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="rina@kendastore.id"
                      className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block font-label text-label-sm text-light-on-surface mb-1"
                      >
                        No. Telepon
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="0812-xxxx-xxxx"
                        className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-role"
                        className="block font-label text-label-sm text-light-on-surface mb-1"
                      >
                        Peran (Demo)
                      </label>
                      <select
                        id="reg-role"
                        value={regRole}
                        onChange={(e) => setRegRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface bg-light-surface-container-lowest focus:outline-none focus:border-light-primary"
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block font-label text-label-sm text-light-on-surface mb-1"
                      >
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min. 6 karakter"
                          className="w-full pl-3 pr-10 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          aria-label={showRegPassword ? 'Sembunyikan password' : 'Lihat password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="block font-label text-label-sm text-light-on-surface mb-1"
                      >
                        Konfirmasi Password *
                      </label>
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Ulangi password"
                        className="w-full px-3 py-2.5 border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-gutter-lg bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Daftar &amp; Simpan Akun</span>
                  </button>
                </form>
              )}

              {!user ? (
                <>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-light-outline-variant" />
                    <span className="shrink-0 mx-3 text-label-sm text-light-on-surface-variant">
                      atau lanjutkan dengan
                    </span>
                    <div className="flex-grow border-t border-light-outline-variant" />
                  </div>

                  <button
                    type="button"
                    disabled={submittingGoogle}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full inline-flex items-center justify-center gap-3 py-2.5 px-gutter-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm font-label text-label-lg hover:bg-light-surface-container-low hover:border-light-primary disabled:opacity-60 transition-colors"
                  >
                    {submittingGoogle ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Menghubungkan ke Google...</span>
                      </>
                    ) : (
                      <span>Lanjutkan dengan Google</span>
                    )}
                  </button>
                </>
              ) : null}

              <div className="flex items-start gap-2 text-label-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded-sm p-3 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Data akun dummy disimpan di <strong>localStorage browser</strong> untuk simulasi
                  login, register, dan CRUD. Untuk transaksi &amp; dashboard Firestore asli, masuk
                  menggunakan <strong>Google (Firebase Auth)</strong>.
                </span>
              </div>
            </div>
          </motion.div>

          {/* Demo Accounts Preset Column */}
          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.05 }}
            className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-card-padding shadow-sm flex flex-col gap-gutter-md"
          >
            <div>
              <div className="flex items-center gap-2 text-light-primary">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase tracking-wider font-semibold">
                  Akun Demo Siap Pakai
                </span>
              </div>
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface mt-1">
                Kredensial Default
              </h2>
              <p className="text-body-md text-light-on-surface-variant mt-0.5">
                Klik tombol <strong>Isi Form</strong> untuk mencoba login cepat dengan data bawaan.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {DEMO_ACCOUNT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3 border border-light-outline-variant rounded-sm bg-light-surface-container-low/60 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-title text-title-md font-semibold text-light-on-surface truncate">
                        {preset.name}
                      </p>
                      <p className="text-label-sm text-light-on-surface-variant">
                        {preset.description}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-sm font-mono text-[11px] font-bold uppercase shrink-0',
                        preset.role === 'ADMIN'
                          ? 'bg-light-secondary/15 text-light-secondary'
                          : 'bg-light-surface-container-high text-light-on-surface-variant'
                      )}
                    >
                      {preset.role}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/60">
                    <div className="font-mono text-label-sm text-light-on-surface-variant min-w-0 truncate">
                      <span>{preset.email}</span>
                      <span className="mx-1.5 text-light-outline">·</span>
                      <span className="text-light-on-surface font-medium">{preset.password}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFillPreset(preset)}
                      disabled={Boolean(user)}
                      className="px-2.5 py-1 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm font-label text-label-sm text-light-primary hover:border-light-primary disabled:opacity-45 shrink-0 transition-colors"
                    >
                      Isi Form
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-label-sm text-light-on-surface-variant leading-relaxed">
              Ingin menambah, mengubah, atau menghapus akun dummy? Gunakan panel{' '}
              <a href="#kelola-akun" className="text-light-primary font-medium hover:underline">
                Kelola Akun Dummy (CRUD)
              </a>{' '}
              di bawah ini.
            </p>
          </motion.aside>
        </div>

        {/* Full CRUD Section */}
        <DummyAccountManager
          refreshKey={refreshKey}
          onAccountLogin={(profile) => redirectAfterAuth(profile)}
        />
      </main>
    </div>
  );
}
