import Link from 'next/link';

export function StoreFooter() {
  return (
    <footer className="bg-light-surface-container-low border-t border-light-outline-variant mt-auto">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <span className="font-headline text-title-md font-bold text-light-on-surface">
            KENDASTORE
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant">
            Pembayaran online diproses aman via Midtrans Snap.
          </span>
        </div>
        <div className="flex items-center gap-gutter-lg">
          <Link
            href="/#katalog"
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Katalog
          </Link>
          <Link
            href="/cart"
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Keranjang
          </Link>
          <Link
            href="/orders"
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Riwayat Pesanan
          </Link>
          <Link
            href="/admin/dashboard"
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
