"use client";

import { useEffect, useState, useCallback } from "react";
import { initialOrders } from "./data";
import type { Order, OrderStatus } from "./types";

const KEY = "smcrm_orders";

function load(): Order[] {
  if (typeof window === "undefined") return initialOrders;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialOrders;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Order[];
    return initialOrders;
  } catch {
    return initialOrders;
  }
}

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrders(load());
    setReady(true);
  }, []);

  const persist = useCallback((next: Order[]) => {
    setOrders(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const updateOrder = useCallback((id: string, patch: Partial<Order>) => {
    setOrders((prev) => {
      const next = prev.map((o) => (o.id === id ? { ...o, ...patch } : o));
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const addOrder = useCallback((order: Order) => {
    setOrders((prev) => {
      const next = [order, ...prev];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const markConfirmed = useCallback((id: string) => {
    updateOrder(id, { status: "confirmed", isSpam: false });
  }, [updateOrder]);

  const markCancelled = useCallback((id: string) => {
    updateOrder(id, { status: "cancelled", isSpam: false });
  }, [updateOrder]);

  const setStatus = useCallback((id: string, status: OrderStatus) => {
    updateOrder(id, { status });
  }, [updateOrder]);

  const reset = useCallback(() => {
    persist(initialOrders);
  }, [persist]);

  return { orders, ready, updateOrder, addOrder, markConfirmed, markCancelled, setStatus, reset };
}
