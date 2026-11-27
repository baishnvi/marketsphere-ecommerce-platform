"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";
import { ArrowRight, Truck, ShieldCheck, RotateCcw, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";

export default function Home() {
  const { data } = useQuery({ queryKey: ["products", "featured"], queryFn: () => api<any>("/products?limit=8") });
  const items = data?.items || [];
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-indigo-500 text-white">
        <div className="container py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="badge bg-white/20 text-white mb-4"><Sparkles className="w-3 h-3" /> New season</span>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">Shop the marketplace built for everyone.</h1>
            <p className="mt-4 text-lg text-white/80">Thousands of products from verified sellers. Fast shipping, easy returns, secure checkout.</p>
            <div className="mt-8 flex gap-3">
              <Link href="/products" className="btn bg-white text-brand-700 hover:bg-slate-100">Start shopping <ArrowRight className="w-4 h-4" /></Link>
              <Link href="/auth/register" className="btn bg-white/10 text-white border border-white/30 hover:bg-white/20">Become a seller</Link>
            </div>
          </div>
          <div className="hidden md:grid grid-cols-2 gap-3">
            {items.slice(0, 4).map((p: any) => (
              <div key={p.id} className="bg-white/10 backdrop-blur rounded-2xl p-3">
                <div className="aspect-square bg-white/20 rounded-xl mb-2" />
                <div className="text-sm font-medium truncate">{p.title}</div>
                <div className="text-xs text-white/70">₹{((p.variants?.[0]?.pricePaise || 0) / 100).toFixed(2)}</div>
              </div>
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
          <div key={f.title} className="card p-5 flex gap-3">
            <f.icon className="w-6 h-6 text-brand-600" />
            <div><div className="font-semibold">{f.title}</div><div className="text-sm text-ink-500">{f.desc}</div></div>
          </div>
        ))}
      </section>

      <section className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Featured products</h2>
          <Link href="/products" className="text-brand-600 text-sm font-medium">View all →</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((p: any) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}