"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getStoredSellerBySlug, formatMoney, getProductsBySeller } from "@/lib/data";
import type { Product, Seller } from "@/lib/types";
import OrderForm from "@/components/OrderForm";
import { ArrowLeft, Phone, ShieldCheck, Truck, BadgeCheck } from "lucide-react";

const CUSTOM_PRODUCTS_KEY = "smcrm_custom_products";
const OVERRIDES_KEY = "smcrm_product_overrides";
const STOCK_KEY = "smcrm_stock";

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

export default function ProductPage({ params }: { params: { slug: string; id: string } }) {
  const [seller, setSeller] = useState<Seller | undefined>(undefined);
  const [custom, setCustom] = useState<Product[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Partial<Product>>>({});
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSeller(getStoredSellerBySlug(params.slug));
    setCustom(loadCustomProducts());
    setOverrides(loadOverrides());
    setStockMap(loadStock());
    setReady(true);
  }, [params.slug]);

  if (!ready) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  if (!seller) return <div className="min-h-screen flex items-center justify-center text-slate-600">Store not found.</div>;

  const base = getProductsBySeller(seller.id).map((p) => ({ ...p, ...(overrides[p.id] || {}), stock: stockMap[p.id] ?? (overrides[p.id]?.stock as number | undefined) ?? p.stock }));
  const product = [...base, ...custom.filter((p) => p.sellerId === seller.id).map((p) => ({ ...p, stock: stockMap[p.id] ?? p.stock }))].find((p) => p.id === params.id);
  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Product not found. <Link href={`/store/${seller.slug}`} className="ml-2 underline" style={{ color: "#2f7df6" }}>Back to store</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf8]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href={`/store/${seller.slug}`} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full text-white font-bold" style={{ backgroundColor: seller.avatarColor }}>
              {seller.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-stone-900">{seller.name}</p>
              <p className="text-xs text-stone-500">{seller.domain}</p>
            </div>
          </Link>
          <a href={`tel:${seller.phone}`} className="hidden items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 sm:inline-flex">
            <Phone className="h-4 w-4" /> {seller.phone}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <Link href={`/store/${seller.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900">
          <ArrowLeft className="h-4 w-4" /> Back to store
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div>
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-stone-200 bg-gradient-to-br from-stone-50 to-stone-100 text-[120px]">
              {(product.image.startsWith("http") || product.image.startsWith("data:") || product.image.startsWith("blob:")) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
              ) : product.image}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 text-center"><Truck className="mx-auto h-5 w-5 text-stone-700" /><p className="mt-2 text-xs font-medium text-stone-700">Fast delivery</p></div>
              <div className="rounded-2xl border border-stone-200 bg-white p-4 text-center"><ShieldCheck className="mx-auto h-5 w-5 text-stone-700" /><p className="mt-2 text-xs font-medium text-stone-700">Order verified</p></div>
              <div className="rounded-2xl border border-stone-200 bg-white p-4 text-center"><BadgeCheck className="mx-auto h-5 w-5 text-stone-700" /><p className="mt-2 text-xs font-medium text-stone-700">Quality product</p></div>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{product.category}</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">{product.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold text-stone-900">{formatMoney(product.discountPrice)}</span>
              {product.regularPrice > product.discountPrice && (
                <>
                  <span className="text-xl text-stone-400 line-through">{formatMoney(product.regularPrice)}</span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">Save {formatMoney(product.regularPrice - product.discountPrice)}</span>
                </>
              )}
              {product.stock === 0 ? (
                <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold text-rose-700">Out of stock</span>
              ) : product.stock <= 10 ? (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">Only {product.stock} left</span>
              ) : (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">In stock</span>
              )}
            </div>
            <p className="mt-5 text-base leading-7 text-stone-600">{product.description}</p>

            <div className="mt-6 rounded-2xl bg-stone-50 border border-stone-200 p-4 text-sm text-stone-700">
              <p><span className="font-medium text-stone-900">Sold by:</span> {seller.name}</p>
              <p className="mt-1"><span className="font-medium text-stone-900">Delivery:</span> Nationwide cash on delivery</p>
              <p className="mt-1"><span className="font-medium text-stone-900">Support:</span> {seller.phone}</p>
            </div>

            <div className="mt-8">
              <OrderForm product={product} sellerId={seller.id} />
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white mt-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-stone-500 sm:flex-row">
          <p>&copy; 2026 {seller.name}. All rights reserved.</p>
          <p>Store powered by <Link href="/" className="font-medium text-brand-600 hover:underline">SosalCRM</Link></p>
        </div>
      </footer>
    </div>
  );
}
