"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function SellerOrders() {
  const { data } = useQuery({ queryKey: ["seller-orders"], queryFn: () => api<any>("/orders?limit=50").catch(() => []) });
  const orders = Array.isArray(data) ? data : (data?.items || []);
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Orders</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Order</th><th className="p-3">Status</th><th className="p-3">Total</th></tr></thead>
          <tbody>
            {orders.map((o: any) => (
              <tr key={o.id} className="border-t border-slate-100">
                <td className="p-3">{o.orderNumber}</td>
                <td className="p-3"><span className="badge bg-slate-100">{o.status}</span></td>
                <td className="p-3">₹{(o.totalPaise / 100).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-500 mt-2">Seller-scoped filtering is handled by admin in this demo.</p>
    </div>
  );
}