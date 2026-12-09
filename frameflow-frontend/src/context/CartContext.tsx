"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { calculateRentalDays, todayISO } from "@/lib/format";
import type { CartItem, Product } from "@/types";

interface CartContextValue {
  items: CartItem[];
  rentalStartDate: string;
  rentalEndDate: string;
  setRentalStartDate: (date: string) => void;
  setRentalEndDate: (date: string) => void;
  addItem: (product: Product, itemType: "rental" | "sale", quantity?: number) => void;
  updateQuantity: (productId: number, itemType: "rental" | "sale", quantity: number) => void;
  removeItem: (productId: number, itemType: "rental" | "sale") => void;
  clearCart: () => void;
  totalItems: number;
  hasRentalItems: boolean;
  rentalDays: number;
  estimatedTotal: number;
  hasMountMismatch: boolean;
  distinctMounts: string[];
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [rentalStartDate, setRentalStartDate] = useState<string>(todayISO());
  const [rentalEndDate, setRentalEndDate] = useState<string>(todayISO());

  useEffect(() => {
    try {
      const saved = localStorage.getItem("frameflow_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items)) setItems(parsed.items);
        if (parsed.rentalStartDate) setRentalStartDate(parsed.rentalStartDate);
        if (parsed.rentalEndDate) setRentalEndDate(parsed.rentalEndDate);
      }
    } catch {
      // Abaikan jika localStorage korup
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "frameflow_cart",
      JSON.stringify({ items, rentalStartDate, rentalEndDate })
    );
  }, [items, rentalStartDate, rentalEndDate]);

  const addItem = (product: Product, itemType: "rental" | "sale", quantity = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.item_type === itemType
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          product,
          quantity: updated[idx].quantity + quantity,
        };
        return updated;
      }
      return [...prev, { product, item_type: itemType, quantity }];
    });
  };

  const updateQuantity = (productId: number, itemType: "rental" | "sale", quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, itemType);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId && item.item_type === itemType
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeItem = (productId: number, itemType: "rental" | "sale") => {
    setItems((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.item_type === itemType))
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const hasRentalItems = useMemo(
    () => items.some((i) => i.item_type === "rental"),
    [items]
  );

  const rentalDays = useMemo(
    () => calculateRentalDays(rentalStartDate, rentalEndDate),
    [rentalStartDate, rentalEndDate]
  );

  const estimatedTotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.item_type === "rental") {
        const days = rentalDays > 0 ? rentalDays : 1;
        return sum + item.product.rental_price_per_day * item.quantity * days;
      }
      return sum + item.product.sale_price * item.quantity;
    }, 0);
  }, [items, rentalDays]);

  const distinctMounts = useMemo(() => {
    const mounts = new Set<string>();
    items.forEach((i) => {
      const m = (i.product.mount_type || "universal").trim();
      if (m && m.toLowerCase() !== "universal") {
        mounts.add(m);
      }
    });
    return Array.from(mounts);
  }, [items]);

  const hasMountMismatch = distinctMounts.length > 1;

  return (
    <CartContext.Provider
      value={{
        items,
        rentalStartDate,
        rentalEndDate,
        setRentalStartDate,
        setRentalEndDate,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        hasRentalItems,
        rentalDays,
        estimatedTotal,
        hasMountMismatch,
        distinctMounts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus digunakan di dalam CartProvider");
  return ctx;
}