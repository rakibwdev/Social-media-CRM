"use client";

import { backendDomains, backendMe, backendMySites, type BackendSite } from "./api";
import { loadAllSellers, upsertSeller } from "./data";
import type { Seller } from "./types";

function usernameFromEmail(email: string) {
  return email.split("@")[0].replace(/[^a-zA-Z0-9_.-]/g, "").toLowerCase() || "seller";
}

/**
 * Fetch the logged-in user's businesses (backend sites) and upsert each one
 * as a local Seller record (id `s-<siteId>`), so the existing dashboard
 * switcher and per-business demo data (products/orders keyed by seller id)
 * work per business. Returns the merged seller list.
 */
export async function syncBackendBusinesses(token: string): Promise<Seller[]> {
  const [me, sites] = await Promise.all([backendMe(token), backendMySites(token)]);

  for (const site of sites as BackendSite[]) {
    const existing = loadAllSellers().find((s) => s.backendSiteId === site.id);

    let domain = existing?.domain;
    if (!existing) {
      try {
        const domains = await backendDomains(token, site.id);
        domain =
          domains.find((d: any) => d.is_primary)?.hostname || domains[0]?.hostname || undefined;
      } catch {
        domain = undefined;
      }
    }

    const record: Seller = {
      id: existing?.id || `s-${site.id}`,
      name: site.name,
      slug: site.slug,
      username: existing?.username || me.username || usernameFromEmail(me.email),
      email: site.email || me.email,
      phone: site.phone || existing?.phone || "",
      domain: domain || `${site.slug}.com`,
      planId: existing?.planId || "starter",
      joinedAt: (site.created_at || "").slice(0, 10) || existing?.joinedAt || new Date().toISOString().slice(0, 10),
      avatarColor: existing?.avatarColor || "#2f7df6",
      ...(existing?.password ? { password: existing.password } : {}),
      backendUserId: me.id,
      backendSiteId: site.id,
    };
    upsertSeller(record);
  }

  return loadAllSellers();
}

export function getApiToken(): string | null {
  try {
    return localStorage.getItem("smcrm_api_token");
  } catch {
    return null;
  }
}

export function setApiToken(token: string) {
  localStorage.setItem("smcrm_api_token", token);
}
