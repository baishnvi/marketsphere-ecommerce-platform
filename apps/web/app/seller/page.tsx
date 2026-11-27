"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function SellerDashboard() {
  const { data: me } = useQuery({ queryKey: ["seller-me"], queryFn: () => api<any>("/sellers/me") });
  const { data: products } = useQuery({ queryKey: ["seller-products"], queryFn: () => api<any>("/products?limit=100") });
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Seller dashboard</h1>
      <p className="text-ink-500 mb-6">Store: {me?.storeName} · Status: {me?.status}</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="card p-5"><div className="text-sm text-ink-500">Products</div><div className="text-3xl font-bold">{products?.items?.length || 0}</div></div>
      </div>
      <div className="mt-6 card p-5">
        <div className="font-semibold mb-2">Quick actions</div>
        <div className="flex gap-2">
          <a href="/seller/products/new" className="btn-primary">Add product</a>
          <a href="/seller/inventory" className="btn-secondary">Manage inventory</a>
        </div>
      </div>
    </div>
  );
}