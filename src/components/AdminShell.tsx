"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Users, CreditCard, LogOut, Menu, X, Store } from "lucide-react";
import { useState } from "react";

const nav = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/sellers", label: "Sellers", icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
];

export default function AdminShell({
  children,
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    try {
      localStorage.removeItem("smcrm_api_token");
      localStorage.removeItem("smcrm_role");
    } catch {}
    setOpen(false);
    router.push("/login");
  }

  const Sidebar = ({ mobile }: { mobile?: boolean }) => (
    <div className="flex min-h-screen flex-col px-4 py-5">
      <div className="flex items-center justify-between px-2">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold">S</div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Sosal<span className="text-brand-600">CRM</span>
          </span>
        </Link>
        {mobile && (
          <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-8 px-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Super Admin</p>
        <p className="mt-2 text-sm font-semibold text-slate-900">Platform owner</p>
        <p className="text-xs text-slate-500">admin@sosalcrm.com</p>
      </div>

      <nav className="mt-8 flex-1 space-y-1">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Menu</p>
        {nav.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-white" : "text-slate-400"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 space-y-1 border-t border-slate-200 pt-4">
        <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
          <Store className="h-4 w-4 text-slate-400" /> Seller dashboard
        </Link>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
          <LogOut className="h-4 w-4 text-slate-400" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white text-sm font-bold">S</div>
          <span className="font-bold text-slate-900">Admin</span>
        </div>
        <div className="h-9 w-9" />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 bg-white shadow-xl">
            <Sidebar mobile />
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:block lg:min-h-screen">
          <div className="sticky top-0"><Sidebar /></div>
        </aside>
        <main className="min-w-0 flex-1">
          <div className="border-b border-slate-200 bg-white px-6 py-5 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Super admin</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
              </div>
              {action && <div className="shrink-0">{action}</div>}
            </div>
          </div>
          <div className="p-6 sm:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
