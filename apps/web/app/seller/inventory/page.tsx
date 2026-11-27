"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";

export default function InventoryPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["inventory"], queryFn: () => api<any>("/inventory") });
  const items = data || [];
  const [delta, setDelta] = useState<Record<string, number>>({});
  const adjust = useMutation({
    mutationFn: ({ variantId, warehouseId, d }: any) => api("/inventory/adjust", { method: "POST", body: JSON.stringify({ variantId, warehouseId, delta: d, reason: "manual" }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inventory"] })
  });
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Inventory</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Variant</th><th className="p-3">On hand</th><th className="p-3">Reserved</th><th className="p-3">Available</th><th className="p-3">Adjust</th></tr></thead>
          <tbody>
            {items.map((i: any) => (
              <tr key={i.id} className="border-t border-slate-100">
                <td className="p-3">{i.variant?.title || i.variantId}</td>
                <td className="p-3 text-center">{i.onHand}</td>
                <td className="p-3 text-center">{i.reserved}</td>
                <td className="p-3 text-center font-bold">{i.onHand - i.reserved}</td>
                <td className="p-3 flex gap-2 justify-center">
                  <input type="number" className="input w-20" value={delta[i.id] ?? 0} onChange={(e) => setDelta({ ...delta, [i.id]: Number(e.target.value) })} />
                  <button onClick={() => adjust.mutate({ variantId: i.variantId, warehouseId: i.warehouseId, d: delta[i.id] ?? 0 })} className="btn-secondary py-1 px-3 text-xs">Apply</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}