"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { KtpStatusBadge } from "@/components/KtpStatusBadge";
import type { User } from "@/types";

export default function AdminKtpVerificationPage() {
  const [customers, setCustomers] = useState<User[]>([]);
  const [filter, setFilter] = useState("pending");
  const [previewUser, setPreviewUser] = useState<User | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");

  const loadCustomers = useCallback(() => {
    const qs = filter ? `?ktp_status=${filter}` : "";
    apiFetch<User[]>(`/admin/customers/ktp${qs}`)
      .then((res) => setCustomers(res.data || []))
      .catch(() => setCustomers([]));
  }, [filter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleAction = async (userId: number, action: "approve" | "reject") => {
    if (action === "reject" && !rejectionNote.trim()) {
      alert("Harap isi alasan penolakan KTP terlebih dahulu.");
      return;
    }

    await apiFetch(`/admin/customers/${userId}/ktp-verify`, {
      method: "PUT",
      body: JSON.stringify({
        action,
        rejection_note: action === "reject" ? rejectionNote.trim() : "",
      }),
    });

    setPreviewUser(null);
    setRejectionNote("");
    loadCustomers();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Verifikasi KTP Customer</h1>
          <p className="text-sm text-slate-500">Validasi identitas jaminan sebelum pelanggan menyewa alat.</p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="pending">Menunggu Verifikasi (Pending)</option>
          <option value="verified">Terverifikasi (Verified)</option>
          <option value="rejected">Ditolak (Rejected)</option>
          <option value="">Semua Pelanggan</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Pelanggan</th>
              <th className="px-4 py-3">NIK KTP</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-900">{c.full_name}</p>
                  <p className="text-xs text-slate-500">{c.email} • {c.phone_number}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{c.ktp_number || "-"}</td>
                <td className="px-4 py-3">
                  <KtpStatusBadge status={c.ktp_status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {c.ktp_image_url ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUser(c);
                        setRejectionNote("");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> Tinjau KTP
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Belum unggah</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Preview KTP */}
      {previewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Review KTP: {previewUser.full_name}
              </h2>
              <button
                type="button"
                onClick={() => setPreviewUser(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              NIK: <strong className="font-mono">{previewUser.ktp_number}</strong>
            </p>

            {previewUser.ktp_image_url && (
              <img
                src={previewUser.ktp_image_url}
                alt="Preview KTP"
                className="max-h-72 w-full rounded-xl border border-slate-200 object-contain bg-slate-50"
              />
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Alasan Penolakan (wajib diisi jika menolak)
              </label>
              <input
                type="text"
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                placeholder="Misal: Foto KTP buram / NIK tidak terbaca"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleAction(previewUser.id, "reject")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                <X className="h-4 w-4" /> Tolak KTP
              </button>
              <button
                type="button"
                onClick={() => handleAction(previewUser.id, "approve")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" /> Setujui (Verified)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}