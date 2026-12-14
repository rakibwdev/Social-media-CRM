"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { Plus, Trash2, Shield, UserCog } from "lucide-react";

type Role = "owner" | "staff" | "employee";
type Member = { id: string; name: string; email: string; username: string; password?: string; role: Role; status: "active" | "inactive"; created_at: string; };

function keyFor(sellerId: string) { return `smcrm_team_${sellerId}`; }

const roleLabels: Record<Role, string> = { owner: "Owner", staff: "Staff", employee: "Employee" };
const roleDesc: Record<Role, string> = {
  owner: "Full access to all settings, team, billing, and site.",
  staff: "Can manage orders, products, media, and day-to-day operations.",
  employee: "Limited access for assigned tasks (e.g. order handling/support).",
};

export default function TeamPage() {
  const { seller } = useSellerSession();
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({ name: "", email: "", username: "", password: "", role: "employee" as Role });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(keyFor(seller.id));
    if (raw) {
      try { setMembers(JSON.parse(raw)); return; } catch {}
    }
    setMembers([{
      id: "m-owner",
      name: seller.name,
      email: seller.email,
      username: seller.username,
      role: "owner",
      status: "active",
      created_at: seller.joinedAt,
    }]);
  }, [seller.id, seller.name, seller.email, seller.username, seller.joinedAt]);

  function persist(next: Member[]) {
    setMembers(next);
    localStorage.setItem(keyFor(seller.id), JSON.stringify(next));
  }

  function addMember(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const username = form.username.trim().toLowerCase();
    const password = form.password.trim();
    if (!name) return setError("Name is required.");
    if (!email || !email.includes("@")) return setError("Valid email is required.");
    if (!username) return setError("Username is required.");
    if (!password || password.length < 6) return setError("Password must be at least 6 characters.");
    if (members.some((m) => m.email === email || m.username === username)) return setError("Email or username already exists.");
    persist([{ id: `m-${Date.now()}`, name, email, username, password, role: form.role, status: "active", created_at: new Date().toISOString().slice(0, 10) }, ...members]);
    setForm({ name: "", email: "", username: "", password: "", role: "employee" });
  }

  function updateRole(id: string, role: Role) {
    persist(members.map((m) => m.id === id ? { ...m, role } : m));
  }
  function toggleStatus(id: string) {
    persist(members.map((m) => m.id === id ? { ...m, status: m.status === "active" ? "inactive" : "active" } : m));
  }
  function removeMember(id: string) {
    const target = members.find((m) => m.id === id);
    if (target?.role === "owner") return;
    persist(members.filter((m) => m.id !== id));
  }

  return (
    <DashboardShell title="Team & Roles" subtitle="Add users for your site and assign roles (owner, staff, employee).">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-brand-600" />
            <h2 className="font-semibold text-slate-900">Add team member</h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">When hiring an employee, create their account and select a role.</p>
          <form onSubmit={addMember} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Full name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Employee name" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Email</label>
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Username</label>
              <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="username" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Set password" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500">
                <option value="employee">Employee</option>
                <option value="staff">Staff</option>
                <option value="owner">Owner</option>
              </select>
              <p className="mt-2 text-xs text-slate-500">{roleDesc[form.role]}</p>
            </div>
            {error && <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Add user
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">Site users</h2>
              <p className="text-sm text-slate-500">Manage access for your team. Roles are site-scoped (site_memberships).</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3 font-semibold">User</th>
                    <th className="px-6 py-3 font-semibold">Username</th>
                    <th className="px-6 py-3 font-semibold">Role</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900">{m.name}</p>
                        <p className="text-xs text-slate-500">{m.email}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">@{m.username}</td>
                      <td className="px-6 py-4">
                        <select value={m.role} onChange={(e) => updateRole(m.id, e.target.value as Role)} disabled={m.role === "owner"} className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm disabled:bg-slate-50">
                          <option value="owner">Owner</option>
                          <option value="staff">Staff</option>
                          <option value="employee">Employee</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <button onClick={() => toggleStatus(m.id)} disabled={m.role === "owner"} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"} disabled:opacity-70`}>
                          {m.status}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        {m.role !== "owner" ? (
                          <button onClick={() => removeMember(m.id)} className="inline-flex items-center rounded-lg border border-slate-200 px-2 py-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : <span className="text-xs text-slate-400">Primary owner</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-brand-600" /><h3 className="font-semibold text-slate-900">Role guide</h3></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {(["owner", "staff", "employee"] as Role[]).map((r) => (
                <div key={r} className="rounded-xl border border-slate-200 p-4">
                  <p className="font-medium text-slate-900">{roleLabels[r]}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{roleDesc[r]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
