"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";

export default function OrdersPage() {
  const { data, isLoading } = useQuery({ queryKey: ["orders"], queryFn: () => api<any>("/orders") });
  const orders = data || [];
  if (isLoading) return <div className="container py-12">Loading…</div>;
  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">My orders</h1>
      {orders.length === 0 ? (
        <div className="text-center py-20 text-ink-500">No orders yet. <Link href="/products" className="text-brand-600">Shop</Link></div>
      ) : (
        <div className="space-y-3">
          {orders.map((o: any) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="card p-4 flex items-center justify-between hover:shadow-md">
              <div>
                <div className="font-semibold">{o.orderNumber}</div>
                <div className="text-sm text-ink-500">{new Date(o.createdAt).toLocaleString()} · {o.items?.length} items</div>
              </div>
              <div className="text-right">
                <div className="font-bold">₹{(o.totalPaise / 100).toFixed(2)}</div>
                <span className="badge bg-slate-100 text-ink-700">{o.status}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}