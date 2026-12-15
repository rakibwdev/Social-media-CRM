"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getStoredSellerBySlug, getProductsBySeller, formatMoney } from "@/lib/data";
import type { Product, Seller } from "@/lib/types";
import { ShoppingBag, Phone, ArrowRight, Star } from "lucide-react";

type SectionType = "hero" | "products" | "about" | "testimonials" | "contact" | "footer";
type Section = { id: string; type: SectionType; visible: boolean; title: string; subtitle: string; buttonText?: string; buttonLink?: string; align?: "left" | "center"; };
type PageBuilder = { id: string; name: string; slug: string; status: "draft" | "published"; template: "classic" | "modern" | "bold"; primaryColor: string; accentColor: string; font: "Inter" | "Serif" | "Mono"; sections: Section[]; };
type BuilderState = { pages: PageBuilder[]; activePageId: string };

const CUSTOM_PRODUCTS_KEY = "smcrm_custom_products";
const OVERRIDES_KEY = "smcrm_product_overrides";
const STOCK_KEY = "smcrm_stock";
function builderKeys(sellerId: string) { return [`smcrm_site_builder_v3_${sellerId}`, `smcrm_site_builder_v2_${sellerId}`, `smcrm_site_builder_${sellerId}`]; }

function loadCustomProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try { const raw = JSON.parse(localStorage.getItem(CUSTOM_PRODUCTS_KEY) || "[]"); return Array.isArray(raw) ? raw : []; } catch { return []; }
}
function loadOverrides(): Record<string, Partial<Product>> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}"); } catch { return {}; }
}
function loadStock(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(STOCK_KEY) || "{}"); } catch { return {}; }
}
function loadBuilder(sellerId: string): PageBuilder | null {
  if (typeof window === "undefined") return null;
  try {
    for (const key of builderKeys(sellerId)) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as BuilderState;
      const page = parsed.pages?.find((p) => p.id === parsed.activePageId) || parsed.pages?.[0];
      if (page) return page;
    }
    return null;
  } catch { return null; }
}

export default function StorePage({ params }: { params: { slug: string } }) {
  const [seller, setSeller] = useState<Seller | undefined>(undefined);
  const [sellerReady, setSellerReady] = useState(false);
  const [custom, setCustom] = useState<Product[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Partial<Product>>>({});
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [page, setPage] = useState<PageBuilder | null>(null);

  useEffect(() => {
    const found = getStoredSellerBySlug(params.slug);
    setSeller(found);
    setSellerReady(true);
    setCustom(loadCustomProducts());
    setOverrides(loadOverrides());
    setStockMap(loadStock());
    if (found) setPage(loadBuilder(found.id));
  }, [params.slug]);

  if (!sellerReady) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  }

  if (!seller) {
    return <div className="min-h-screen flex items-center justify-center text-slate-600">Store not found. <Link href="/" className="ml-2 text-brand-600 underline">Go home</Link></div>;
  }

  const base = getProductsBySeller(seller.id).map((p) => ({ ...p, ...(overrides[p.id] || {}), stock: stockMap[p.id] ?? (overrides[p.id]?.stock as number | undefined) ?? p.stock }));
  const products = [...base, ...custom.filter((p) => p.sellerId === seller.id).map((p) => ({ ...p, stock: stockMap[p.id] ?? p.stock }))].filter((p) => (p.status ?? "published") === "published");

  // Fallback to default look if no builder page
  const primary = page?.primaryColor || "#0f766e";
  const accent = page?.accentColor || "#0f9f6e";
  const fontFamily = page?.font === "Serif" ? "Georgia, serif" : page?.font === "Mono" ? "ui-monospace, monospace" : "ui-sans-serif, system-ui, sans-serif";
  const sections = (page?.sections || []).filter((s) => s.visible);

  return (
    <div className="min-h-screen bg-[#fafaf8]" style={{ fontFamily }}>
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href={`/store/${seller.slug}`} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full text-white font-bold" style={{ backgroundColor: seller.avatarColor }}>{seller.name.charAt(0)}</div>
            <div>
              <p className="font-bold text-stone-900">{seller.name}</p>
              <p className="text-xs text-stone-500">{seller.domain}</p>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <a href={`tel:${seller.phone}`} className="hidden items-center gap-2 text-sm text-stone-600 hover:text-stone-900 sm:inline-flex"><Phone className="h-4 w-4" /> {seller.phone}</a>
            <span className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-500">{seller.domain}</span>
          </div>
        </div>
      </header>

      {sections.length > 0 ? (
        sections.map((s) => (
          <SectionBlock key={s.id} section={s} seller={seller} products={products} primary={primary} accent={accent} />
        ))
      ) : (
        <DefaultStorefront seller={seller} products={products} primary={primary} />
      )}

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-stone-500 sm:flex-row">
          <p>&copy; 2026 {seller.name}. All rights reserved.</p>
          <p>{seller.domain} · Powered by <Link href="/" className="font-medium hover:underline" style={{ color: primary }}>SosalCRM</Link></p>
        </div>
      </footer>
    </div>
  );
}

function SectionBlock({ section: s, seller, products, primary, accent }: { section: Section; seller: any; products: Product[]; primary: string; accent: string }) {
  const align = s.align === "center" ? "text-center items-center" : "text-left items-start";
  if (s.type === "hero") {
    return (
      <section className="border-b border-stone-200 text-white" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }}>
        <div className={`mx-auto max-w-6xl px-6 py-20 flex flex-col ${align}`}>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/90">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> {seller.domain}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">{s.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">{s.subtitle}</p>
          {s.buttonText && (
            <a href={s.buttonLink || "#products"} className="mt-8 inline-flex rounded-xl bg-white px-6 py-3 text-sm font-semibold" style={{ color: primary }}>
              {s.buttonText}
            </a>
          )}
        </div>
      </section>
    );
  }
  if (s.type === "products") {
    return (
      <section id="products" className="mx-auto max-w-6xl px-6 py-14">
        <div className={s.align === "center" ? "text-center" : ""}>
          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{s.title}</h2>
          <p className="mt-1 text-stone-600">{s.subtitle}</p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Link key={p.id} href={`/store/${seller.slug}/product/${p.id}`} className="group rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-stone-50 to-stone-100 text-7xl">
                {(p.image.startsWith("http") || p.image.startsWith("data:") || p.image.startsWith("blob:")) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                ) : p.image}
              </div>
              <div className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-stone-500">{p.category}</p>
                <h3 className="mt-1 font-semibold text-stone-900">{p.name}</h3>
                <p className="mt-2 text-sm text-stone-600 line-clamp-2">{p.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-stone-900">{formatMoney(p.discountPrice)}</span>
                    {p.regularPrice > p.discountPrice && <span className="text-sm text-stone-400 line-through">{formatMoney(p.regularPrice)}</span>}
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-medium" style={{ color: primary }}>View <ArrowRight className="h-4 w-4" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    );
  }
  if (s.type === "about") {
    return (
      <section className="bg-stone-50 border-y border-stone-200">
        <div className={`mx-auto max-w-4xl px-6 py-14 ${s.align === "center" ? "text-center" : ""}`}>
          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{s.title}</h2>
          <p className="mt-4 text-base leading-8 text-stone-600">{s.subtitle}</p>
        </div>
      </section>
    );
  }
  if (s.type === "testimonials") {
    return (
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className={s.align === "center" ? "text-center" : ""}>
          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{s.title}</h2>
          <p className="mt-2 text-stone-600">{s.subtitle}</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {["Great quality and fast delivery!", "Very responsive seller, recommended.", "Original product, will order again."].map((q, i) => (
            <div key={i} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex gap-1 text-amber-400">{[1,2,3,4,5].map((n) => <Star key={n} className="h-4 w-4 fill-amber-400" />)}</div>
              <p className="mt-3 text-sm text-stone-700">“{q}”</p>
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (s.type === "contact") {
    return (
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className={`rounded-3xl border border-stone-200 bg-white p-8 shadow-sm ${s.align === "center" ? "text-center" : ""}`}>
          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{s.title}</h2>
          <p className="mt-2 text-stone-600">{s.subtitle}</p>
          <div className={`mt-6 flex flex-wrap gap-4 ${s.align === "center" ? "justify-center" : ""}`}>
            <a href={`tel:${seller.phone}`} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white" style={{ backgroundColor: primary }}><Phone className="h-4 w-4" /> Call: {seller.phone}</a>
            <span className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-5 py-3 text-sm font-medium text-stone-700"><ShoppingBag className="h-4 w-4" /> Cash on delivery available</span>
          </div>
        </div>
      </section>
    );
  }
  if (s.type === "footer") {
    return (
      <section className="border-t border-stone-200 bg-stone-50">
        <div className={`mx-auto max-w-6xl px-6 py-10 ${s.align === "center" ? "text-center" : ""}`}>
          <h3 className="font-semibold text-stone-900">{s.title}</h3>
          <p className="mt-2 text-sm text-stone-500">{s.subtitle}</p>
        </div>
      </section>
    );
  }
  return null;
}

function DefaultStorefront({ seller, products, primary }: { seller: any; products: Product[]; primary: string }) {
  return (
    <>
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h1 className="text-4xl font-extrabold tracking-tight text-stone-900">Welcome to {seller.name}</h1>
          <p className="mt-4 text-stone-600">Quality products, honest prices, and fast delivery.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-14" id="products">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Link key={p.id} href={`/store/${seller.slug}/product/${p.id}`} className="group rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm">
              <div className="flex h-52 items-center justify-center overflow-hidden bg-stone-100 text-7xl">
                {(p.image.startsWith("http") || p.image.startsWith("data:") || p.image.startsWith("blob:")) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                ) : p.image}
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-stone-900">{p.name}</h3>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xl font-bold text-stone-900">{formatMoney(p.discountPrice)}</span>
                  <span className="text-sm font-medium" style={{ color: primary }}>View</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
