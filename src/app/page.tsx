import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Store,
  Truck,
  CreditCard,
  Printer,
  LayoutDashboard,
} from "lucide-react";
import { plans, sellers, formatMoney } from "@/lib/data";

const features = [
  {
    icon: Store,
    title: "Your own website domain",
    desc: "Each seller gets an individual website domain and product catalog, ready to share on Facebook, Instagram, and WhatsApp.",
  },
  {
    icon: ShieldCheck,
    title: "Fraud detection",
    desc: "Risky orders are flagged to a spam queue so you can verify by phone before confirming.",
  },
  {
    icon: Truck,
    title: "Delivery tracking",
    desc: "Track every order from pending to delivered with clear status updates.",
  },
  {
    icon: BarChart3,
    title: "Stock & sales insights",
    desc: "Manage products, monitor stock levels, and see what's selling at a glance.",
  },
  {
    icon: CreditCard,
    title: "Sales-based subscription",
    desc: "Simple plans: a base fee plus a small per-product charge only when you grow past your limit.",
  },
  {
    icon: Printer,
    title: "Label printing",
    desc: "Generate and print delivery labels for confirmed orders in one click.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Sosal<span className="text-brand-600">CRM</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <a href="#demo" className="hover:text-slate-900">Live demo</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex"
            >
              Log in
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Open dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,_#dcebff_0%,_transparent_50%),radial-gradient(ellipse_at_bottom_right,_#e8f7f1_0%,_transparent_45%)]" />
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Built for social media sellers
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl text-balance">
              Turn your social sales into a{" "}
              <span className="text-brand-600">real business</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Every seller gets their own website domain. Manage everything from one CRM dashboard with your own username &mdash; orders, fraud protection, delivery, and billing.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Go to dashboard <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                See a demo store
              </a>
            </div>
            <div className="mt-10 flex items-center gap-8 text-sm text-slate-500">
              <div><span className="font-bold text-slate-900">1</span> CRM for all sellers</div>
              <div><span className="font-bold text-slate-900">Own</span> domain per seller</div>
              <div><span className="font-bold text-slate-900">Username</span> login</div>
            </div>
          </div>

          {/* Hero preview card */}
          <div className="relative">
            <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-card">
              <div className="rounded-xl bg-slate-50 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Seller overview</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">Today&apos;s sales</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                    +18%
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-4">
                  <Stat label="Orders" value="24" />
                  <Stat label="Revenue" value="৳18,400" />
                  <Stat label="Spam blocked" value="3" accent />
                </div>
                <div className="mt-6 space-y-3">
                  <OrderRow name="Karim Ahmed" product="Wireless Earbuds Pro" amount="৳1,450" status="Delivered" statusColor="bg-emerald-100 text-emerald-700" />
                  <OrderRow name="Sadia Rahman" product="Smart Watch Lite" amount="৳2,200" status="Shipped" statusColor="bg-blue-100 text-blue-700" />
                  <OrderRow name="Unknown Buyer" product="Smart Watch Lite x2" amount="৳4,400" status="Spam" statusColor="bg-rose-100 text-rose-700" />
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-card sm:flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Fraud flagged</p>
                <p className="text-xs text-slate-500">Verify before confirming</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Everything you need</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            One platform for your whole social shop
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            From a shareable product page to delivery and billing &mdash; built for how you actually sell.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo stores */}
      <section id="demo" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Live demo</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Each seller gets their own domain</h2>
              <p className="mt-3 text-slate-600">Individual websites for every seller. One shared CRM dashboard where they log in with a username.</p>
            </div>
            <Link href="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700">
              Or open the dashboards <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {sellers.map((s) => (
              <Link
                key={s.id}
                href={`/store/${s.slug}`}
                className="group rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:-translate-y-0.5 hover:shadow-card"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-white font-bold"
                    style={{ backgroundColor: s.avatarColor }}
                  >
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 group-hover:text-brand-700">{s.name}</p>
                    <p className="text-sm text-slate-500">/store/{s.slug}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-lg bg-white border border-slate-200 px-3 py-2">
                  <p className="text-[11px] text-slate-500">Website domain</p>
                  <p className="text-sm font-semibold text-slate-800">{s.domain}</p>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">CRM user: <span className="font-medium text-slate-700">@{s.username}</span></span>
                  <span className="inline-flex items-center gap-1 font-medium text-brand-600">
                    Visit site <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Simple pricing</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Pay a base fee, grow at a fair rate
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Each plan includes a monthly sales limit. Sell more? Just pay a small per-product overage.
          </p>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`relative rounded-2xl border bg-white p-8 shadow-sm ${
                p.id === "growth" ? "border-brand-300 ring-2 ring-brand-100" : "border-slate-200"
              }`}
            >
              {p.id === "growth" && (
                <span className="absolute -top-3 left-8 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                  Most popular
                </span>
              )}
              <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: p.color }}>
                {p.name}
              </p>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-extrabold text-slate-900">{formatMoney(p.monthlyFee)}</span>
                <span className="mb-1 text-slate-500">/month</span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{p.description}</p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li className="flex gap-2"><span className="text-emerald-600">✓</span> Up to <span className="font-semibold">{p.includedUnits.toLocaleString()}</span> sold items included</li>
                <li className="flex gap-2"><span className="text-emerald-600">✓</span> Then <span className="font-semibold">{formatMoney(p.overagePerUnit)}</span> per extra item</li>
                <li className="flex gap-2"><span className="text-emerald-600">✓</span> Own storefront &amp; product pages</li>
                <li className="flex gap-2"><span className="text-emerald-600">✓</span> Fraud detection &amp; spam queue</li>
                <li className="flex gap-2"><span className="text-emerald-600">✓</span> Delivery tracking &amp; label printing</li>
              </ul>
              <Link
                href="/login"
                className={`mt-8 flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold ${
                  p.id === "growth"
                    ? "bg-brand-600 text-white hover:bg-brand-700"
                    : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Get started
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Example: Starter sells 1,120 items &rarr; {formatMoney(480)} + (120 &times; {formatMoney(3)}) = <span className="font-semibold text-slate-700">{formatMoney(840)}</span> that month.
        </p>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="rounded-3xl bg-slate-900 px-8 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight">Ready to run your social shop properly?</h2>
          <p className="mx-auto mt-4 max-w-xl text-slate-300">
            Open the demo dashboard to see how orders, fraud checks, subscriptions, and labels work together.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              <LayoutDashboard className="h-4 w-4" /> Seller dashboard
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <BarChart3 className="h-4 w-4" /> Super admin dashboard
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white text-xs font-bold">S</div>
            <span className="font-semibold text-slate-700">SosalCRM</span>
          </div>
          <p>&copy; 2026 SosalCRM. A platform for social media sellers.</p>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl bg-white p-4 border border-slate-200">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${accent ? "text-rose-600" : "text-slate-900"}`}>{value}</p>
    </div>
  );
}

function OrderRow({
  name,
  product,
  amount,
  status,
  statusColor,
}: {
  name: string;
  product: string;
  amount: string;
  status: string;
  statusColor: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-white border border-slate-200 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">{name}</p>
        <p className="truncate text-xs text-slate-500">{product}</p>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-slate-700">{amount}</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor}`}>{status}</span>
      </div>
    </div>
  );
}
