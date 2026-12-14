"use client";

import { useState } from "react";
import { assessRisk, formatMoney, makeOrderId, makeTrackingCode, initialOrders } from "@/lib/data";
import type { Order, Product } from "@/lib/types";
import { ShoppingBag, CheckCircle2, ShieldAlert, Phone, MapPin, User } from "lucide-react";

const ORDERS_KEY = "smcrm_orders";
const STOCK_KEY = "smcrm_stock";
const MOVES_KEY = "smcrm_stock_movements";

function loadOrders(): Order[] {
  if (typeof window === "undefined") return initialOrders;
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) return initialOrders;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : initialOrders;
  } catch {
    return initialOrders;
  }
}

function saveOrders(orders: Order[]) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export default function OrderForm({
  product,
  sellerId,
}: {
  product: Product;
  sellerId: string;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sellingPrice = product.discountPrice || product.regularPrice;
  const total = sellingPrice * quantity;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError("Please fill in your name, phone number, and delivery address.");
      return;
    }
    setSubmitting(true);

    const existing = loadOrders();
    const sellerOrders = existing.filter((o) => o.sellerId === sellerId);
    const risk = assessRisk({
      customerPhone: phone.trim(),
      customerAddress: address.trim(),
      quantity,
      total,
      previousOrders: sellerOrders,
    });

    const order: Order = {
      id: makeOrderId(),
      sellerId,
      productId: product.id,
      productName: product.name,
      quantity,
      total,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerAddress: address.trim(),
      status: "pending",
      riskLevel: risk.level,
      riskScore: risk.score,
      riskReasons: risk.reasons,
      isSpam: risk.isSpam,
      createdAt: new Date().toISOString().slice(0, 10),
      trackingCode: makeTrackingCode(),
    };

    saveOrders([order, ...existing]);

    // Decrease product stock + log movement
    try {
      const raw = localStorage.getItem(STOCK_KEY);
      const stockMap = raw ? JSON.parse(raw) : {};
      const current = typeof stockMap[product.id] === "number" ? stockMap[product.id] : product.stock;
      stockMap[product.id] = Math.max(0, current - quantity);
      localStorage.setItem(STOCK_KEY, JSON.stringify(stockMap));

      const movesRaw = localStorage.getItem(MOVES_KEY);
      const moves = movesRaw ? JSON.parse(movesRaw) : [];
      moves.unshift({
        id: `mv-${Date.now()}`,
        sellerId,
        productId: product.id,
        productName: product.name,
        type: "out",
        quantity,
        note: `Order ${order.id} (auto stock out)`,
        date: order.createdAt,
        created_at: new Date().toISOString(),
      });
      localStorage.setItem(MOVES_KEY, JSON.stringify(moves));
    } catch {}

    setPlaced(order);
    setSubmitting(false);
  }

  if (placed) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-emerald-900">Order placed!</h3>
            <p className="mt-1 text-sm text-emerald-800">
              Your order <span className="font-semibold">{placed.id}</span> has been received.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-white border border-emerald-100 p-4 text-sm space-y-2">
          <div className="flex justify-between"><span className="text-slate-500">Product</span><span className="font-medium text-slate-900">{placed.productName} x{placed.quantity}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="font-semibold text-slate-900">{formatMoney(placed.total)}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Tracking</span><span className="font-mono text-slate-700">{placed.trackingCode}</span></div>
        </div>

        {placed.isSpam ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
            <div className="text-sm text-amber-900">
              <p className="font-medium">Verification needed</p>
              <p className="mt-1 text-amber-800">Your order is pending verification. The seller will confirm it shortly (they may call you to confirm).</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-emerald-800">The seller will confirm your order soon. Keep your phone nearby.</p>
        )}

        <button
          onClick={() => { setPlaced(null); setName(""); setPhone(""); setAddress(""); setQuantity(1); }}
          className="mt-5 text-sm font-medium text-emerald-800 underline underline-offset-2"
        >
          Place another order
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <ShoppingBag className="h-5 w-5 text-brand-600" />
        <h3 className="text-lg font-semibold text-stone-900">Order this product</h3>
      </div>
      <p className="mt-1 text-sm text-stone-500">Cash on delivery. Fill in your details and we&apos;ll confirm by phone.</p>

      <div className="mt-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700">Your name</label>
          <div className="relative mt-1.5">
            <User className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Phone number</label>
          <div className="relative mt-1.5">
            <Phone className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXX-XXXXXX" className="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Delivery address</label>
          <div className="relative mt-1.5">
            <MapPin className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, road, area, city" rows={3} className="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Quantity</label>
          <div className="mt-1.5 flex items-center gap-3">
            <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50">-</button>
            <span className="w-8 text-center font-semibold text-stone-900">{quantity}</span>
            <button type="button" onClick={() => setQuantity((q) => q + 1)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50">+</button>
          </div>
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>}

      <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-5">
        <div>
          <p className="text-sm text-stone-500">Total</p>
          <p className="text-2xl font-bold text-stone-900">{formatMoney(total)}</p>
        </div>
        <button type="submit" disabled={submitting || product.stock === 0} className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50">
          {product.stock === 0 ? "Out of stock" : submitting ? "Placing order..." : "Place order"}
        </button>
      </div>
      <p className="mt-3 text-xs text-stone-500">By placing an order you agree to be contacted by the seller for confirmation.</p>
    </form>
  );
}
