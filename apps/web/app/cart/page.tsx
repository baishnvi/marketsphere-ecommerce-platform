"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { Trash2 } from "lucide-react";

export default function CartPage() {
  const cart = useCart();
  useEffect(() => { cart.refresh(); }, []);
  const total = cart.items.reduce((a, i) => a + (i.variant?.pricePaise || 0) * i.qty, 0);
  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">Your cart</h1>
      {cart.items.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-ink-500 mb-4">Your cart is empty.</p>
          <Link href="/products" className="btn-primary">Start shopping</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            {cart.items.map((i) => (
              <div key={i.id} className="card p-4 flex gap-4 items-center">
                <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center text-2xl">🛍️</div>
                <div className="flex-1">
                  <div className="font-semibold">{i.variant?.product?.title || "Product"}</div>
                  <div className="text-sm text-ink-500">₹{((i.variant?.pricePaise || 0) / 100).toFixed(2)} each</div>
                </div>
                <input type="number" min={1} value={i.qty} onChange={(e) => cart.update(i.id, Math.max(1, Number(e.target.value)))} className="input w-16" />
                <div className="font-bold w-20 text-right">₹{(((i.variant?.pricePaise || 0) * i.qty) / 100).toFixed(2)}</div>
                <button onClick={() => cart.remove(i.id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
          <div className="card p-6 h-fit">
            <div className="font-bold text-lg mb-4">Order summary</div>
            <div className="flex justify-between text-sm mb-2"><span>Subtotal</span><span>₹{(total / 100).toFixed(2)}</span></div>
            <div className="flex justify-between text-sm mb-2"><span>Shipping</span><span>Free</span></div>
            <div className="border-t border-slate-100 my-3" />
            <div className="flex justify-between font-bold text-lg mb-4"><span>Total</span><span>₹{(total / 100).toFixed(2)}</span></div>
            <Link href="/checkout" className="btn-primary w-full justify-center">Checkout</Link>
          </div>
        </div>
      )}
    </div>
  );
}