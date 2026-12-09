"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CreditCard } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDateID, formatIDR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/OrderStatusBadge";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import type { Order } from "@/types";

export default function OrderDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(() => {
    if (!id) return;
    apiFetch<Order>(`/orders/${id}`)
      .then((res) => setOrder(res.data || null))
      .catch((err) => setError(err instanceof Error ? err.message : "Pesanan tidak ditemukan"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handlePayNow = () => {
    if (!order) return;
    if (
      order.snap_token &&
      !order.snap_token.startsWith("mock-snap-") &&
      typeof window !== "undefined" &&
      window.snap
    ) {
      window.snap.pay(order.snap_token, {
        onSuccess: () => fetchOrder(),
        onPending: () => fetchOrder(),
        onError: () => fetchOrder(),
      });
    } else if (order.snap_redirect_url) {
      window.open(order.snap_redirect_url, "_blank", "noopener,noreferrer");
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Memuat invoice...</div>;
  }

  if (error || !order) {
    return (
      <div className="p-12 text-center text-sm text-rose-600">
        {error || "Pesanan tidak ditemukan"}
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Riwayat Pesanan
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-500">Kode Invoice</span>
            <h1 className="font-mono text-2xl font-extrabold text-brand-900">
              {order.order_code}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Tanggal Transaksi: {formatDateID(order.created_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PaymentStatusBadge status={order.payment_status} />
            <OrderStatusBadge status={order.order_status} />
          </div>
        </div>

        {/* Jadwal & Pelanggan */}
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Pemesan</p>
            <p className="mt-1 font-bold text-slate-900">{order.user?.full_name}</p>
            <p className="text-xs text-slate-600">{order.user?.email} • {order.user?.phone_number}</p>
          </div>

          {order.rental_start_date && (
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">Periode Penyewaan</p>
              <p className="mt-1 font-bold text-slate-900">
                {formatDateID(order.rental_start_date)} s/d {formatDateID(order.rental_end_date)}
              </p>
              <p className="text-xs text-slate-600">Durasi: {order.rental_days} hari</p>
            </div>
          )}
        </div>

        {/* Rincian Item & Nomor Seri Unit */}
        <div>
          <h2 className="text-sm font-bold text-slate-900">Rincian Peralatan</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Peralatan</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">No. Seri Unit</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items?.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {item.product?.name || `Produk #${item.product_id}`}
                    </td>
                    <td className="px-4 py-3 uppercase text-xs font-bold text-slate-600">
                      {item.item_type} ({item.quantity}x)
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-brand-700">
                      {item.equipment_unit?.serial_number || "-"}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatIDR(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-sm font-semibold text-slate-600">Total Tagihan</span>
          <span className="text-2xl font-extrabold text-brand-900">
            {formatIDR(order.total_amount)}
          </span>
        </div>

        {/* Tombol Pembayaran & WhatsApp */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {(order.payment_status === "unpaid" || order.payment_status === "pending") &&
            order.order_status !== "dibatalkan" && (
              <button
                type="button"
                onClick={handlePayNow}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                <CreditCard className="h-4 w-4" /> Bayar Sekarang (Midtrans)
              </button>
            )}

          <WhatsAppButton
            href={order.whatsapp_link}
            orderCode={order.order_code}
            customerName={order.user?.full_name}
            label="Konfirmasi via WhatsApp"
          />
        </div>
      </div>
    </main>
  );
}