"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { getProductsBySeller, formatMoney } from "@/lib/data";
import type { Product } from "@/lib/types";
import { ExternalLink, Minus, Plus, Package, X, ImagePlus, Pencil, Images, Upload, Trash2 } from "lucide-react";
import { useMedia } from "@/lib/useMedia";
import { fileToImageDataUrl, isImageUrl, MAX_IMAGE_MB } from "@/lib/imageUpload";

const STOCK_KEY = "smcrm_stock";
const CUSTOM_PRODUCTS_KEY = "smcrm_custom_products";
const OVERRIDES_KEY = "smcrm_product_overrides";

function loadStock(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(STOCK_KEY) || "{}"); } catch { return {}; }
}
function loadCustomProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try { const raw = JSON.parse(localStorage.getItem(CUSTOM_PRODUCTS_KEY) || "[]"); return Array.isArray(raw) ? raw : []; } catch { return []; }
}
function saveCustomProducts(items: Product[]) { localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(items)); }
function loadOverrides(): Record<string, Partial<Product>> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}"); } catch { return {}; }
}
function saveOverrides(v: Record<string, Partial<Product>>) { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(v)); }

const emptyForm = { name: "", category: "", regularPrice: "", discountPrice: "", stock: "", description: "", image: "📦", status: "published" as "draft" | "published" };

export default function ProductsPage() {
  const { seller } = useSellerSession();
  const { orders } = useOrders();
  const base = useMemo(() => getProductsBySeller(seller.id), [seller.id]);
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [customProducts, setCustomProducts] = useState<Product[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Partial<Product>>>({});
  const [ready, setReady] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageDragOver, setImageDragOver] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const { items: mediaItems } = useMedia(seller.id);

  useEffect(() => {
    setStockMap(loadStock());
    setCustomProducts(loadCustomProducts());
    setOverrides(loadOverrides());
    setReady(true);
  }, []);

  function getStock(p: Product) { return stockMap[p.id] ?? p.stock; }
  function setStock(id: string, value: number) {
    setStockMap((prev) => {
      const next = { ...prev, [id]: Math.max(0, value) };
      localStorage.setItem(STOCK_KEY, JSON.stringify(next));
      return next;
    });
  }

  const sellerCustom = customProducts.filter((p) => p.sellerId === seller.id);
  const mergedBase = base.map((p) => ({ ...p, ...(overrides[p.id] || {}), stock: getStock({ ...p, ...(overrides[p.id] || {}) }) }));
  const mergedCustom = sellerCustom.map((p) => ({ ...p, stock: getStock(p) }));
  const products = [...mergedBase, ...mergedCustom];
  const totalStock = products.reduce((s, p) => s + p.stock, 0);
  const out = products.filter((p) => p.stock === 0).length;

  const soldByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of orders) {
      if (o.sellerId !== seller.id) continue;
      if (o.status === "cancelled") continue;
      if (dateFrom && o.createdAt < dateFrom) continue;
      if (dateTo && o.createdAt > dateTo) continue;
      map[o.productId] = (map[o.productId] || 0) + o.quantity;
    }
    return map;
  }, [orders, seller.id, dateFrom, dateTo]);

  const totalSold = Object.values(soldByProduct).reduce((s, n) => s + n, 0);

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleImageFile(file: File | undefined) {
    if (!file || imageBusy) return;
    setError(null);
    setImageBusy(true);
    try {
      const dataUrl = await fileToImageDataUrl(file);
      setForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed. Please try another image.");
    } finally {
      setImageBusy(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  function downloadStockCsv() {
    const rows = [
      ["Product", "Category", "Regular Price", "Discount Price", "Current Stock", "Stock Status", "Sold (selected range)", "Publish Status"],
      ...products.map((p) => [p.name, p.category, String(p.regularPrice), String(p.discountPrice), String(p.stock), p.stock === 0 ? "Stock out" : "Available", String(soldByProduct[p.id] || 0), p.status ?? "published"]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-${seller.slug}-${dateFrom || "all"}-to-${dateTo || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function openEdit(p: Product) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      regularPrice: String(p.regularPrice),
      discountPrice: String(p.discountPrice),
      stock: String(p.stock),
      description: p.description,
      image: p.image,
      status: (p.status ?? "published") as "draft" | "published",
    });
    setError(null);
    setShowForm(true);
  }

  function togglePublish(p: Product) {
    const nextStatus = (p.status ?? "published") === "published" ? "draft" : "published";
    if (String(p.id).startsWith("p-")) {
      const next = customProducts.map((x) => x.id === p.id ? { ...x, status: nextStatus as "draft" | "published" } : x);
      setCustomProducts(next); saveCustomProducts(next);
    } else {
      const next = { ...overrides, [p.id]: { ...(overrides[p.id] || {}), status: nextStatus as "draft" | "published" } };
      setOverrides(next); saveOverrides(next);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = form.name.trim();
    const category = form.category.trim() || "General";
    const regularPrice = Number(form.regularPrice);
    const discountPrice = Number(form.discountPrice);
    const stock = Number(form.stock);
    if (!name) return setError("Product name is required.");
    if (!Number.isFinite(regularPrice) || regularPrice <= 0) return setError("Regular price must be greater than 0.");
    if (!Number.isFinite(discountPrice) || discountPrice <= 0) return setError("Discount price must be greater than 0.");
    if (discountPrice > regularPrice) return setError("Discount price cannot be greater than regular price.");
    if (!Number.isFinite(stock) || stock < 0) return setError("Stock must be 0 or more.");

    if (editingId) {
      if (editingId.startsWith("p-")) {
        const next = customProducts.map((x) => x.id === editingId ? { ...x, name, category, regularPrice, discountPrice, stock: Math.floor(stock), description: form.description.trim() || "No description yet.", image: form.image.trim() || "📦", status: form.status } : x);
        setCustomProducts(next); saveCustomProducts(next);
      } else {
        const next = { ...overrides, [editingId]: { ...(overrides[editingId] || {}), name, category, regularPrice, discountPrice, description: form.description.trim() || "No description yet.", image: form.image.trim() || "📦", status: form.status } };
        setOverrides(next); saveOverrides(next);
        setStock(editingId, Math.floor(stock));
      }
    } else {
      const product: Product = {
        id: `p-${Date.now()}`, sellerId: seller.id, name, regularPrice, discountPrice, stock: Math.floor(stock),
        category, description: form.description.trim() || "No description yet.", image: form.image.trim() || "📦", sold: 0, status: form.status,
      };
      const next = [product, ...customProducts];
      setCustomProducts(next); saveCustomProducts(next);
      setStockMap((prev) => { const ns = { ...prev, [product.id]: product.stock }; localStorage.setItem(STOCK_KEY, JSON.stringify(ns)); return ns; });
    }
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  return (
    <DashboardShell
      title="Products"
      subtitle="Add, edit, publish products and manage stock (Stock out / Available). In the form you can drag & drop or choose a file for the product image."
      action={
        <div className="flex items-center gap-2">
          <button onClick={downloadStockCsv} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Download stock CSV
          </button>
          <button onClick={() => (showForm ? (setShowForm(false), setEditingId(null)) : openAdd())} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Close" : "Add product"}
          </button>
        </div>
      }
    >
      {!ready ? null : (
        <div className="space-y-6">
          {showForm && (
            <div className="rounded-2xl border border-brand-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{editingId ? "Edit product" : "Add new product"}</h2>
                  <p className="mt-1 text-sm text-slate-500">Set regular price and discount price. Publish when ready.</p>
                </div>
                <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><ImagePlus className="h-5 w-5" /></div>
              </div>
              <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Product name *</label>
                  <input name="name" value={form.name} onChange={onChange} placeholder="e.g. Wireless Earbuds Pro" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Category</label>
                  <input name="category" value={form.category} onChange={onChange} placeholder="e.g. Audio" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Product image</label>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*,.svg"
                    className="hidden"
                    onChange={(e) => handleImageFile(e.target.files?.[0])}
                  />
                  <div
                    onClick={() => !imageBusy && imageInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setImageDragOver(true); }}
                    onDragLeave={() => setImageDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setImageDragOver(false); handleImageFile(e.dataTransfer.files?.[0]); }}
                    className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
                      imageDragOver ? "border-brand-400 bg-brand-50/60" : "border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50/30"
                    } ${imageBusy ? "pointer-events-none opacity-60" : ""}`}
                  >
                    <Upload className="h-6 w-6 text-slate-400" />
                    <p className="mt-2 text-sm font-semibold text-slate-800">{imageBusy ? "Processing image..." : "Click or drop image to upload"}</p>
                    <p className="mt-1 text-xs text-slate-500">JPG, PNG, WebP, GIF or SVG · max {MAX_IMAGE_MB}MB</p>
                  </div>
                  {isImageUrl(form.image) && (
                    <div className="relative mt-3 h-44 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.image} alt="Product preview" className="h-full w-full object-cover" />
                      <div className="absolute right-2 top-2 flex gap-2">
                        <button type="button" onClick={() => imageInputRef.current?.click()} disabled={imageBusy} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60">
                          <Upload className="h-3.5 w-3.5" /> Replace
                        </button>
                        <button type="button" onClick={() => setForm((f) => ({ ...f, image: "📦" }))} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 shadow-sm hover:bg-rose-50">
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="mt-3 flex gap-2">
                    <input name="image" value={isImageUrl(form.image) ? "" : form.image} onChange={onChange} placeholder="…or paste image URL / emoji (📦)" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                    <button type="button" onClick={() => setShowMediaPicker(true)} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap">
                      <Images className="h-4 w-4" /> Media
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Upload a new image, pick one from the Media library, or paste a URL/emoji.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Regular price (৳) *</label>
                  <input name="regularPrice" type="number" min="1" value={form.regularPrice} onChange={onChange} placeholder="e.g. 1690" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Discount price (৳) *</label>
                  <input name="discountPrice" type="number" min="1" value={form.discountPrice} onChange={onChange} placeholder="e.g. 1450" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Stock quantity *</label>
                  <input name="stock" type="number" min="0" value={form.stock} onChange={onChange} placeholder="e.g. 20" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Status</label>
                  <select name="status" value={form.status} onChange={onChange} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Description</label>
                  <textarea name="description" value={form.description} onChange={onChange} rows={3} placeholder="Short product description..." className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
                </div>
                {error && <p className="sm:col-span-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
                <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                  <button type="submit" disabled={imageBusy} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"><Plus className="h-4 w-4" /> {imageBusy ? "Uploading image..." : editingId ? "Save changes" : "Save product"}</button>
                  <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setError(null); }} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid gap-4 md:grid-cols-4 items-end">
              <div>
                <label className="block text-sm font-medium text-slate-700">Sold from</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Sold to</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <div className="md:col-span-2 text-sm text-slate-500">
                Sold counts and CSV use this date range (leave empty for all time).
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Products added</p><p className="mt-2 text-2xl font-bold text-slate-900">{products.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Available stock</p><p className="mt-2 text-2xl font-bold text-slate-900">{totalStock}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Sold (range)</p><p className="mt-2 text-2xl font-bold text-slate-900">{totalSold}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Stock out</p><p className={`mt-2 text-2xl font-bold ${out > 0 ? "text-rose-600" : "text-slate-900"}`}>{out}</p></div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3 font-semibold">Product</th>
                    <th className="px-6 py-3 font-semibold">Regular price</th>
                    <th className="px-6 py-3 font-semibold">Discount price</th>
                    <th className="px-6 py-3 font-semibold">Stock status</th>
                    <th className="px-6 py-3 font-semibold">Stock</th>
                    <th className="px-6 py-3 font-semibold">Sold (range)</th>
                    <th className="px-6 py-3 font-semibold">Publish</th>
                    <th className="px-6 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-2xl">
                            {(p.image.startsWith("http") || p.image.startsWith("data:") || p.image.startsWith("blob:")) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                            ) : p.image}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{p.regularPrice > p.discountPrice ? <span className="line-through">{formatMoney(p.regularPrice)}</span> : <span>{formatMoney(p.regularPrice)}</span>}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900">{formatMoney(p.discountPrice)}</td>
                      <td className="px-6 py-4">
                        {p.stock === 0 ? <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700">Stock out</span> : <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Available</span>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center gap-2">
                          <button onClick={() => setStock(p.id, getStock(p) - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Minus className="h-3.5 w-3.5" /></button>
                          <input type="number" min={0} value={p.stock} onChange={(e) => setStock(p.id, parseInt(e.target.value || "0", 10))} className="h-8 w-16 rounded-lg border border-slate-200 text-center text-sm font-medium text-slate-900 outline-none focus:border-brand-400" />
                          <button onClick={() => setStock(p.id, getStock(p) + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{soldByProduct[p.id] || 0}</td>
                      <td className="px-6 py-4">
                        <button onClick={() => togglePublish(p)} className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${(p.status ?? "published") === "published" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                          {(p.status ?? "published") === "published" ? "Published" : "Draft"}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button onClick={() => openEdit(p)} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                          <Link href={`/store/${seller.slug}/product/${p.id}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">View <ExternalLink className="h-3.5 w-3.5" /></Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan={7} className="px-6 py-12 text-center"><Package className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-2 text-slate-500">No products yet. Click “Add product” to create one.</p></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-slate-500">Demo: products/edits saved in browser. In production this uses the Django API and updates the PostgreSQL records (site-scoped by site_id).</p>

          {showMediaPicker && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
              <div className="max-h-[85vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h3 className="font-semibold text-slate-900">Select from Media Library</h3>
                    <p className="text-sm text-slate-500">Choose an image for this product.</p>
                  </div>
                  <button onClick={() => setShowMediaPicker(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
                </div>
                <div className="overflow-y-auto p-5" style={{ maxHeight: "calc(85vh - 80px)" }}>
                  {mediaItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-slate-500">
                      <p className="font-medium text-slate-700">No media found</p>
                      <p className="mt-1 text-sm">Close this and use “Click or drop image to upload” above, or go to Dashboard → Media to add images first.</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {mediaItems.filter((m) => m.type === "image").map((m) => (
                        <button key={m.id} onClick={() => { setForm((f) => ({ ...f, image: m.url })); setShowMediaPicker(false); }} className="overflow-hidden rounded-xl border border-slate-200 text-left hover:border-brand-400 hover:ring-2 hover:ring-brand-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={m.url} alt={m.name} className="h-32 w-full object-cover bg-slate-100" />
                          <div className="p-2">
                            <p className="truncate text-xs font-medium text-slate-800">{m.name}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
