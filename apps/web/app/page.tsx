"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";
import { ArrowRight, Truck, ShieldCheck, RotateCcw, Sparkles, Star } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";

const categories = [
  { name: "Electronics", slug: "electronics", emoji: "🎧", color: "from-indigo-500 to-brand-600" },
  { name: "Fashion", slug: "fashion", emoji: "👕", color: "from-pink-500 to-rose-600" },
  { name: "Home", slug: "home", emoji: "🏠", color: "from-amber-500 to-orange-600" }
];

export default function Home() {
  const { data } = useQuery({ queryKey: ["products", "featured"], queryFn: () => api<any>("/products?limit=8") });
  const items = data?.items || [];
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-indigo-600 to-purple-700 text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,white,transparent_50%)]" />
        <div className="container py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center relative">
          <div>
            <span className="badge bg-white/20 text-white mb-4 backdrop-blur"><Sparkles className="w-3 h-3" /> New season arrivals</span>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight tracking-tight">Shop the marketplace built for everyone.</h1>
            <p className="mt-5 text-lg text-white/85 max-w-lg">Thousands of products from verified sellers. Fast shipping, easy returns, secure checkout — all in one place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn bg-white text-brand-700 hover:bg-slate-100 shadow-lg">Start shopping <ArrowRight className="w-4 h-4" /></Link>
              <Link href="/auth/register" className="btn bg-white/10 text-white border border-white/30 hover:bg-white/20 backdrop-blur">Become a seller</Link>
            </div>
            <div className="mt-8 flex items-center gap-6 text-sm text-white/80">
              <div><div className="text-2xl font-bold">10k+</div><div>Products</div></div>
              <div><div className="text-2xl font-bold">500+</div><div>Sellers</div></div>
              <div><div className="text-2xl font-bold">4.8</div><div><Star className="w-3 h-3 inline fill-current" /> Rating</div></div>
            </div>
          </div>
          <div className="hidden md:grid grid-cols-2 gap-3">
            {items.slice(0, 4).map((p: any) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="bg-white/10 backdrop-blur rounded-2xl p-3 hover:bg-white/20 transition">
                <div className="aspect-square bg-white/20 rounded-xl mb-2 overflow-hidden">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                  ) : <span className="text-4xl flex items-center justify-center h-full">🛍️</span>}
                </div>
                <div className="text-sm font-medium truncate">{p.title}</div>
                <div className="text-xs text-white/70">₹{((p.variants?.[0]?.pricePaise || 0) / 100).toFixed(2)}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-12 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: Truck, title: "Fast delivery", desc: "Tracked shipping on every order." },
          { icon: ShieldCheck, title: "Secure checkout", desc: "Sandbox payments with webhook safety." },
          { icon: RotateCcw, title: "Easy returns", desc: "30-day hassle-free returns." }
        ].map((f) => (
          <div key={f.title} className="card p-5 flex gap-4 items-center hover:shadow-lg transition">
            <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center">
              <f.icon className="w-6 h-6 text-brand-600" />
            </div>
            <div><div className="font-semibold">{f.title}</div><div className="text-sm text-ink-500">{f.desc}</div></div>
          </div>
        ))}
      </section>

      <section className="container py-8">
        <h2 className="text-2xl font-bold mb-6">Shop by category</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          {categories.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className={`card p-6 bg-gradient-to-br ${c.color} text-white hover:shadow-xl transition`}>
              <div className="text-4xl mb-2">{c.emoji}</div>
              <div className="text-xl font-bold">{c.name}</div>
              <div className="text-sm text-white/80 mt-1">Explore →</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Featured products</h2>
          <Link href="/products" className="text-brand-600 text-sm font-medium hover:underline">View all →</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((p: any) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}