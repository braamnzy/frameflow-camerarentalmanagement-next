"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Aperture,
  BarChart3,
  Box,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/ktp-verification", label: "Verifikasi KTP", icon: ShieldCheck },
  { href: "/admin/products", label: "Master Produk", icon: Package },
  { href: "/admin/units", label: "Unit & Nomor Seri", icon: Box },
  { href: "/admin/orders", label: "Kelola Pesanan", icon: ClipboardList },
  { href: "/admin/reports", label: "Laporan", icon: BarChart3 },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (user.role !== "admin") {
        router.push("/catalog");
      }
    }
  }, [loading, user, router]);

  if (loading || !user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Memeriksa hak akses Admin...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      {/* Sidebar */}
      <aside className="w-full bg-brand-900 text-white md:w-64 md:shrink-0">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
          <Aperture className="h-6 w-6 text-cyan-300" />
          <div>
            <span className="font-extrabold tracking-tight">frameflow</span>
            <span className="ml-1.5 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
              ADMIN
            </span>
          </div>
        </div>

        <nav className="flex flex-wrap gap-1 p-3 md:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-white text-brand-900 font-bold"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="mt-4 flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8">{children}</div>
    </div>
  );
}