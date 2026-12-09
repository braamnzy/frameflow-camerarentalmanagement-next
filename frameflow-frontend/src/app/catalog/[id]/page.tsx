"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarCheck, CalendarPlus, CheckCircle2, Layers, ShoppingBag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { formatIDR, todayISO } from "@/lib/format";
import { UnitStatusBadge } from "@/components/OrderStatusBadge";
import type { AvailabilityData, ProductDetailData } from "@/types";

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { addItem, setRentalStartDate, setRentalEndDate } = useCart();

  const [detail, setDetail] = useState<ProductDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Availability checker
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [availability, setAvailability] = useState<AvailabilityData | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availError, setAvailError] = useState("");

  useEffect(() => {
    if (!id) return;
    apiFetch<ProductDetailData>(`/products/${id}`)
      .then((res) => setDetail(res.data || null))
      .catch((err) => setError(err instanceof Error ? err.message : "Produk tidak ditemukan"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCheckAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    setAvailError("");
    setCheckingAvail(true);
    try {
      const res = await apiFetch<AvailabilityData>(
        `/products/${id}/availability?start_date=${startDate}&end_date=${endDate}`
      );
      setAvailability(res.data || null);
    } catch (err) {
      setAvailError(err instanceof Error ? err.message : "Gagal cek ketersediaan");
    } finally {
      setCheckingAvail(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Memuat detail alat...</div>;
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl p-12 text-center">
        <p className="text-rose-600 font-semibold">{error || "Produk tidak ditemukan"}</p>
        <Link href="/catalog" className="mt-4 inline-block text-sm text-brand-700 hover:underline">
          &larr; Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const { product, category, compatible_products, equipment_units } = detail;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        {/* Gambar */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <img
            src={product.image_url || "https://placehold.co/800x600?text=frameflow+Gear"}
            alt={product.name}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>

        {/* Info Produk */}
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-brand-700">
                {product.brand}
              </span>
              {category && (
                <span className="rounded bg-slate-200 px-2 py-0.5 font-medium text-slate-700">
                  {category.name}
                </span>
              )}
              <span className="rounded bg-cyan-50 border border-cyan-200 px-2 py-0.5 font-semibold text-brand-900">
                Mount: {product.mount_type}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{product.description}</p>
          </div>

          {/* Harga */}
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            {product.is_rentable && (
              <div>
                <span className="text-xs text-slate-500">Tarif Penyewaan</span>
                <p className="text-xl font-extrabold text-brand-900">
                  {formatIDR(product.rental_price_per_day)}
                  <span className="text-xs font-normal text-slate-500"> /hari</span>
                </p>
              </div>
            )}
            {product.is_sellable && (
              <div>
                <span className="text-xs text-slate-500">
                  Harga Pembelian (Stok: {product.sale_stock})
                </span>
                <p className="text-xl font-extrabold text-amber-700">
                  {formatIDR(product.sale_price)}
                </p>
              </div>
            )}
          </div>

          {/* Spesifikasi JSON */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Spesifikasi Teknis
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div key={key}>
                    <dt className="text-xs capitalize text-slate-500">
                      {key.replace(/_/g, " ")}
                    </dt>
                    <dd className="font-semibold text-slate-800">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Tombol Aksi */}
          <div className="flex flex-wrap gap-3">
            {product.is_rentable && (
              <button
                type="button"
                onClick={() => {
                  setRentalStartDate(startDate);
                  setRentalEndDate(endDate);
                  addItem(product, "rental", 1);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-900 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800"
              >
                <CalendarPlus className="h-4 w-4" /> Tambah ke Keranjang Sewa
              </button>
            )}
            {product.is_sellable && product.sale_stock > 0 && (
              <button
                type="button"
                onClick={() => addItem(product, "sale", 1)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-brand-900 px-5 py-3 text-sm font-bold text-brand-900 hover:bg-brand-900/5"
              >
                <ShoppingBag className="h-4 w-4" /> Beli Unit
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Widget Cek Ketersediaan & Unit Fisik */}
      {product.is_rentable && (
        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarCheck className="h-5 w-5 text-brand-700" />
              Cek Ketersediaan Tanggal Sewa
            </div>
            <form onSubmit={handleCheckAvailability} className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">Mulai Sewa</label>
                <input
                  type="date"
                  min={todayISO()}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Selesai Sewa</label>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={checkingAvail}
                  className="w-full rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  {checkingAvail ? "Mengecek..." : "Cek Jadwal"}
                </button>
              </div>
            </form>

            {availError && (
              <p className="mt-3 text-xs font-medium text-rose-600">{availError}</p>
            )}

            {availability && (
              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  Tersedia{" "}
                  <span className="text-emerald-700 font-bold">
                    {availability.available_count} unit
                  </span>{" "}
                  pada {availability.start_date} s/d {availability.end_date}:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {availability.available_units.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> {u.serial_number}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Daftar Nomor Seri Unit */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Inventori Unit Fisik</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {equipment_units.map((u) => (
                <div key={u.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-mono font-bold text-slate-800">{u.serial_number}</span>
                    {u.condition_notes && (
                      <p className="text-xs text-slate-500">{u.condition_notes}</p>
                    )}
                  </div>
                  <UnitStatusBadge status={u.condition_status} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Rekomendasi Kompatibilitas Kamera - Lensa */}
      {compatible_products.length > 0 && (
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Layers className="h-5 w-5 text-brand-700" />
            Peralatan Kompatibel (Rekomendasi Pasangan Mount)
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {compatible_products.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {entry.compatibility_note}
                  </span>
                  <Link
                    href={`/catalog/${entry.product.id}`}
                    className="mt-1.5 block font-bold text-slate-900 hover:text-brand-700"
                  >
                    {entry.product.name}
                  </Link>
                  <p className="mt-1 text-xs text-slate-600">
                    Sewa: {formatIDR(entry.product.rental_price_per_day)}/hari
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addItem(entry.product, "rental", 1)}
                  className="mt-3 w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  + Tambahkan ke Keranjang
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}