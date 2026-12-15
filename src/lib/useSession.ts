"use client";

import { useEffect, useState } from "react";
import { loadAllSellers, sellers as seedSellers, demoSellerId } from "./data";
import { syncBackendBusinesses } from "./businessSync";
import type { Seller } from "./types";

export function useSellerSession() {
  const [allSellers, setAllSellers] = useState<Seller[]>(seedSellers);
  const [sellerId, setSellerId] = useState<string>(demoSellerId);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loaded = loadAllSellers();
    setAllSellers(loaded);
    const stored = localStorage.getItem("smcrm_sellerId");
    if (stored && loaded.find((s) => s.id === stored)) {
      setSellerId(stored);
    }
    setReady(true);

    // Logged in with a backend account: sync its businesses (sites) into
    // the local seller list so the business switcher shows all of them.
    const token = localStorage.getItem("smcrm_api_token");
    if (token) {
      syncBackendBusinesses(token)
        .then((list) => setAllSellers(list))
        .catch(() => {});
    }
  }, []);

  const seller: Seller = allSellers.find((s) => s.id === sellerId) || allSellers[0] || seedSellers[0];

  function switchSeller(id: string) {
    localStorage.setItem("smcrm_sellerId", id);
    localStorage.setItem("smcrm_role", "seller");
    setSellerId(id);
  }

  return { seller, sellerId: seller.id, switchSeller, ready, allSellers };
}
