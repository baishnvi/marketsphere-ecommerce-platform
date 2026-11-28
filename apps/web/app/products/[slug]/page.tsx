"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { Star, ShoppingCart, Truck } from "lucide-react";
import { useState } from "react";

export default function ProductDetail() {
  const params = useParams();
  const slug = params.slug as string;
  const { data: product, isLoading } = useQuery({ queryKey: ["product", slug], queryFn: () => api<any>(`/products/${slug}`) });
  const cart = useCart();
  const [qty, setQty] = useState(1);
  if (isLoading) return <div className="container py-12">Loading…</div>;
  if (!product) return <div className="container py-12">Not found.</div>;
  const v = product.variants?.[0];
  return (
    <div className="container py-8 grid md:grid-cols-2 gap-10">
      <div className="card aspect-square overflow-hidden bg-slate-100">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageUrl} alt={product.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-9xl font-bold text-brand-600/70 bg-gradient-to-br from-brand-100 via-indigo-100 to-slate-200">{product.title?.[0] || "P"}</div>
        )}
      </div>
      <div>
        <div className="text-sm text-ink-500 mb-1">{product.seller?.storeName}</div>
        <h1 className="text-3xl font-bold">{product.title}</h1>
        <div className="flex items-center gap-1 mt-2 text-amber-500">
          {[1,2,3,4,5].map((i) => <Star key={i} className="w-4 h-4 fill-current" />)}
          <span className="text-ink-500 text-sm ml-2">({product.reviews?.length || 0} reviews)</span>
        </div>
        <div className="mt-4 text-3xl font-bold text-brand-600">₹{v ? (v.pricePaise / 100).toFixed(2) : "—"}</div>
        <p className="mt-4 text-ink-700">{product.description}</p>
        <div className="mt-6 flex items-center gap-3">
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} className="input w-20" />
          <button onClick={() => v && cart.add(v.id, qty)} className="btn-primary"><ShoppingCart className="w-4 h-4" /> Add to cart</button>
        </div>
        <div className="mt-6 card p-4 text-sm text-ink-500 flex items-center gap-2">
          <Truck className="w-4 h-4" /> Free shipping on orders over ₹999 · Easy 30-day returns
        </div>
        {product.reviews?.length > 0 && (
          <div className="mt-8">
            <h3 className="font-bold mb-3">Reviews</h3>
            <div className="space-y-3">
              {product.reviews.map((r: any) => (
                <div key={r.id} className="card p-3">
                  <div className="font-semibold text-sm">{r.user?.name || "Customer"}</div>
                  <div className="text-amber-500 text-xs">{"★".repeat(r.rating)}</div>
                  <div className="text-sm text-ink-700 mt-1">{r.body}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}