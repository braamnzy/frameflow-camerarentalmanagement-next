"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDateID, formatIDR } from "@/lib/format";
import type { ReportData } from "@/types";

export default function AdminReportsPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<ReportData | null>(null);

  const loadReport = useCallback(() => {
    const params = new URLSearchParams();
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    const qs = params.toString();

    apiFetch<ReportData>(`/admin/reports${qs ? `?${qs}` : ""}`)
      .then((res) => setReport(res.data || null))
      .catch(() => setReport(null));
  }, [startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCSV = () => {
    if (!report) return;
    const rows = [
      ["Kode Invoice", "Tanggal", "Tipe", "Status Pesanan", "Total (IDR)"],
      ...report.orders.map((o) => [
        o.order_code,
        o.created_at.slice(0, 10),
        o.order_type,
        o.order_status,
        String(o.total_amount),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-frameflow-${startDate || "semua"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Laporan Transaksi</h1>
          <p className="text-sm text-slate-500">Rekapitulasi transaksi berstatus lunas (paid).</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-800"
          >
            <Printer className="h-4 w-4" /> Cetak Laporan
          </button>
        </div>
      </div>

      {/* Filter Tanggal */}
      <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-600">Dari Tanggal</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Sampai Tanggal</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Ringkasan Omzet */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Total Transaksi</span>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {report?.total_transactions ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Omzet Penyewaan</span>
          <p className="mt-1 text-xl font-extrabold text-blue-700">
            {formatIDR(report?.total_rental_revenue || 0)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Omzet Penjualan</span>
          <p className="mt-1 text-xl font-extrabold text-amber-700">
            {formatIDR(report?.total_sale_revenue || 0)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Grand Total</span>
          <p className="mt-1 text-xl font-extrabold text-brand-900">
            {formatIDR(report?.grand_total_revenue || 0)}
          </p>
        </div>
      </div>

      {/* Tabel Transaksi */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Kode Invoice</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Tipe</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Nominal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(report?.orders || []).map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono font-bold text-brand-900">{o.order_code}</td>
                <td className="px-4 py-3 text-xs">{formatDateID(o.created_at)}</td>
                <td className="px-4 py-3 uppercase text-xs font-semibold">{o.order_type}</td>
                <td className="px-4 py-3 text-xs">{o.order_status}</td>
                <td className="px-4 py-3 text-right font-bold">{formatIDR(o.total_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}