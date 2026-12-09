"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatDateID, formatIDR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/OrderStatusBadge";
import type { Order } from "@/types";

export default function CustomerOrdersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (!user) return;

    setLoading(true);
    const qs = statusFilter ? `?order_status=${statusFilter}` : "";
    apiFetch<Order[]>(`/orders${qs}`)
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [authLoading, user, statusFilter, router]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Riwayat Transaksi Saya</h1>
          <p className="text-sm text-slate-500">Pantau status pembayaran dan jadwal sewa Anda.</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
          <option value="dikonfirmasi">Dikonfirmasi</option>
          <option value="sedang_disewa">Sedang Disewa</option>
          <option value="proses_kembali">Proses Kembali</option>
          <option value="selesai">Selesai</option>
          <option value="dibatalkan">Dibatalkan</option>
        </select>
      </div>

      {loading ? (
        <div className="mt-10 text-center text-sm text-slate-500">Memuat pesanan...</div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          Belum ada riwayat pesanan.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-brand-700 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-sm font-bold text-brand-900">
                    {order.order_code}
                  </span>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Dibuat: {formatDateID(order.created_at)}
                    {order.rental_start_date &&
                      ` • Sewa: ${formatDateID(order.rental_start_date)} s/d ${formatDateID(
                        order.rental_end_date
                      )} (${order.rental_days} hari)`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={order.payment_status} />
                  <OrderStatusBadge status={order.order_status} />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-600">
                  {order.items?.length || 0} item ({order.order_type})
                </span>
                <span className="font-extrabold text-slate-900">
                  {formatIDR(order.total_amount)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}