"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { formatMoney } from "@/lib/data";
import { Truck, Save, Package } from "lucide-react";

type Integration = {
  provider: string;
  apiKey: string;
  merchantId: string;
  status: "active" | "inactive";
};

type Shipment = {
  id: string;
  orderId: string;
  provider: string;
  tracking_number: string;
  status: string;
  provider_reference: string;
  created_at: string;
};

function keyInt(s: string) { return `smcrm_courier_int_${s}`; }
function keyShip(s: string) { return `smcrm_shipments_${s}`; }

export default function CourierPage() {
  const { seller } = useSellerSession();
  const { orders, ready } = useOrders();
  const [integration, setIntegration] = useState<Integration>({ provider: "steadfast", apiKey: "", merchantId: "", status: "active" });
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(keyInt(seller.id));
      if (raw) setIntegration(JSON.parse(raw));
      const sraw = localStorage.getItem(keyShip(seller.id));
      if (sraw) setShipments(JSON.parse(sraw));
    } catch {}
  }, [seller.id]);

  function saveIntegration() {
    localStorage.setItem(keyInt(seller.id), JSON.stringify(integration));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function createShipment(orderId: string) {
    const exists = shipments.find((s) => s.orderId === orderId);
    if (exists) return;
    const shipment: Shipment = {
      id: `sh-${Date.now()}`,
      orderId,
      provider: integration.provider,
      tracking_number: `${integration.provider.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`,
      status: "created",
      provider_reference: `LOCAL-${Date.now()}`,
      created_at: new Date().toISOString().slice(0, 10),
    };
    const next = [shipment, ...shipments];
    setShipments(next);
    localStorage.setItem(keyShip(seller.id), JSON.stringify(next));
  }

  const myOrders = orders.filter((o) => o.sellerId === seller.id && o.status !== "cancelled");

  return (
    <DashboardShell title="Courier" subtitle="Configure courier credentials and create shipment requests for orders.">
      {!ready ? null : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-brand-600" />
                <h2 className="font-semibold text-slate-900">Courier integration</h2>
              </div>
              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Provider</label>
                  <select value={integration.provider} onChange={(e) => setIntegration({ ...integration, provider: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm">
                    <option value="steadfast">Steadfast</option>
                    <option value="pathao">Pathao</option>
                    <option value="redx">RedX</option>
                    <option value="paperfly">Paperfly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">API key / credentials ref</label>
                  <input value={integration.apiKey} onChange={(e) => setIntegration({ ...integration, apiKey: e.target.value })} placeholder="API key (stored as secret ref in prod)" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Merchant / Store ID</label>
                  <input value={integration.merchantId} onChange={(e) => setIntegration({ ...integration, merchantId: e.target.value })} placeholder="Merchant ID" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Status</label>
                  <select value={integration.status} onChange={(e) => setIntegration({ ...integration, status: e.target.value as "active" | "inactive" })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <button onClick={saveIntegration} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700">
                  <Save className="h-4 w-4" /> {saved ? "Saved" : "Save settings"}
                </button>
                <p className="text-xs text-slate-500">Demo saves locally. In production credentials are stored as a secret reference (credentials_secret_ref).</p>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="border-b border-slate-100 px-6 py-4">
                  <h2 className="font-semibold text-slate-900">Create shipment request</h2>
                  <p className="text-sm text-slate-500">Select an order to create a shipment (stores tracking/status response).</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3 font-semibold">Order</th>
                        <th className="px-5 py-3 font-semibold">Customer</th>
                        <th className="px-5 py-3 font-semibold">Total</th>
                        <th className="px-5 py-3 font-semibold">Shipment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myOrders.map((o) => {
                        const sh = shipments.find((s) => s.orderId === o.id);
                        return (
                          <tr key={o.id}>
                            <td className="px-5 py-4">
                              <p className="font-medium text-slate-900">{o.id}</p>
                              <p className="text-xs text-slate-500">{o.status}</p>
                            </td>
                            <td className="px-5 py-4 text-slate-700">{o.customerName}<div className="text-xs text-slate-500">{o.customerPhone}</div></td>
                            <td className="px-5 py-4 font-medium text-slate-900">{formatMoney(o.total)}</td>
                            <td className="px-5 py-4">
                              {sh ? (
                                <div>
                                  <p className="font-mono text-xs text-slate-800">{sh.tracking_number}</p>
                                  <p className="text-xs text-emerald-700 capitalize">{sh.status} · {sh.provider}</p>
                                </div>
                              ) : (
                                <button onClick={() => createShipment(o.id)} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                                  <Package className="h-3.5 w-3.5" /> Create shipment
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {myOrders.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">No orders available.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">Shipments (stored)</h3>
                <div className="mt-3 space-y-2 text-sm">
                  {shipments.length === 0 && <p className="text-slate-500">No shipments created yet.</p>}
                  {shipments.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{s.orderId} <span className="text-slate-400">·</span> <span className="font-mono text-xs">{s.tracking_number}</span></p>
                        <p className="text-xs text-slate-500">{s.provider} · ref {s.provider_reference}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 capitalize">{s.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
