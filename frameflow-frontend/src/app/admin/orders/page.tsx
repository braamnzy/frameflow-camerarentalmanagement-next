"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDateID, formatIDR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/OrderStatusBadge";
import type { Order } from "@/types";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  const loadOrders = useCallback(() => {
    apiFetch<Order[]>("/orders")
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]));
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleUpdateStatus = async (orderId: number, orderStatus: Order["order_status"]) => {
    await apiFetch(`/admin/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ order_status: orderStatus }),
    });
    loadOrders();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Manajemen Pesanan &amp; Serah Terima</h1>
        <p className="text-sm text-slate-500">
          Perubahan status pesanan otomatis menyinkronkan status kondisi unit fisik.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Invoice &amp; Pelanggan</th>
              <th className="px-4 py-3">Jadwal &amp; Unit</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Pembayaran</th>
              <th className="px-4 py-3">Status Operasional</th>
              <th className="px-4 py-3 text-right">Transisi Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">
                  <p className="font-mono font-bold text-brand-900">{o.order_code}</p>
                  <p className="text-xs text-slate-600">{o.user?.full_name}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  {o.rental_start_date ? (
                    <p className="font-semibold">
                      {formatDateID(o.rental_start_date)} - {formatDateID(o.rental_end_date)}
                    </p>
                  ) : (
                    <p className="text-slate-500">Pembelian Langsung</p>
                  )}
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
                    {o.items
                      ?.map((i) => i.equipment_unit?.serial_number || i.product?.name)
                      .join(", ")}
                  </p>
                </td>
                <td className="px-4 py-3 font-bold">{formatIDR(o.total_amount)}</td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={o.payment_status} />
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.order_status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <select
                    value={o.order_status}
                    onChange={(e) =>
                      handleUpdateStatus(o.id, e.target.value as Order["order_status"])
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="menunggu_pembayaran" disabled>
                      menunggu_pembayaran
                    </option>
                    <option value="dikonfirmasi">dikonfirmasi</option>
                    <option value="sedang_disewa">sedang_disewa (Serah Terima)</option>
                    <option value="proses_kembali">proses_kembali</option>
                    <option value="selesai">selesai (Kembali Tersedia)</option>
                    <option value="dibatalkan">dibatalkan</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}