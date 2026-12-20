import type { SafeUser, UserRole } from './types';

export const DUMMY_ACCOUNTS_STORAGE_KEY = 'kendastore_dummy_accounts_v1';
export const DUMMY_SESSION_STORAGE_KEY = 'kendastore_dummy_session_v1';

export interface DummyAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  photoURL: string | null;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemoAccountPreset {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  description: string;
}

export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = [
  {
    id: 'dummy-admin-1',
    name: 'Admin Showroom',
    email: 'admin@kendastore.id',
    password: 'admin123',
    role: 'ADMIN',
    phone: '0812-3456-7890',
    description: 'Akses penuh demo & manajemen akun CRUD',
  },
  {
    id: 'dummy-user-1',
    name: 'Budi Santoso',
    email: 'budi@kendastore.id',
    password: 'budi123',
    role: 'CUSTOMER',
    phone: '0813-9876-5432',
    description: 'Akun pelanggan standar',
  },
  {
    id: 'dummy-user-2',
    name: 'Siti Rahma',
    email: 'siti@kendastore.id',
    password: 'siti123',
    role: 'CUSTOMER',
    phone: '0857-2233-4455',
    description: 'Akun pelanggan kedua',
  },
];

export interface CreateDummyAccountInput {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  role?: UserRole;
}

export interface UpdateDummyAccountInput {
  name: string;
  email: string;
  password?: string;
  phone?: string | null;
  role: UserRole;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Deterministic salted hash for client-side dummy demo storage only.
 * Not intended for production password storage.
 */
function hashPasswordSync(password: string, salt: string): string {
  const input = `${salt}:${password}:kendastore_demo_v1`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function makeSalt(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function makeAccountId(role: UserRole): string {
  const prefix = role === 'ADMIN' ? 'dummy-admin' : 'dummy-user';
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildSeedAccounts(): DummyAccount[] {
  const baseDate = '2026-12-01T08:00:00.000Z';
  return DEMO_ACCOUNT_PRESETS.map((preset, idx) => {
    const salt = `seed-${idx + 1}`;
    return {
      id: preset.id,
      name: preset.name,
      email: preset.email,
      role: preset.role,
      phone: preset.phone,
      photoURL: null,
      passwordSalt: salt,
      passwordHash: hashPasswordSync(preset.password, salt),
      createdAt: baseDate,
      updatedAt: baseDate,
    };
  });
}

function saveAccounts(accounts: DummyAccount[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DUMMY_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    throw new Error('Gagal menyimpan data akun dummy ke penyimpanan browser.');
  }
}

export function toSafeUser(account: DummyAccount): SafeUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    phone: account.phone,
    photoURL: account.photoURL,
    emailVerified: true,
    authProvider: 'dummy',
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

export function getDummyAccounts(): DummyAccount[] {
  if (!isBrowser()) return buildSeedAccounts();
  try {
    const raw = window.localStorage.getItem(DUMMY_ACCOUNTS_STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedAccounts();
      saveAccounts(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      const seeded = buildSeedAccounts();
      saveAccounts(seeded);
      return seeded;
    }
    return parsed.filter(
      (item): item is DummyAccount =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as DummyAccount).id === 'string' &&
        typeof (item as DummyAccount).email === 'string' &&
        typeof (item as DummyAccount).name === 'string'
    );
  } catch {
    const seeded = buildSeedAccounts();
    saveAccounts(seeded);
    return seeded;
  }
}

export function findDummyAccountById(id: string): DummyAccount | null {
  return getDummyAccounts().find((acc) => acc.id === id) || null;
}

export function getActiveDummySession(): SafeUser | null {
  if (!isBrowser()) return null;
  try {
    const activeId = window.localStorage.getItem(DUMMY_SESSION_STORAGE_KEY);
    if (!activeId) return null;
    const account = findDummyAccountById(activeId);
    if (!account) {
      window.localStorage.removeItem(DUMMY_SESSION_STORAGE_KEY);
      return null;
    }
    return toSafeUser(account);
  } catch {
    return null;
  }
}

export function setActiveDummySession(accountId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DUMMY_SESSION_STORAGE_KEY, accountId);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveDummySession(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(DUMMY_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function authenticateDummyAccount(email: string, password: string): SafeUser {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('Masukkan alamat email yang valid.');
  }
  if (!password) {
    throw new Error('Password wajib diisi.');
  }

  const accounts = getDummyAccounts();
  const target = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);
  if (!target) {
    throw new Error('Email belum terdaftar pada data akun dummy.');
  }

  const computedHash = hashPasswordSync(password, target.passwordSalt);
  if (computedHash !== target.passwordHash) {
    throw new Error('Password yang Anda masukkan tidak sesuai.');
  }

  setActiveDummySession(target.id);
  return toSafeUser(target);
}

export function loginAsDummyAccountById(id: string): SafeUser {
  const account = findDummyAccountById(id);
  if (!account) {
    throw new Error('Akun dummy tidak ditemukan.');
  }
  setActiveDummySession(account.id);
  return toSafeUser(account);
}

export function createDummyAccount(input: CreateDummyAccountInput): DummyAccount {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const phone = input.phone ? input.phone.trim() || null : null;
  const role: UserRole = input.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER';

  if (name.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.');
  }
  if (name.length > 120) {
    throw new Error('Nama lengkap maksimal 120 karakter.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Format email tidak valid.');
  }
  if (password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }
  if (phone && phone.length > 30) {
    throw new Error('Nomor telepon maksimal 30 karakter.');
  }

  const accounts = getDummyAccounts();
  if (accounts.some((acc) => acc.email.toLowerCase() === email)) {
    throw new Error('Email sudah terdaftar. Gunakan email lain.');
  }

  const now = new Date().toISOString();
  const salt = makeSalt();
  const nextAccount: DummyAccount = {
    id: makeAccountId(role),
    name,
    email,
    role,
    phone,
    photoURL: null,
    passwordSalt: salt,
    passwordHash: hashPasswordSync(password, salt),
    createdAt: now,
    updatedAt: now,
  };

  saveAccounts([nextAccount, ...accounts]);
  return nextAccount;
}

export function updateDummyAccount(id: string, input: UpdateDummyAccountInput): DummyAccount {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone ? input.phone.trim() || null : null;
  const role: UserRole = input.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER';
  const nextPassword = input.password ?? '';

  if (name.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.');
  }
  if (name.length > 120) {
    throw new Error('Nama lengkap maksimal 120 karakter.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Format email tidak valid.');
  }
  if (nextPassword && nextPassword.length < 6) {
    throw new Error('Password baru minimal 6 karakter.');
  }
  if (phone && phone.length > 30) {
    throw new Error('Nomor telepon maksimal 30 karakter.');
  }

  const accounts = getDummyAccounts();
  const index = accounts.findIndex((acc) => acc.id === id);
  if (index === -1) {
    throw new Error('Akun dummy yang akan diubah tidak ditemukan.');
  }
  if (accounts.some((acc) => acc.id !== id && acc.email.toLowerCase() === email)) {
    throw new Error('Email sudah digunakan oleh akun lain.');
  }

  const existing = accounts[index];
  const salt = nextPassword ? makeSalt() : existing.passwordSalt;
  const passwordHash = nextPassword
    ? hashPasswordSync(nextPassword, salt)
    : existing.passwordHash;

  const updated: DummyAccount = {
    ...existing,
    name,
    email,
    phone,
    role,
    passwordSalt: salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...accounts];
  nextList[index] = updated;
  saveAccounts(nextList);
  return updated;
}

export function deleteDummyAccount(id: string): { deletedActiveSession: boolean } {
  const accounts = getDummyAccounts();
  const exists = accounts.some((acc) => acc.id === id);
  if (!exists) {
    throw new Error('Akun dummy tidak ditemukan.');
  }

  const filtered = accounts.filter((acc) => acc.id !== id);
  saveAccounts(filtered);

  let deletedActiveSession = false;
  if (isBrowser()) {
    const activeId = window.localStorage.getItem(DUMMY_SESSION_STORAGE_KEY);
    if (activeId === id) {
      clearActiveDummySession();
      deletedActiveSession = true;
    }
  }
  return { deletedActiveSession };
}

export function resetDummyAccounts(): DummyAccount[] {
  const seeded = buildSeedAccounts();
  saveAccounts(seeded);

  if (isBrowser()) {
    const activeId = window.localStorage.getItem(DUMMY_SESSION_STORAGE_KEY);
    if (activeId && !seeded.some((acc) => acc.id === activeId)) {
      clearActiveDummySession();
    }
  }
  return seeded;
}
