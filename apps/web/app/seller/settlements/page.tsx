"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function SellerSettlements() {
  const { data } = useQuery({ queryKey: ["settlements"], queryFn: () => api<any>("/settlements") });
  const items = Array.isArray(data) ? data : [];
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Settlements</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Period</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {items.map((s: any) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-3">{new Date(s.periodStart).toLocaleDateString()} – {new Date(s.periodEnd).toLocaleDateString()}</td>
                <td className="p-3">₹{(s.amountPaise / 100).toFixed(2)}</td>
                <td className="p-3"><span className="badge bg-slate-100">{s.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}