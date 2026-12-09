import { CheckCircle2, Clock, ShieldAlert, XCircle } from "lucide-react";

export function KtpStatusBadge({
  status,
}: {
  status: "unverified" | "pending" | "verified" | "rejected";
}) {
  switch (status) {
    case "verified":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" /> KTP Terverifikasi
        </span>
      );
    case "pending":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          <Clock className="h-3.5 w-3.5" /> Menunggu Verifikasi
        </span>
      );
    case "rejected":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
          <XCircle className="h-3.5 w-3.5" /> KTP Ditolak
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          <ShieldAlert className="h-3.5 w-3.5" /> Belum Verifikasi KTP
        </span>
      );
  }
}