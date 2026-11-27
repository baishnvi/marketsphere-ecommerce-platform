"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";

export default function SellerProducts() {
  const { data } = useQuery({ queryKey: ["seller-products"], queryFn: () => api<any>("/products?limit=100") });
  const items = data?.items || [];
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/seller/products/new" className="btn-primary">Add product</Link>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500">
            <tr><th className="text-left p-3">Title</th><th className="text-left p-3">Status</th><th className="text-left p-3">Price</th></tr>
          </thead>
          <tbody>
            {items.map((p: any) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3">{p.title}</td>
                <td className="p-3"><span className="badge bg-slate-100">{p.status}</span></td>
                <td className="p-3">₹{((p.variants?.[0]?.pricePaise || 0) / 100).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}