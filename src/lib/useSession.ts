"use client";

import { useEffect, useState } from "react";
import { sellers, demoSellerId } from "./data";
import type { Seller } from "./types";

export function useSellerSession() {
  const [sellerId, setSellerId] = useState<string>(demoSellerId);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("smcrm_sellerId");
    if (stored && sellers.find((s) => s.id === stored)) {
      setSellerId(stored);
    }
    setReady(true);
  }, []);

  const seller: Seller = sellers.find((s) => s.id === sellerId) || sellers[0];

  function switchSeller(id: string) {
    localStorage.setItem("smcrm_sellerId", id);
    localStorage.setItem("smcrm_role", "seller");
    setSellerId(id);
  }

  return { seller, sellerId: seller.id, switchSeller, ready, allSellers: sellers };
}
