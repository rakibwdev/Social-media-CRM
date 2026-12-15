// Minimal client for the Django backend API (seller accounts).
// The dashboard still runs in demo mode locally; these calls make seller
// accounts real on the server (PostgreSQL) so they can log in from any
// browser, not just the one that created them.

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface BackendUser {
  id: number;
  username?: string | null;
  email: string;
  name: string;
  status: string;
  is_superuser: boolean;
}

export interface BackendSite {
  id: number;
  name: string;
  slug: string;
  business_type?: string;
  email?: string;
  phone?: string;
  address?: string;
  description?: string;
  logo_url?: string | null;
  status: string;
  created_at?: string;
}

export interface BackendPlan {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_minor: number;
  price: number;
  billing_duration_days: number;
  features: string[];
  business_limit: number | null;
}

export interface BackendPayment {
  id: number;
  plan: number;
  plan_name: string;
  provider: string;
  sender_phone: string;
  transaction_id: string;
  amount_minor: number;
  status: string;
  subscription_status?: string | null;
  created_at: string;
}

export interface SubscriptionMe {
  subscription: {
    id: number;
    status: string;
    started_at: string | null;
    expires_at: string | null;
    plan: BackendPlan;
  } | null;
  payment_status: string | null;
  latest_payment: BackendPayment | null;
  business_limit: number | null;
  businesses_used: number;
  can_create_business: boolean;
  user: BackendUser;
}

async function apiFetch(path: string, init?: RequestInit & { token?: string }): Promise<any> {
  const { token, ...rest } = init || {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Token ${token}` } : {}),
        ...(rest.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail =
        data?.detail ||
        (typeof data === "object"
          ? Object.entries(data)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : String(v)}`)
              .join("; ")
          : "") ||
        `Request failed (${res.status})`;
      throw new ApiError(detail, res.status);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function backendRegister(input: {
  username: string;
  email: string;
  name: string;
  password: string;
}): Promise<BackendUser> {
  return apiFetch("/auth/register/", { method: "POST", body: JSON.stringify(input) });
}

export async function backendLogin(
  identifier: string,
  password: string
): Promise<{ token: string; user: BackendUser }> {
  return apiFetch("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ login: identifier, username: identifier, email: identifier, password }),
  });
}

export async function backendMySites(token: string): Promise<BackendSite[]> {
  return apiFetch("/sites/", { token });
}

export async function backendPatchMe(
  token: string,
  patch: { username?: string; email?: string; name?: string; password?: string }
): Promise<BackendUser> {
  return apiFetch("/auth/me/", { method: "PATCH", token, body: JSON.stringify(patch) });
}

export async function backendPatchSite(
  token: string,
  siteId: number,
  patch: { name?: string; slug?: string; status?: string }
): Promise<BackendSite> {
  return apiFetch(`/sites/${siteId}/`, { method: "PATCH", token, body: JSON.stringify(patch) });
}

/**
 * Create a full backend seller account: user + login + storefront site
 * (+ primary domain, best effort). Recovers gracefully if the user/site
 * already exists on the server (e.g. retrying after a partial failure).
 */
export async function provisionBackendSeller(input: {
  username: string;
  email: string;
  name: string;
  password: string;
  slug: string;
  domain: string;
}): Promise<{ backendUserId: number; backendSiteId: number }> {
  let user: BackendUser;
  try {
    user = await backendRegister({
      username: input.username,
      email: input.email,
      name: input.name,
      password: input.password,
    });
  } catch (e) {
    // Already registered (partial earlier attempt)? Fall through to login.
    if (!(e instanceof ApiError)) throw e;
    user = (await backendLogin(input.email, input.password)).user;
  }

  const { token } = await backendLogin(input.email, input.password);

  // Reuse an existing site with this slug if present, else create it.
  let site: BackendSite | undefined;
  try {
    const sites = await backendMySites(token);
    site = sites.find((s: BackendSite) => s.slug === input.slug) || sites[0];
  } catch {
    site = undefined;
  }
  if (!site) {
    site = await apiFetch("/sites/", {
      method: "POST",
      token,
      body: JSON.stringify({ name: input.name, slug: input.slug, status: "active" }),
    });
  }

  const siteId: number = site!.id;

  // Primary domain — best effort only.
  try {
    await apiFetch("/domains/", {
      method: "POST",
      token,
      body: JSON.stringify({ site: siteId, hostname: input.domain, is_primary: true }),
    });
  } catch {
    /* domain may already exist — site creation still counts as success */
  }

  return { backendUserId: user.id, backendSiteId: siteId };
}

// --- Registration / plans / payments / businesses ---

export async function backendMe(token: string): Promise<BackendUser> {
  return apiFetch("/auth/me/", { token });
}

export async function fetchPlans(): Promise<BackendPlan[]> {
  return apiFetch("/plans/");
}

export async function fetchMySubscription(token: string): Promise<SubscriptionMe> {
  return apiFetch("/subscriptions/me/", { token });
}

export async function createPayment(
  token: string,
  input: { plan_id: number; provider: string; sender_phone: string; transaction_id: string; amount_minor: number }
): Promise<BackendPayment> {
  return apiFetch("/payments/", { method: "POST", token, body: JSON.stringify(input) });
}

export async function listPayments(token: string, statusFilter?: string): Promise<BackendPayment[]> {
  return apiFetch(`/payments/${statusFilter ? `?status=${statusFilter}` : ""}`, { token });
}

export async function verifyPayment(token: string, id: number, adminNote?: string): Promise<BackendPayment> {
  return apiFetch(`/payments/${id}/verify/`, {
    method: "POST",
    token,
    body: JSON.stringify({ admin_note: adminNote || "" }),
  });
}

export async function rejectPayment(token: string, id: number, adminNote?: string): Promise<BackendPayment> {
  return apiFetch(`/payments/${id}/reject/`, {
    method: "POST",
    token,
    body: JSON.stringify({ admin_note: adminNote || "" }),
  });
}

export async function backendDomains(token: string, siteId: number): Promise<any[]> {
  return apiFetch(`/domains/?site_id=${siteId}`, { token });
}

async function apiFormFetch(path: string, token: string, method: string, form: FormData): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: { Authorization: `Token ${token}` },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail =
        data?.detail ||
        (typeof data === "object"
          ? Object.entries(data)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : String(v)}`)
              .join("; ")
          : "") ||
        `Request failed (${res.status})`;
      throw new ApiError(detail, res.status);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function createBusiness(token: string, form: FormData): Promise<BackendSite> {
  return apiFormFetch("/sites/", token, "POST", form);
}

export async function updateBusiness(token: string, siteId: number, form: FormData): Promise<BackendSite> {
  return apiFormFetch(`/sites/${siteId}/`, token, "PATCH", form);
}
