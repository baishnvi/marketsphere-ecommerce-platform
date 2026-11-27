"use client";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart";

export function ProductCard({ product }: { product: any }) {
  const cart = useCart();
  const v = product.variants?.[0];
  const price = v ? (v.pricePaise / 100).toFixed(2) : "—";
  return (
    <div className="card overflow-hidden group hover:shadow-lg transition">
      <Link href={`/products/${product.slug}`}>
        <div className="aspect-square bg-gradient-to-br from-brand-100 via-indigo-100 to-slate-200 flex items-center justify-center relative overflow-hidden">
          <span className="text-6xl drop-shadow">{product.title?.[0] || "P"}</span>
          <span className="absolute bottom-2 right-2 text-2xl">🛍️</span>
        </div>
      </Link>
      <div className="p-4">
        <div className="text-xs text-ink-500 mb-1">{product.seller?.storeName || "Seller"}</div>
        <Link href={`/products/${product.slug}`} className="font-semibold text-ink-900 line-clamp-2 hover:text-brand-600">{product.title}</Link>
        <div className="mt-2 flex items-center justify-between">
          <div className="font-bold text-brand-600">₹{price}</div>
          <button
            onClick={() => v && cart.add(v.id)}
            className="btn-primary py-1.5 px-3 text-xs"
          ><ShoppingCart className="w-3.5 h-3.5" /> Add</button>
        </div>
      </div>
    </div>
  );
}