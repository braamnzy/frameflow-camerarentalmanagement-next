"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatIDR } from "@/lib/format";
import type { DashboardData } from "@/types";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardData | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>("/admin/dashboard")
      .then((res) => setStats(res.data || null))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Operasional</h1>
        <p className="text-sm text-slate-500">Ringkasan omzet, status armada alat, dan verifikasi KTP.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">Total Pendapatan (Lunas)</span>
          <p className="mt-2 text-2xl font-extrabold text-brand-900">
            {formatIDR(stats?.total_revenue || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">Penyewaan Aktif</span>
          <p className="mt-2 text-2xl font-extrabold text-blue-700">
            {stats?.active_rentals ?? 0} Transaksi
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">Unit Fisik Tersedia</span>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {stats?.unit_status_counts?.Tersedia ?? 0} Unit
          </p>
        </div>

        <Link
          href="/admin/ktp-verification"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm hover:bg-amber-100/70 transition"
        >
          <span className="text-xs font-semibold text-amber-800">Antrean Verifikasi KTP</span>
          <p className="mt-2 text-2xl font-extrabold text-amber-900">
            {stats?.pending_ktp_count ?? 0} Pelanggan
          </p>
        </Link>
      </div>

      {/* Distribusi Status Unit */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Status Seluruh Unit Peralatan</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          {["Tersedia", "Dipesan", "Disewa", "Proses Kembali", "Maintenance"].map((st) => (
            <div key={st} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-xs font-semibold text-slate-600">{st}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {stats?.unit_status_counts?.[st] ?? 0}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}