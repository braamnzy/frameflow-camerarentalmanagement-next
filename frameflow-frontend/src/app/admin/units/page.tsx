"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { UnitStatusBadge } from "@/components/OrderStatusBadge";
import type { EquipmentUnit, Product, ProductDetailData } from "@/types";

interface UnitRow extends EquipmentUnit {
  product_name: string;
}

export default function AdminUnitsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [productId, setProductId] = useState<number>(0);
  const [serialNumber, setSerialNumber] = useState("");
  const [notes, setNotes] = useState("");

  const loadUnits = useCallback(async () => {
    const prodRes = await apiFetch<Product[]>("/products");
    const prodList = prodRes.data || [];
    setProducts(prodList);
    if (prodList.length > 0 && productId === 0) {
      setProductId(prodList[0].id);
    }

    const allUnits: UnitRow[] = [];
    for (const p of prodList) {
      const detailRes = await apiFetch<ProductDetailData>(`/products/${p.id}`);
      (detailRes.data?.equipment_units || []).forEach((u) => {
        allUnits.push({ ...u, product_name: p.name });
      });
    }
    setUnits(allUnits);
  }, [productId]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/units", {
      method: "POST",
      body: JSON.stringify({
        product_id: Number(productId),
        serial_number: serialNumber,
        condition_notes: notes,
      }),
    });
    setSerialNumber("");
    setNotes("");
    loadUnits();
  };

  const handleStatusChange = async (
    unitId: number,
    conditionStatus: EquipmentUnit["condition_status"]
  ) => {
    await apiFetch(`/admin/units/${unitId}/status`, {
      method: "PUT",
      body: JSON.stringify({ condition_status: conditionStatus }),
    });
    loadUnits();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Inventori Unit &amp; Nomor Seri</h1>

      <form
        onSubmit={handleAddUnit}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600">Master Produk</label>
          <select
            value={productId}
            onChange={(e) => setProductId(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Nomor Seri / Kode Aset</label>
          <input
            type="text"
            required
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value.toUpperCase())}
            placeholder="FF-A7IV-03"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Catatan Kondisi</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Kondisi fisik mulus"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-900 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" /> Tambah Unit
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Nomor Seri</th>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Status Saat Ini</th>
              <th className="px-4 py-3 text-right">Ubah Kondisi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {units.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-mono font-bold text-brand-900">{u.serial_number}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{u.product_name}</td>
                <td className="px-4 py-3">
                  <UnitStatusBadge status={u.condition_status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <select
                    value={u.condition_status}
                    onChange={(e) =>
                      handleStatusChange(
                        u.id,
                        e.target.value as EquipmentUnit["condition_status"]
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="Tersedia">Tersedia</option>
                    <option value="Dipesan">Dipesan</option>
                    <option value="Disewa">Disewa</option>
                    <option value="Proses Kembali">Proses Kembali</option>
                    <option value="Maintenance">Maintenance</option>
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