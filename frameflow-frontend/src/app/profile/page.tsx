"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, ShieldAlert, Upload, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { KtpStatusBadge } from "@/components/KtpStatusBadge";
import type { User } from "@/types";

const MAX_KTP_BYTES = 2 * 1024 * 1024; // 2 MB

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();

  const [ktpNumber, setKtpNumber] = useState("");
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    } else if (user?.ktp_number) {
      setKtpNumber(user.ktp_number);
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-slate-500">Memuat profil...</div>;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_KTP_BYTES) {
      setError("Ukuran file KTP maksimal 2 MB. Silakan kompres atau pilih gambar yang lebih kecil.");
      e.target.value = "";
      setKtpFile(null);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Format file KTP harus berupa JPG, PNG, atau WEBP.");
      e.target.value = "";
      setKtpFile(null);
      return;
    }

    setKtpFile(file);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{16}$/.test(ktpNumber)) {
      setError("Nomor NIK KTP wajib terdiri dari tepat 16 digit angka.");
      return;
    }
    if (!ktpFile) {
      setError("Silakan pilih file foto KTP terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("ktp_number", ktpNumber);
      formData.append("ktp_file", ktpFile);

      const res = await apiFetch<User>("/auth/ktp", {
        method: "POST",
        body: formData,
      });

      setSuccess(res.message || "Foto KTP berhasil diunggah.");
      setKtpFile(null);
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah KTP");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      {/* Info Akun */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{user.full_name}</h1>
            <p className="text-sm text-slate-500">{user.email} • {user.phone_number}</p>
            {user.address && <p className="mt-1 text-xs text-slate-500">{user.address}</p>}
          </div>
          <KtpStatusBadge status={user.ktp_status} />
        </div>
      </section>

      {/* Banner Status KTP */}
      {user.ktp_status === "verified" && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold">Akun Terverifikasi — Siap Menyewa Alat</p>
            <p className="text-xs">NIK Terdaftar: {user.ktp_number}</p>
          </div>
        </div>
      )}

      {user.ktp_status === "pending" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Dokumen KTP Sedang Ditinjau Admin</p>
            <p className="text-xs">Mohon tunggu persetujuan Admin sebelum melakukan transaksi penyewaan.</p>
          </div>
        </div>
      )}

      {user.ktp_status === "rejected" && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Verifikasi KTP Ditolak</p>
            <p className="text-xs mt-0.5">
              Alasan Admin: <strong>{user.ktp_rejection_note || "Foto KTP kurang jelas"}</strong>
            </p>
          </div>
        </div>
      )}

      {user.ktp_status === "unverified" && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-800">
          <ShieldAlert className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Akun Belum Terverifikasi KTP</p>
            <p className="text-xs">
              Anda tetap dapat membeli produk, namun wajib mengunggah jaminan KTP untuk menyewa peralatan.
            </p>
          </div>
        </div>
      )}

      {/* Preview Gambar KTP */}
      {user.ktp_image_url && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">Dokumen KTP Tersimpan</h2>
          <img
            src={user.ktp_image_url}
            alt="Dokumen KTP"
            className="mt-3 max-h-64 rounded-xl border border-slate-200 object-contain"
          />
        </section>
      )}

      {/* Form Upload / Re-upload KTP */}
      {user.role === "customer" && user.ktp_status !== "verified" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            {user.ktp_status === "rejected" ? "Unggah Ulang Foto KTP" : "Unggah Jaminan KTP"}
          </h2>

          {error && (
            <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700">
              {success}
            </div>
          )}

          <form onSubmit={handleUpload} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                NIK KTP (16 Digit Angka)
              </label>
              <input
                type="text"
                required
                maxLength={16}
                value={ktpNumber}
                onChange={(e) => setKtpNumber(e.target.value.replace(/\D/g, ""))}
                placeholder="3302010101000001"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                File Foto KTP (JPG, PNG, WEBP — Maksimal 2 MB)
              </label>
              <input
                type="file"
                required
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="mt-1 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-brand-900 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-800"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {submitting ? "Mengunggah..." : "Kirim Dokumen KTP"}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}