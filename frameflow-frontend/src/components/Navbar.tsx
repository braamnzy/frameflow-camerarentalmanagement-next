"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Aperture, LayoutDashboard, LogOut, ShoppingCart, User as UserIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { KtpStatusBadge } from "./KtpStatusBadge";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { totalItems } = useCart();

  // Jangan tampilkan navbar publik jika sedang di layout admin
  if (pathname?.startsWith("/admin")) return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-brand-900">
            <Aperture className="h-7 w-7 text-brand-700" />
            <span className="text-xl font-extrabold tracking-tight">frameflow</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
            <Link
              href="/catalog"
              className={`hover:text-brand-900 ${pathname?.startsWith("/catalog") ? "font-bold text-brand-900" : ""}`}
            >
              Katalog Alat
            </Link>
            {user && user.role === "customer" && (
              <>
                <Link
                  href="/orders"
                  className={`hover:text-brand-900 ${pathname?.startsWith("/orders") ? "font-bold text-brand-900" : ""}`}
                >
                  Pesanan Saya
                </Link>
                <Link
                  href="/profile"
                  className={`hover:text-brand-900 ${pathname === "/profile" ? "font-bold text-brand-900" : ""}`}
                >
                  Profil &amp; KTP
                </Link>
              </>
            )}
            {user && user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-900"
              >
                <LayoutDashboard className="h-4 w-4" /> Panel Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === "customer" && (
            <div className="hidden lg:block">
              <KtpStatusBadge status={user.ktp_status} />
            </div>
          )}

          <Link
            href="/checkout"
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ShoppingCart className="h-4 w-4 text-brand-900" />
            <span className="hidden sm:inline">Keranjang</span>
            {totalItems > 0 && (
              <span className="rounded-full bg-brand-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {totalItems}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={user.role === "admin" ? "/admin" : "/profile"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="max-w-[100px] truncate">{user.full_name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-900 hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}