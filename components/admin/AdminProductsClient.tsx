'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Database,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ProductImage } from '@/components/ui/ProductImage';
import { StockBadge } from '@/components/store/StatusBadge';
import { useStore } from '@/components/providers/StoreProvider';
import { formatIDR } from '@/lib/format';
import {
  adminCreateCategory,
  adminCreateProduct,
  adminDeleteCategory,
  adminDeleteProduct,
  adminUpdateCategory,
  adminUpdateProduct,
  fetchAllCategories,
  fetchAllProducts,
  seedInitialCatalogToFirestore,
} from '@/lib/firebase-service';
import type { Category, Product } from '@/lib/types';

interface ProductFormState {
  id: string | null;
  name: string;
  sku: string;
  categoryId: string;
  price: string;
  stock: string;
  shortSpec: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
}

interface CategoryFormState {
  id: string | null;
  name: string;
  slug: string;
  isActive: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: null,
  name: '',
  sku: '',
  categoryId: '',
  price: '',
  stock: '0',
  shortSpec: '',
  description: '',
  imageUrl: '',
  isActive: true,
};

const EMPTY_CATEGORY_FORM: CategoryFormState = {
  id: null,
  name: '',
  slug: '',
  isActive: true,
};

export function AdminProductsClient() {
  const { user, showToast } = useStore();
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(user?.authProvider !== 'dummy');
  const [seeding, setSeeding] = useState(false);
  const [search, setSearch] = useState('');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM);
  const [savingCategory, setSavingCategory] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'product' | 'category';
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reloadAll = useCallback(async () => {
    if (user?.authProvider === 'dummy') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        fetchAllProducts(),
        fetchAllCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  }, [user?.authProvider]);

  useEffect(() => {
    if (user?.authProvider === 'dummy') return;
    let active = true;
    Promise.all([fetchAllProducts(), fetchAllCategories()])
      .then(([prods, cats]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
      })
      .catch(() => {
        // Keep empty state on failure
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.authProvider]);

  async function handleSeedCatalog() {
    if (!user) return;
    if (user.authProvider === 'dummy') {
      showToast(
        'Memuat data ke Cloud Firestore memerlukan akun Google Admin (Firebase Auth).',
        'error'
      );
      return;
    }
    setSeeding(true);
    try {
      await seedInitialCatalogToFirestore(user.id);
      showToast('Katalog awal berhasil dimuat ke Firestore');
      await reloadAll();
    } catch {
      showToast('Gagal memuat katalog awal ke Firestore', 'error');
    } finally {
      setSeeding(false);
    }
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, search]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  }, [categories, search]);

  function openCreateProduct() {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: categories[0]?.id || '',
    });
    setProductModalOpen(true);
  }

  function openEditProduct(p: Product) {
    setProductForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId,
      price: String(p.price),
      stock: String(p.stock),
      shortSpec: p.shortSpec,
      description: p.description,
      imageUrl: p.imageUrl,
      isActive: p.isActive,
    });
    setProductModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const cat = categories.find((c) => c.id === productForm.categoryId);
    if (!cat) {
      showToast('Pilih kategori terlebih dahulu', 'error');
      return;
    }
    setSavingProduct(true);
    try {
      if (productForm.id) {
        const updated = await adminUpdateProduct(productForm.id, {
          name: productForm.name,
          sku: productForm.sku || undefined,
          categoryId: cat.id,
          categoryName: cat.name,
          price: Number(productForm.price),
          stock: Number(productForm.stock),
          shortSpec: productForm.shortSpec,
          description: productForm.description,
          imageUrl: productForm.imageUrl || undefined,
          isActive: productForm.isActive,
        });
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showToast('Produk berhasil diperbarui di Firestore');
      } else {
        const created = await adminCreateProduct({
          name: productForm.name,
          sku: productForm.sku || undefined,
          categoryId: cat.id,
          categoryName: cat.name,
          price: Number(productForm.price),
          stock: Number(productForm.stock),
          shortSpec: productForm.shortSpec,
          description: productForm.description,
          imageUrl: productForm.imageUrl || undefined,
          isActive: productForm.isActive,
        });
        setProducts((prev) => [created, ...prev]);
        showToast('Produk baru berhasil ditambahkan ke Firestore');
      }
      setProductModalOpen(false);
    } catch {
      showToast('Gagal menyimpan produk ke Firestore', 'error');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleToggleProductActive(p: Product) {
    try {
      const updated = await adminUpdateProduct(p.id, { isActive: !p.isActive });
      setProducts((prev) => prev.map((item) => (item.id === p.id ? updated : item)));
      showToast(updated.isActive ? `${p.name} diaktifkan` : `${p.name} dinonaktifkan`);
    } catch {
      showToast('Gagal mengubah status produk', 'error');
    }
  }

  function openCreateCategory() {
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setCategoryModalOpen(true);
  }

  function openEditCategory(c: Category) {
    setCategoryForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      isActive: c.isActive,
    });
    setCategoryModalOpen(true);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSavingCategory(true);
    try {
      if (categoryForm.id) {
        const updated = await adminUpdateCategory(categoryForm.id, {
          name: categoryForm.name,
          slug: categoryForm.slug || undefined,
          isActive: categoryForm.isActive,
        });
        setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        showToast('Kategori berhasil diperbarui di Firestore');
      } else {
        const created = await adminCreateCategory(
          categoryForm.name,
          categoryForm.slug || undefined
        );
        setCategories((prev) => [...prev, created]);
        showToast('Kategori baru berhasil ditambahkan ke Firestore');
      }
      setCategoryModalOpen(false);
    } catch {
      showToast('Gagal menyimpan kategori ke Firestore', 'error');
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'product') {
        await adminDeleteProduct(deleteTarget.id);
        setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        showToast(`${deleteTarget.name} dihapus dari Firestore`);
      } else {
        await adminDeleteCategory(deleteTarget.id);
        setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        showToast(`Kategori ${deleteTarget.name} dihapus dari Firestore`);
      }
      setDeleteTarget(null);
    } catch {
      showToast('Gagal menghapus data di Firestore', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
            Manajemen Katalog Showroom · Cloud Firestore
          </p>
          <h1 className="font-headline text-headline-lg font-bold text-light-on-surface mt-0.5">
            Produk &amp; Kategori
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {products.length === 0 && categories.length === 0 ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCatalog()}
              className="inline-flex items-center justify-center gap-2 px-gutter-md py-2.5 border border-light-primary text-light-primary rounded-sm font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60 whitespace-nowrap"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>{seeding ? 'Memuat...' : 'Muat Data Awal'}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={tab === 'products' ? openCreateProduct : openCreateCategory}
            className="inline-flex items-center justify-center gap-2 px-gutter-lg py-2.5 bg-light-primary text-light-on-primary rounded-sm font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{tab === 'products' ? 'Tambah Produk' : 'Tambah Kategori'}</span>
          </button>
        </div>
      </div>

      {user?.authProvider === 'dummy' ? (
        <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded-md text-body-md text-light-on-surface-variant">
          <strong className="text-light-on-surface">Mode Akun Dummy:</strong> Data katalog admin
          disimpan di Cloud Firestore dan memerlukan login <strong>Google Admin</strong> terverifikasi.
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-gutter-md">
        <div
          role="tablist"
          aria-label="Tab produk dan kategori"
          className="inline-flex gap-1 p-1 bg-light-surface-container-low border border-light-outline-variant rounded-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'products'}
            onClick={() => setTab('products')}
            className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
              tab === 'products'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Daftar Produk ({products.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            onClick={() => setTab('categories')}
            className={`px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
              tab === 'categories'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Kategori ({categories.length})
          </button>
        </div>

        <div className="relative md:w-72">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'products' ? 'Cari nama, SKU, kategori...' : 'Cari nama atau slug...'
            }
            className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-light-primary" aria-hidden="true" />
        </div>
      ) : tab === 'products' ? (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-label-sm font-label uppercase tracking-wider text-light-on-surface-variant">
                  <th className="py-3 px-4">Produk</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Harga</th>
                  <th className="py-3 px-4">Stok</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-body-md">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-light-surface-container-low/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-14 h-11 rounded-sm overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                          <ProductImage
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-light-on-surface truncate">{p.name}</p>
                          <p className="font-mono text-label-sm text-light-on-surface-variant">
                            {p.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-light-on-surface-variant whitespace-nowrap">
                      {p.categoryName}
                    </td>
                    <td className="py-3 px-4 font-mono text-mono-sm font-medium whitespace-nowrap tabular-nums">
                      {formatIDR(p.price)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StockBadge stock={p.stock} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          p.isActive
                            ? 'bg-success/15 text-success'
                            : 'bg-light-surface-container-high text-light-on-surface-variant'
                        }`}
                      >
                        {p.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleProductActive(p)}
                          aria-label={p.isActive ? `Nonaktifkan ${p.name}` : `Aktifkan ${p.name}`}
                          className="p-1.5 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
                        >
                          <Power className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'product', id: p.id, name: p.name })
                          }
                          aria-label={`Hapus ${p.name}`}
                          className="p-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-light-error-container/30"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant text-label-sm font-label uppercase tracking-wider text-light-on-surface-variant">
                  <th className="py-3 px-4">Nama Kategori</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Jumlah Produk</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant text-body-md">
                {filteredCategories.map((c) => {
                  const count = products.filter((p) => p.categoryId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-light-surface-container-low/40">
                      <td className="py-3 px-4 font-semibold text-light-on-surface">{c.name}</td>
                      <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                        {c.slug}
                      </td>
                      <td className="py-3 px-4 font-mono text-mono-sm tabular-nums">
                        {count} unit
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                            c.isActive
                              ? 'bg-success/15 text-success'
                              : 'bg-light-surface-container-high text-light-on-surface-variant'
                          }`}
                        >
                          {c.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategory(c)}
                            aria-label={`Edit kategori ${c.name}`}
                            className="p-1.5 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ type: 'category', id: c.id, name: c.name })
                            }
                            aria-label={`Hapus kategori ${c.name}`}
                            className="p-1.5 rounded-sm border border-light-outline-variant text-light-error hover:bg-light-error-container/30"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {productModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              onSubmit={handleSaveProduct}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-lg overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="px-card-padding py-4 bg-light-primary text-light-on-primary flex items-center justify-between">
                <h2 className="font-headline text-headline-sm font-bold">
                  {productForm.id ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  aria-label="Tutup modal produk"
                  className="p-1 text-light-on-primary/80 hover:text-light-on-primary"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="p-card-padding overflow-y-auto flex flex-col gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Nama Produk *</label>
                  <input
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-label-sm mb-1">Kategori *</label>
                    <select
                      required
                      value={productForm.categoryId}
                      onChange={(e) =>
                        setProductForm({ ...productForm, categoryId: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md bg-light-surface-container-lowest"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-label text-label-sm mb-1">SKU</label>
                    <input
                      value={productForm.sku}
                      onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                      placeholder="Otomatis jika kosong"
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-label text-label-sm mb-1">Harga (IDR) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm mb-1">Stok *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={productForm.stock}
                      onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                      className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md font-mono tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Spesifikasi Singkat</label>
                  <input
                    value={productForm.shortSpec}
                    onChange={(e) => setProductForm({ ...productForm, shortSpec: e.target.value })}
                    placeholder="Contoh: 125 km jarak · 103 km/jam"
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">URL Gambar Produk</label>
                  <input
                    value={productForm.imageUrl}
                    onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Deskripsi</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm({ ...productForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-body-md">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isActive: e.target.checked })
                    }
                    className="accent-[#002555]"
                  />
                  <span>Tampilkan produk di katalog publik</span>
                </label>
              </div>
              <div className="px-card-padding py-3 border-t border-light-outline-variant flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 border border-light-outline-variant rounded-sm font-label text-label-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm disabled:opacity-60"
                >
                  {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {categoryModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              onSubmit={handleSaveCategory}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-lg overflow-hidden"
            >
              <div className="px-card-padding py-4 bg-light-primary text-light-on-primary flex items-center justify-between">
                <h2 className="font-headline text-headline-sm font-bold">
                  {categoryForm.id ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  aria-label="Tutup modal kategori"
                  className="p-1 text-light-on-primary/80 hover:text-light-on-primary"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="p-card-padding flex flex-col gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Nama Kategori *</label>
                  <input
                    required
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Slug (Opsional)</label>
                  <input
                    value={categoryForm.slug}
                    onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                    placeholder="Otomatis dari nama kategori"
                    className="w-full px-3 py-2 border border-light-outline-variant rounded-sm text-body-md font-mono"
                  />
                </div>
                {categoryForm.id ? (
                  <label className="inline-flex items-center gap-2 text-body-md">
                    <input
                      type="checkbox"
                      checked={categoryForm.isActive}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, isActive: e.target.checked })
                      }
                      className="accent-[#002555]"
                    />
                    <span>Kategori aktif</span>
                  </label>
                ) : null}
              </div>
              <div className="px-card-padding py-3 border-t border-light-outline-variant flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="px-4 py-2 border border-light-outline-variant rounded-sm font-label text-label-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="px-5 py-2 bg-light-primary text-light-on-primary rounded-sm font-label text-label-sm disabled:opacity-60"
                >
                  {savingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {deleteTarget ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-light-on-surface/55 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-sm bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-lg p-card-padding"
            >
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                Konfirmasi Hapus
              </h2>
              <p className="text-body-md text-light-on-surface-variant mt-2">
                Apakah Anda yakin ingin menghapus <strong>{deleteTarget.name}</strong> dari
                Firestore? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 border border-light-outline-variant rounded-sm font-label text-label-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="px-4 py-2 bg-light-error text-light-on-error rounded-sm font-label text-label-sm disabled:opacity-60"
                >
                  {deleting ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
