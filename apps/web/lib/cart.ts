"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api";

export interface CartItem { id: string; variantId: string; qty: number; variant?: any; }

interface CartState {
  sessionId: string;
  cartId: string | null;
  items: CartItem[];
  count: number;
  setCart: (cart: any) => void;
  refresh: () => Promise<void>;
  add: (variantId: string, qty?: number) => Promise<void>;
  update: (itemId: string, qty: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
}

function newSession() { return "sess_" + Math.random().toString(36).slice(2) + Date.now().toString(36); }

export const useCart = create<CartState>()(persist((set, get) => ({
  sessionId: typeof window !== "undefined" ? (localStorage.getItem("ms_sid") || newSession()) : newSession(),
  cartId: null,
  items: [],
  count: 0,
  setCart(cart) {
    if (!cart) { set({ items: [], count: 0, cartId: null }); return; }
    const items = cart.items || [];
    set({ cartId: cart.id, items, count: items.reduce((a: number, i: any) => a + i.qty, 0) });
  },
  async refresh() {
    try {
      const sid = get().sessionId;
      localStorage.setItem("ms_sid", sid);
      const cart = await api<any>(`/cart`, { headers: { "x-session-id": sid } });
      get().setCart(cart);
    } catch { /* ignore */ }
  },
  async add(variantId, qty = 1) {
    const sid = get().sessionId;
    localStorage.setItem("ms_sid", sid);
    const res = await api<any>(`/cart/items`, { method: "POST", body: JSON.stringify({ variantId, qty }), headers: { "x-session-id": sid } });
    await get().refresh();
  },
  async update(itemId, qty) {
    await api(`/cart/items/${itemId}`, { method: "PATCH", body: JSON.stringify({ qty }) });
    await get().refresh();
  },
  async remove(itemId) {
    await api(`/cart/items/${itemId}`, { method: "DELETE" });
    await get().refresh();
  },
  async clear() {
    const sid = get().sessionId;
    await api(`/cart`, { method: "DELETE", headers: { "x-session-id": sid } });
    await get().refresh();
  }
}), { name: "ms_cart", partialize: (s) => ({ sessionId: s.sessionId }) }));

export function useCartCount() {
  return useCart((s) => s.count);
}