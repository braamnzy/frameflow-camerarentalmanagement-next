"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarCheck, ShieldCheck, Sliders } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types";

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);

  useEffect(() => {
    apiFetch<Product[]>("/products")
      .then((res) => {
        if (res.data) setFeatured(res.data.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-6 py-20 text-white">
        <div className="mx-auto max-w-6xl">
          <span className="inline-block rounded-full bg-white/15 px-4 py-1 text-xs font-semibold tracking-wider uppercase">
            Media Production Gear Rental &amp; Sales
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl">
            frameflow
          </h1>
          <p className="mt-2 text-lg text-cyan-100 italic">
            &ldquo;Structuring the Flow, Frame by Frame&rdquo;
          </p>
          <p className="mt-4 max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
            Platform manajemen penyewaan dan penjualan peralatan produksi media berbasis web dengan pengecekan ketersediaan unit real-time, deteksi kompatibilitas lensa, dan pembayaran Midtrans Sandbox.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-brand-900 shadow hover:bg-cyan-50 transition"
            >
              Jelajahi Katalog Alat <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              Masuk / Akun Demo
            </Link>
          </div>
        </div>
      </section>

      {/* Keunggulan Sistem */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <CalendarCheck className="h-8 w-8 text-brand-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Anti-Double Booking Otomatis
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Alokasi nomor seri unit fisik dikunci secara atomik berdasarkan rentang tanggal sewa Anda.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <Sliders className="h-8 w-8 text-brand-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Panduan Kompatibilitas Mount
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Rekomendasi lensa &amp; aksesoris yang cocok otomatis serta peringatan beda mount di keranjang.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <ShieldCheck className="h-8 w-8 text-brand-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Verifikasi KTP &amp; Pembayaran Cepat
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Proses unggah jaminan KTP digital terintegrasi dengan pembayaran instan via Midtrans.
            </p>
          </div>
        </div>

        {/* Highlight Katalog */}
        {featured.length > 0 && (
          <div className="mt-14">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Peralatan Terbaru</h2>
              <Link
                href="/catalog"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                Lihat Semua &rarr;
              </Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}