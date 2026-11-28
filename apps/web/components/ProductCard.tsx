"use client";
import Link from "next/link";
import { ShoppingCart, Star } from "lucide-react";
import { useCart } from "@/lib/cart";

export function ProductCard({ product }: { product: any }) {
  const cart = useCart();
  const v = product.variants?.[0];
  const price = v ? (v.pricePaise / 100).toFixed(2) : "—";
  return (
    <div className="card overflow-hidden group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
      <Link href={`/products/${product.slug}`}>
        <div className="aspect-square bg-gradient-to-br from-slate-100 to-slate-200 relative overflow-hidden">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-6xl font-bold text-brand-600/60">{product.title?.[0] || "P"}</div>
          )}
        </div>
      </Link>
      <div className="p-4">
        <div className="text-xs text-ink-500 mb-1">{product.seller?.storeName || "Seller"}</div>
        <Link href={`/products/${product.slug}`} className="font-semibold text-ink-900 line-clamp-2 hover:text-brand-600">{product.title}</Link>
        <div className="flex items-center gap-1 mt-1 text-amber-500">
          {[1,2,3,4,5].map((i) => <Star key={i} className="w-3 h-3 fill-current" />)}
          <span className="text-ink-500 text-xs ml-1">({product.reviews?.length || 0})</span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="font-bold text-brand-600 text-lg">₹{price}</div>
          <button
            onClick={() => v && cart.add(v.id)}
            className="btn-primary py-1.5 px-3 text-xs"
          ><ShoppingCart className="w-3.5 h-3.5" /> Add</button>
        </div>
      </div>
    </div>
  );
}