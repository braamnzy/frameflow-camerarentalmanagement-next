import type { EquipmentUnit, Order } from "@/types";

export function PaymentStatusBadge({ status }: { status: Order["payment_status"] }) {
  const map: Record<Order["payment_status"], { label: string; cls: string }> = {
    unpaid: { label: "Belum Dibayar", cls: "bg-slate-100 text-slate-700" },
    pending: { label: "Menunggu Pembayaran", cls: "bg-amber-100 text-amber-800" },
    paid: { label: "Lunas (Paid)", cls: "bg-emerald-100 text-emerald-800" },
    expired: { label: "Kedaluwarsa", cls: "bg-rose-100 text-rose-800" },
    failed: { label: "Gagal", cls: "bg-rose-100 text-rose-800" },
  };
  const info = map[status] || { label: status, cls: "bg-slate-100 text-slate-700" };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: Order["order_status"] }) {
  const map: Record<Order["order_status"], { label: string; cls: string }> = {
    menunggu_pembayaran: { label: "Menunggu Pembayaran", cls: "bg-amber-100 text-amber-800" },
    dikonfirmasi: { label: "Dikonfirmasi", cls: "bg-cyan-100 text-cyan-800" },
    sedang_disewa: { label: "Sedang Disewa", cls: "bg-blue-100 text-blue-800" },
    proses_kembali: { label: "Proses Kembali", cls: "bg-purple-100 text-purple-800" },
    selesai: { label: "Selesai", cls: "bg-emerald-100 text-emerald-800" },
    dibatalkan: { label: "Dibatalkan", cls: "bg-rose-100 text-rose-800" },
  };
  const info = map[status] || { label: status, cls: "bg-slate-100 text-slate-700" };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function UnitStatusBadge({ status }: { status: EquipmentUnit["condition_status"] }) {
  const map: Record<EquipmentUnit["condition_status"], string> = {
    Tersedia: "bg-emerald-100 text-emerald-800",
    Dipesan: "bg-amber-100 text-amber-800",
    Disewa: "bg-blue-100 text-blue-800",
    "Proses Kembali": "bg-purple-100 text-purple-800",
    Maintenance: "bg-rose-100 text-rose-800",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status] || "bg-slate-100 text-slate-700"}`}>
      {status}
    </span>
  );
}