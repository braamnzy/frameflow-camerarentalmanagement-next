"use client";

import Link from "next/link";
import { Camera, ShoppingBag, CalendarPlus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatIDR } from "@/lib/format";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/catalog/${product.id}`} className="relative block aspect-[4/3] bg-slate-100 overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-400">
            <Camera className="h-12 w-12" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.is_rentable && (
            <span className="rounded-md bg-brand-900/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              Sewa
            </span>
          )}
          {product.is_sellable && (
            <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-slate-950">
              Jual
            </span>
          )}
        </div>
        <span className="absolute bottom-3 right-3 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-medium text-slate-700 shadow-sm">
          {product.mount_type}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold uppercase tracking-wider text-brand-700">
            {product.brand}
          </span>
          {product.category && <span>{product.category.name}</span>}
        </div>

        <Link
          href={`/catalog/${product.id}`}
          className="mt-1 line-clamp-2 text-base font-bold text-slate-900 hover:text-brand-700"
        >
          {product.name}
        </Link>

        <div className="mt-3 space-y-1 text-sm">
          {product.is_rentable && (
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Tarif Sewa:</span>
              <span className="font-bold text-brand-900">
                {formatIDR(product.rental_price_per_day)}
                <span className="text-xs font-normal text-slate-500">/hari</span>
              </span>
            </div>
          )}
          {product.is_sellable && (
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Harga Beli:</span>
              <span className="font-semibold text-amber-700">
                {formatIDR(product.sale_price)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          {product.is_rentable && (
            <span>
              Unit aktif:{" "}
              <strong className="text-emerald-700">
                {product.available_unit_count ?? 0} unit
              </strong>
            </span>
          )}
          {product.is_sellable && (
            <span>
              Stok jual: <strong className="text-slate-700">{product.sale_stock}</strong>
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 flex gap-2">
          {product.is_rentable && (
            <button
              type="button"
              onClick={() => addItem(product, "rental", 1)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-900 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 transition"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> + Sewa
            </button>
          )}
          {product.is_sellable && product.sale_stock > 0 && (
            <button
              type="button"
              onClick={() => addItem(product, "sale", 1)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-900 px-3 py-2 text-xs font-semibold text-brand-900 hover:bg-brand-900/5 transition"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> + Beli
            </button>
          )}
        </div>
      </div>
    </div>
  );
}