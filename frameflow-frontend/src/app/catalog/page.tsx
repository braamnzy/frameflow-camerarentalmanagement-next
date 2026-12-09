"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import type { Category, Product } from "@/types";

export default function CatalogPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [mountType, setMountType] = useState("");
  const [itemType, setItemType] = useState("");

  useEffect(() => {
    apiFetch<Category[]>("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (categoryId) params.set("category_id", categoryId);
    if (mountType) params.set("mount_type", mountType);
    if (itemType) params.set("type", itemType);

    const qs = params.toString();
    apiFetch<Product[]>(`/products${qs ? `?${qs}` : ""}`)
      .then((res) => setProducts(res.data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [search, categoryId, mountType, itemType]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Katalog Peralatan Produksi</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilih kamera, lensa, pencahayaan, audio, dan stabilizer untuk disewa atau dibeli.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama alat atau merek..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={mountType}
          onChange={(e) => setMountType(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Sistem Mount</option>
          <option value="Sony E-Mount">Sony E-Mount</option>
          <option value="Canon RF">Canon RF</option>
          <option value="Canon EF">Canon EF</option>
          <option value="Fujifilm X">Fujifilm X</option>
          <option value="universal">Universal / Lintas Merek</option>
        </select>

        <select
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Sewa &amp; Beli</option>
          <option value="rental">Hanya Bisa Disewa</option>
          <option value="sale">Hanya Bisa Dibeli</option>
        </select>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-12 text-center text-sm text-slate-500">Memuat katalog...</div>
      ) : products.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada peralatan yang sesuai dengan filter pencarian Anda.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}