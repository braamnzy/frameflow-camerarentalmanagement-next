"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ShieldAlert, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiFetch } from "@/lib/api";
import { formatIDR, todayISO } from "@/lib/format";
import type { Order } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    items,
    rentalStartDate,
    rentalEndDate,
    setRentalStartDate,
    setRentalEndDate,
    updateQuantity,
    removeItem,
    clearCart,
    hasRentalItems,
    rentalDays,
    estimatedTotal,
    hasMountMismatch,
    distinctMounts,
  } = useCart();

  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isKtpBlocked = hasRentalItems && user?.ktp_status !== "verified";

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (items.length === 0) return;

    setError("");
    setSubmitting(true);

    try {
      const payload = {
        rental_start_date: hasRentalItems ? rentalStartDate : "",
        rental_end_date: hasRentalItems ? rentalEndDate : "",
        customer_notes: customerNotes,
        items: items.map((i) => ({
          product_id: i.product.id,
          item_type: i.item_type,
          quantity: i.quantity,
        })),
      };

      const res = await apiFetch<Order>("/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const createdOrder = res.data;
      if (!createdOrder) throw new Error("Gagal membuat pesanan");

      clearCart();

      // Integrasi Midtrans Snap JS dengan fallback redirect URL
      if (
        createdOrder.snap_token &&
        !createdOrder.snap_token.startsWith("mock-snap-") &&
        typeof window !== "undefined" &&
        window.snap
      ) {
        window.snap.pay(createdOrder.snap_token, {
          onSuccess: () => router.push(`/orders/${createdOrder.id}`),
          onPending: () => router.push(`/orders/${createdOrder.id}`),
          onError: () => router.push(`/orders/${createdOrder.id}`),
          onClose: () => router.push(`/orders/${createdOrder.id}`),
        });
      } else {
        router.push(`/orders/${createdOrder.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat checkout");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Keranjang &amp; Checkout</h1>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm text-slate-600">Keranjang Anda masih kosong.</p>
          <Link
            href="/catalog"
            className="mt-4 inline-block rounded-lg bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Lihat Katalog Peralatan
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="mt-6 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Peringatan Beda Mount */}
            {hasMountMismatch && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-bold">Peringatan Kompatibilitas Mount ({distinctMounts.join(" vs ")})</p>
                  <p className="mt-0.5 text-xs">
                    Perhatian: Terdapat peralatan dengan sistem mount berbeda di keranjang Anda. Pastikan Anda memiliki adapter atau pilih lensa yang kompatibel.
                  </p>
                </div>
              </div>
            )}

            {/* Gate Verifikasi KTP */}
            {user && isKtpBlocked && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
                <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
                <div>
                  <p className="font-bold">Verifikasi KTP Diperlukan untuk Penyewaan</p>
                  <p className="mt-0.5 text-xs">
                    Status KTP Anda saat ini: <strong>{user.ktp_status}</strong>. Akun harus berstatus <em>verified</em> sebelum menyewa alat.
                  </p>
                  <Link
                    href="/profile"
                    className="mt-2 inline-block rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    Lengkapi Verifikasi KTP &rarr;
                  </Link>
                </div>
              </div>
            )}

            {/* Daftar Item */}
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {items.map((item) => (
                <div
                  key={`${item.product.id}-${item.item_type}`}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                        item.item_type === "rental"
                          ? "bg-brand-900 text-white"
                          : "bg-amber-400 text-slate-950"
                      }`}
                    >
                      {item.item_type === "rental" ? "Sewa" : "Beli"}
                    </span>
                    <h3 className="mt-1 font-bold text-slate-900">{item.product.name}</h3>
                    <p className="text-xs text-slate-500">
                      Mount: {item.product.mount_type} •{" "}
                      {item.item_type === "rental"
                        ? `${formatIDR(item.product.rental_price_per_day)} / hari`
                        : `${formatIDR(item.product.sale_price)} / unit`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product.id, item.item_type, item.quantity - 1)
                        }
                        className="px-2.5 py-1 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product.id, item.item_type, item.quantity + 1)
                        }
                        className="px-2.5 py-1 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.product.id, item.item_type)}
                      className="p-2 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tanggal Sewa & Catatan */}
            {hasRentalItems && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Jadwal Penyewaan</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">
                      Tanggal Mulai Sewa
                    </label>
                    <input
                      type="date"
                      required
                      min={todayISO()}
                      value={rentalStartDate}
                      onChange={(e) => setRentalStartDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">
                      Tanggal Selesai Sewa
                    </label>
                    <input
                      type="date"
                      required
                      min={rentalStartDate}
                      value={rentalEndDate}
                      onChange={(e) => setRentalEndDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  Durasi sewa terhitung: <strong>{rentalDays} hari</strong>
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="block text-xs font-bold text-slate-700">
                Catatan Keperluan Produksi (Opsional)
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Misal: Shooting iklan indoor 2 hari, butuh baterai penuh..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Ringkasan Tagihan */}
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">Ringkasan Pembayaran</h2>

            <div className="space-y-2 border-y border-slate-100 py-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Jenis Transaksi</span>
                <span className="font-semibold capitalize">
                  {hasRentalItems && items.some((i) => i.item_type === "sale")
                    ? "Sewa & Beli (Mixed)"
                    : hasRentalItems
                    ? "Penyewaan"
                    : "Pembelian"}
                </span>
              </div>
              {hasRentalItems && (
                <div className="flex justify-between text-slate-600">
                  <span>Durasi Sewa</span>
                  <span className="font-semibold">{rentalDays} Hari</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-brand-900 pt-2">
                <span>Total Estimasi</span>
                <span>{formatIDR(estimatedTotal)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            {!user ? (
              <Link
                href="/login"
                className="block w-full rounded-xl bg-brand-900 py-3 text-center text-sm font-bold text-white hover:bg-brand-800"
              >
                Masuk untuk Melanjutkan
              </Link>
            ) : (
              <button
                type="submit"
                disabled={submitting || isKtpBlocked || (hasRentalItems && rentalDays < 1)}
                className="w-full rounded-xl bg-brand-900 py-3 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50"
              >
                {submitting ? "Memproses Pesanan..." : "Buat Pesanan & Bayar"}
              </button>
            )}
          </div>
        </form>
      )}
    </main>
  );
}