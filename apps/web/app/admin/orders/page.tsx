"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";

export default function AdminOrders() {
  const { data } = useQuery({ queryKey: ["admin-orders"], queryFn: () => api<any>("/orders?limit=100").catch(() => []) });
  const orders = Array.isArray(data) ? data : [];
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Orders</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Order</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3">Total</th></tr></thead>
          <tbody>
            {orders.map((o: any) => (
              <tr key={o.id} className="border-t border-slate-100">
                <td className="p-3">{o.orderNumber}</td>
                <td className="p-3">{o.userId}</td>
                <td className="p-3"><span className="badge bg-slate-100">{o.status}</span></td>
                <td className="p-3">₹{(o.totalPaise / 100).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}