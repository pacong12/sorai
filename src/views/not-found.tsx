import { AccountLayout } from "./account-layout";

export function NotFoundPage() {
  return (
    <AccountLayout title="Halaman tidak ditemukan" subtitle="Periksa kembali link yang Anda buka.">
      <a href="/" class="btn btn-primary min-h-12 self-start px-6 text-base">
        Ke beranda
      </a>
    </AccountLayout>
  );
}
