"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Truck,
  LogOut,
  Store,
  ChevronDown,
  Menu,
  X,
  ShoppingCart,
  BarChart3,
  Palette,
  Globe,
  Shield,
  Images,
  Users,
  Building2,
} from "lucide-react";
import { useState } from "react";
import { useSellerSession } from "@/lib/useSession";
import { getPlan } from "@/lib/data";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart },
  { href: "/dashboard/products", label: "Products", icon: Package },
  { href: "/dashboard/media", label: "Media", icon: Images },
  { href: "/dashboard/reports", label: "Sales report", icon: BarChart3 },
  { href: "/dashboard/site-editor", label: "Pages", icon: Palette },
  { href: "/dashboard/domains", label: "Domains", icon: Globe },
  { href: "/dashboard/delivery", label: "Courier", icon: Truck },
  { href: "/dashboard/team", label: "Team & Roles", icon: Users },
  { href: "/dashboard/business", label: "My Businesses", icon: Building2 },
];

export default function DashboardShell({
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
  const { seller, switchSeller, allSellers, ready } = useSellerSession();
  const [open, setOpen] = useState(false);
  const plan = getPlan(seller.planId);

  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white text-sm font-bold">S</div>
          <span className="font-bold text-slate-900">SosalCRM</span>
        </div>
        <div className="h-9 w-9 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: seller.avatarColor }}>
          {seller.name.charAt(0)}
        </div>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 bg-white shadow-xl">
            <SidebarContent
              pathname={pathname}
              sellerName={seller.name}
              sellerEmail={seller.email}
              sellerUsername={seller.username}
              sellerDomain={seller.domain}
              avatarColor={seller.avatarColor}
              planName={plan.name}
              sellerId={seller.id}
              allSellers={allSellers}
              switchSeller={(id) => { switchSeller(id); setOpen(false); }}
              onNav={() => setOpen(false)}
              onClose={() => setOpen(false)}
              mobile
            />
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-[1600px]">
        {/* Desktop sidebar */}
        <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:block lg:min-h-screen">
          <div className="sticky top-0">
            <SidebarContent
              pathname={pathname}
              sellerName={seller.name}
              sellerEmail={seller.email}
              sellerUsername={seller.username}
              sellerDomain={seller.domain}
              avatarColor={seller.avatarColor}
              planName={plan.name}
              sellerId={seller.id}
              allSellers={allSellers}
              switchSeller={switchSeller}
            />
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          <div className="border-b border-slate-200/80 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/70 px-6 py-5 sm:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">CRM Dashboard</span>
                  <span className="text-slate-300">/</span>
                  <span className="truncate">{seller.domain}</span>
                </div>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-500">{subtitle}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {action}
                <Link
                  href={`/store/${seller.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                >
                  <Store className="h-4 w-4" /> Visit website
                </Link>
              </div>
            </div>
          </div>
          <div className="p-4 sm:p-6 lg:p-8">
            {!ready ? (
              <div className="flex min-h-[40vh] items-center justify-center">
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-sm text-slate-500 shadow-sm">Loading dashboard...</div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  sellerName,
  sellerEmail,
  sellerUsername,
  sellerDomain,
  avatarColor,
  planName,
  sellerId,
  allSellers,
  switchSeller,
  onNav,
  onClose,
  mobile,
}: {
  pathname: string;
  sellerName: string;
  sellerEmail: string;
  sellerUsername: string;
  sellerDomain: string;
  avatarColor: string;
  planName: string;
  sellerId: string;
  allSellers: { id: string; name: string; username: string }[];
  switchSeller: (id: string) => void;
  onNav?: () => void;
  onClose?: () => void;
  mobile?: boolean;
}) {
  const router = useRouter();

  function handleLogout() {
    try {
      localStorage.removeItem("smcrm_api_token");
      localStorage.removeItem("smcrm_role");
    } catch {}
    onNav?.();
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen flex-col px-4 py-5">
      <div className="flex items-center justify-between px-2">
        <Link href="/" className="flex items-center gap-2" onClick={onNav}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">S</div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Sosal<span className="text-brand-600">CRM</span>
          </span>
        </Link>
        {mobile && (
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-8 px-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Current business</p>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-white font-bold"
            style={{ backgroundColor: avatarColor }}
          >
            {sellerName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{sellerName}</p>
            <p className="truncate text-xs text-slate-500">@{sellerUsername} · {planName} plan</p>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-[11px] text-slate-500">Your website domain</p>
          <p className="truncate text-xs font-semibold text-slate-800">{sellerDomain}</p>
        </div>
        <div className="mt-3 relative">
          <select
            value={sellerId}
            onChange={(e) => switchSeller(e.target.value)}
            className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-brand-400"
          >
            {allSellers.map((s) => (
              <option key={s.id} value={s.id}>{s.name} (@{s.username})</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
        </div>
        <p className="mt-2 px-1 text-[11px] text-slate-400">Switch business without logging out — your account can manage many businesses.</p>
        <Link
          href="/dashboard/business"
          onClick={onNav}
          className="mt-2 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-brand-600 hover:text-brand-700"
        >
          <Building2 className="h-3.5 w-3.5" /> Add / manage businesses
        </Link>
      </div>

      <nav className="mt-8 flex-1 space-y-1">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Menu</p>
        {nav.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNav}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${active ? "text-brand-600" : "text-slate-400"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 space-y-1 border-t border-slate-200 pt-4">
        <Link
          href="/admin"
          onClick={onNav}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          <Shield className="h-4 w-4 text-slate-400" />
          Super admin panel
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          <LogOut className="h-4 w-4 text-slate-400" />
          Log out
        </button>
        <p className="px-3 pt-3 text-[11px] text-slate-400 truncate">{sellerEmail}</p>
      </div>
    </div>
  );
}
