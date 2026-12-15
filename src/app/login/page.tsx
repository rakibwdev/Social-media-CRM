"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Store, Shield, ArrowRight, User, Lock } from "lucide-react";
import { getStoredSellerByUsername, loadAllSellers, sellers } from "@/lib/data";
import { backendLogin } from "@/lib/api";
import { setApiToken, syncBackendBusinesses } from "@/lib/businessSync";

type TeamMember = { username: string; password?: string; role: string; status: string; };

function findTeamMember(username: string, password: string) {
  for (const s of loadAllSellers()) {
    try {
      const raw = localStorage.getItem(`smcrm_team_${s.id}`);
      const list: TeamMember[] = raw ? JSON.parse(raw) : [];
      const m = list.find((x) => x.username?.toLowerCase() === username.toLowerCase() && x.status === "active");
      if (m) {
        // demo: if password was set, require it; if not set (older records), allow
        if (m.password && m.password !== password) return { seller: s, member: m, badPassword: true };
        return { seller: s, member: m, badPassword: false };
      }
    } catch {}
  }
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<"seller" | "admin">("seller");
  const [username, setUsername] = useState("rafi");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [knownUsernames, setKnownUsernames] = useState<string[]>(["rafi", "nila", "homebd"]);

  useEffect(() => {
    try {
      setKnownUsernames(loadAllSellers().map((s) => s.username));
    } catch {}
  }, []);

  function afterLoginPath(fallback: string) {
    try {
      const next = sessionStorage.getItem("smcrm_after_login");
      if (next) {
        sessionStorage.removeItem("smcrm_after_login");
        return next;
      }
    } catch {}
    return fallback;
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (role === "admin") {
      // If these are real backend superuser credentials, store the API
      // token so payment verification (Admin → Subscriptions) works.
      try {
        const { token, user } = await backendLogin(username.trim(), password);
        if (user.is_superuser) setApiToken(token);
      } catch {}
      localStorage.setItem("smcrm_role", "admin");
      localStorage.setItem("smcrm_sellerId", sellers[0].id);
      router.push("/admin");
      return;
    }

    const seller = getStoredSellerByUsername(username.trim());
    if (seller) {
      // Sellers created by the super admin have a password set — enforce it.
      // Seed/demo sellers have none, so any password still works for them.
      if (seller.password && seller.password !== password) {
        setError("Wrong password.");
        return;
      }
      // Best effort: prime the backend token so plans/payments work too.
      try {
        const { token } = await backendLogin(seller.email, password);
        setApiToken(token);
      } catch {}
      localStorage.setItem("smcrm_role", "seller");
      localStorage.setItem("smcrm_sellerId", seller.id);
      localStorage.setItem("smcrm_userRole", "owner");
      router.push(afterLoginPath("/dashboard"));
      return;
    }

    const teamHit = findTeamMember(username.trim(), password);
    if (teamHit) {
      if (teamHit.badPassword) {
        setError("Wrong password.");
        return;
      }
      localStorage.setItem("smcrm_role", "seller");
      localStorage.setItem("smcrm_sellerId", teamHit.seller.id);
      localStorage.setItem("smcrm_userRole", teamHit.member.role);
      router.push(afterLoginPath("/dashboard"));
      return;
    }

    // Not found in this browser — try the backend (server accounts work
    // from any browser/origin, unlike browser-only demo sellers).
    setBusy(true);
    try {
      const identifier = username.trim();
      const { token } = await backendLogin(identifier, password);
      setApiToken(token);
      // Sync ALL of the user's businesses into this browser's switcher list.
      const synced = await syncBackendBusinesses(token).catch(() => loadAllSellers());
      const firstBackend = synced.find((s) => s.backendSiteId);
      if (!firstBackend) {
        // Registered account with no business yet — send to onboarding.
        router.push(afterLoginPath("/dashboard/business"));
        return;
      }
      localStorage.setItem("smcrm_role", "seller");
      localStorage.setItem("smcrm_sellerId", firstBackend.id);
      localStorage.setItem("smcrm_userRole", "owner");
      router.push(afterLoginPath("/dashboard"));
      return;
    } catch {
      setError(
        "Username not found here, or wrong password on the server. If this seller was created before server accounts existed, open Admin → Sellers → Edit → Save to migrate it to the server, then log in again. Also use the same address/browser where you created it (localhost:3000, not 127.0.0.1)."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">S</div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Sosal<span className="text-brand-600">CRM</span>
            </span>
          </Link>
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">Back to home</Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center">
            <p className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-100">
              One CRM for all sellers
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Log in to SosalCRM</h1>
            <p className="mt-2 text-slate-600">Each seller gets their own website domain. Everyone manages their business from this one CRM.</p>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { setRole("seller"); setUsername("rafi"); setError(null); }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  role === "seller"
                    ? "border-brand-300 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Store className="h-4 w-4" /> Seller
              </button>
              <button
                type="button"
                onClick={() => { setRole("admin"); setUsername("admin"); setError(null); }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  role === "admin"
                    ? "border-brand-300 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Shield className="h-4 w-4" /> Super Admin
              </button>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Username</label>
                <div className="relative mt-1.5">
                  <User className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={role === "admin" ? "admin" : "your username"}
                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    autoComplete="username"
                  />
                </div>
                {role === "seller" && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Seller usernames in this browser:{" "}
                    {knownUsernames.map((u, i) => (
                      <span key={u}>
                        {i > 0 ? ", " : ""}
                        <button type="button" className="font-medium text-brand-600" onClick={() => setUsername(u)}>{u}</button>
                      </span>
                    ))}
                    {" "}— sellers with a server account can also log in here from any browser.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {error && <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {busy ? "Logging in..." : "Log in to CRM"} <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              New to SosalCRM?{" "}
              <Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
            </p>
            <p className="mt-2 text-center text-xs text-slate-500">
              Demo sellers accept any password. Sellers added by the super admin use the password set for them. Each seller uses their own username to access the same CRM.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
