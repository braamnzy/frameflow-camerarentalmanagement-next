"use client";

import { useCallback, useEffect, useState } from "react";
import { Link2, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatIDR } from "@/lib/format";
import type { Category, Product } from "@/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Form produk baru
  const [form, setForm] = useState({
    category_id: 1,
    name: "",
    brand: "",
    description: "",
    image_url: "",
    mount_type: "Sony E-Mount",
    is_rentable: true,
    rental_price_per_day: 200000,
    is_sellable: false,
    sale_price: 0,
    sale_stock: 0,
  });

  // Modal kompatibilitas
  const [compatSource, setCompatSource] = useState<Product | null>(null);
  const [compatTargetId, setCompatTargetId] = useState<number>(0);
  const [compatNote, setCompatNote] = useState("Native Mount (Langsung Pasang)");

  const loadData = useCallback(() => {
    apiFetch<Product[]>("/products").then((r) => setProducts(r.data || []));
    apiFetch<Category[]>("/categories").then((r) => {
      const list = r.data || [];
      setCategories(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, category_id: list[0].id }));
      }
    });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/products", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        category_id: Number(form.category_id),
        rental_price_per_day: Number(form.rental_price_per_day),
        sale_price: Number(form.sale_price),
        sale_stock: Number(form.sale_stock),
        image_url: form.image_url.trim() || null,
      }),
    });
    setForm({ ...form, name: "", brand: "", description: "", image_url: "" });
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus produk ini?")) return;
    await apiFetch(`/admin/products/${id}`, { method: "DELETE" });
    loadData();
  };

  const handleAddCompat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compatSource || !compatTargetId) return;
    await apiFetch(`/admin/products/${compatSource.id}/compatibilities`, {
      method: "POST",
      body: JSON.stringify({
        compatible_product_id: Number(compatTargetId),
        compatibility_note: compatNote,
      }),
    });
    setCompatSource(null);
    alert("Relasi kompatibilitas berhasil ditambahkan.");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Master Produk &amp; Kompatibilitas</h1>

      {/* Form Tambah Produk */}
      <form
        onSubmit={handleCreate}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3"
      >
        <h2 className="sm:col-span-3 text-base font-bold text-slate-900">Tambah Produk Baru</h2>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Kategori</label>
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Nama Produk</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Sony FX3 Cinema Line"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Merek &amp; Mount</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              required
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="Sony"
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={form.mount_type}
              onChange={(e) => setForm({ ...form, mount_type: e.target.value })}
              placeholder="Sony E-Mount"
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Tarif Sewa / Hari (Rp)</label>
          <input
            type="number"
            value={form.rental_price_per_day}
            onChange={(e) => setForm({ ...form, rental_price_per_day: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Harga Jual &amp; Stok</label>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              placeholder="Harga Jual"
              value={form.sale_price}
              onChange={(e) =>
                setForm({
                  ...form,
                  sale_price: Number(e.target.value),
                  is_sellable: Number(e.target.value) > 0,
                })
              }
              className="w-2/3 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Stok"
              value={form.sale_stock}
              onChange={(e) => setForm({ ...form, sale_stock: Number(e.target.value) })}
              className="w-1/3 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">URL Gambar (Opsional)</label>
          <input
            type="url"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600">Deskripsi Kelengkapan</label>
          <input
            type="text"
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Termasuk baterai, charger, tas..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-900 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" /> Simpan Produk
          </button>
        </div>
      </form>

      {/* Tabel Produk */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Mount</th>
              <th className="px-4 py-3">Sewa / Hari</th>
              <th className="px-4 py-3">Harga Jual (Stok)</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.brand}</p>
                </td>
                <td className="px-4 py-3 text-xs font-medium">{p.mount_type}</td>
                <td className="px-4 py-3 font-semibold text-brand-900">
                  {p.is_rentable ? formatIDR(p.rental_price_per_day) : "-"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {p.is_sellable ? `${formatIDR(p.sale_price)} (${p.sale_stock})` : "-"}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCompatSource(p);
                      const other = products.find((item) => item.id !== p.id);
                      if (other) setCompatTargetId(other.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Link2 className="h-3.5 w-3.5" /> + Kompatibel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="inline-flex items-center rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah Kompatibilitas */}
      {compatSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleAddCompat}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Tambah Kompatibilitas untuk {compatSource.name}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Produk Pasangan</label>
              <select
                value={compatTargetId}
                onChange={(e) => setCompatTargetId(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {products
                  .filter((p) => p.id !== compatSource.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.mount_type})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Catatan Kecocokan</label>
              <input
                type="text"
                required
                value={compatNote}
                onChange={(e) => setCompatNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompatSource(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-900 px-4 py-2 text-xs font-bold text-white"
              >
                Simpan Relasi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}