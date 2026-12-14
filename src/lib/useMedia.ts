"use client";
import { useEffect, useState } from "react";

export type MediaItem = { id: string; siteId: string; url: string; type: "image" | "video"; name: string; created_at: string; };
const KEY = "smcrm_media";

function load(): MediaItem[] {
  if (typeof window === "undefined") return [];
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(raw) ? raw : []; } catch { return []; }
}
function save(items: MediaItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); }
  catch (e) { throw new Error("Storage quota exceeded"); }
}

export function useMedia(siteId: string) {
  const [items, setItems] = useState<MediaItem[]>([]);
  useEffect(() => { setItems(load()); }, []);
  const mine = items.filter((m) => m.siteId === siteId);
  function add(item: Omit<MediaItem, "id" | "created_at" | "siteId">) {
    const next: MediaItem = { ...item, id: `m-${Date.now()}`, siteId, created_at: new Date().toISOString().slice(0, 10) };
    const all = [next, ...items]; setItems(all); save(all); return next;
  }
  function remove(id: string) { const all = items.filter((m) => m.id !== id); setItems(all); save(all); }
  return { items: mine, all: items, add, remove };
}
