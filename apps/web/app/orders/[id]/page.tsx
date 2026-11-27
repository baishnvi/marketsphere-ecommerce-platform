"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";

export default function OrderDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: o, isLoading } = useQuery({ queryKey: ["order", id], queryFn: () => api<any>(`/orders/${id}`) });
  if (isLoading) return <div className="container py-12">Loading…</div>;
  if (!o) return <div className="container py-12">Not found.</div>;
  return (
    <div className="container py-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{o.orderNumber}</h1>
        <span className="badge bg-brand-100 text-brand-700">{o.status}</span>
      </div>
      <div className="card p-5 mb-4">
        <div className="font-semibold mb-2">Items</div>
        {o.items?.map((it: any) => (
          <div key={it.id} className="flex justify-between text-sm py-1">
            <span>{it.variant?.title || it.variantId} × {it.qty}</span>
            <span>₹{(it.totalPricePaise / 100).toFixed(2)}</span>
          </div>
        ))}
        <div className="border-t border-slate-100 mt-2 pt-2 flex justify-between font-bold">
          <span>Total</span><span>₹{(o.totalPaise / 100).toFixed(2)}</span>
        </div>
      </div>
      <div className="card p-5 mb-4">
        <div className="font-semibold mb-2">Shipping address</div>
        <pre className="text-sm text-ink-700 whitespace-pre-wrap">{JSON.stringify(o.shippingAddress, null, 2)}</pre>
      </div>
      {o.shipments?.length > 0 && (
        <div className="card p-5">
          <div className="font-semibold mb-2">Shipment</div>
          {o.shipments.map((s: any) => <div key={s.id} className="text-sm">{s.provider} · {s.status} · {s.trackingNumber || "—"}</div>)}
        </div>
      )}
    </div>
  );
}