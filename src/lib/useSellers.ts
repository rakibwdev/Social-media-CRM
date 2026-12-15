"use client";

import { useCallback, useEffect, useState } from "react";
import { loadAllSellers, saveAllSellers, sellers as seedSellers } from "./data";
import type { Seller } from "./types";

const AVATAR_COLORS = ["#2f7df6", "#e05a7a", "#0f9f6e", "#7c5cff", "#f59e0b", "#06b6d4", "#ef4444"];

export function useSellers() {
  const [sellerList, setSellerList] = useState<Seller[]>(seedSellers);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSellerList(loadAllSellers());
    setReady(true);
  }, []);

  const persist = useCallback((next: Seller[]) => {
    setSellerList(next);
    saveAllSellers(next);
    return next;
  }, []);

  const addSeller = useCallback(
    (input: Omit<Seller, "id" | "joinedAt" | "avatarColor"> & Partial<Pick<Seller, "avatarColor">>): Seller => {
      const seller: Seller = {
        ...input,
        id: `s-${Date.now()}`,
        joinedAt: new Date().toISOString().slice(0, 10),
        avatarColor: input.avatarColor || AVATAR_COLORS[input.username.length % AVATAR_COLORS.length],
      };
      persist([...loadAllSellers(), seller]);
      return seller;
    },
    [persist]
  );

  const updateSeller = useCallback(
    (id: string, patch: Partial<Seller>): Seller | undefined => {
      const current = loadAllSellers();
      const existing = current.find((s) => s.id === id);
      if (!existing) return undefined;
      const updated: Seller = { ...existing, ...patch, id: existing.id };
      persist(current.map((s) => (s.id === id ? updated : s)));
      return updated;
    },
    [persist]
  );

  return { sellers: sellerList, ready, addSeller, updateSeller };
}
