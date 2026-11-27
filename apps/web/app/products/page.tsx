"use client";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import Link from "next/link";

function ProductsInner() {
  const sp = useSearchParams();
  const q = sp.get("q") || "";
  const category = sp.get("category") || "";
  const { data, isLoading } = useQuery({
    queryKey: ["products", q, category],
    queryFn: () => api<any>(`/products?q=${encodeURIComponent(q)}&category=${category}&limit=40`)
  });
  const items = data?.items || [];
  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products {q && <span className="text-ink-500 font-normal">for "{q}"</span>}</h1>
        <span className="text-sm text-ink-500">{items.length} results</span>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="card h-64 animate-pulse bg-slate-100" />)}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-ink-500">No products found.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((p: any) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return <Suspense fallback={<div className="container py-8">Loading…</div>}><ProductsInner /></Suspense>;
}