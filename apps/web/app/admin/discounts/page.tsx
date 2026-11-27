"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";

export default function AdminDiscounts() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["discounts"], queryFn: () => api<any>("/discounts") });
  const items = Array.isArray(data) ? data : [];
  const [form, setForm] = useState({ code: "", type: "PERCENT", value: "1000", minOrderPaise: "0", startsAt: new Date().toISOString().slice(0,10), endsAt: new Date(Date.now()+365*86400000).toISOString().slice(0,10) });
  const create = useMutation({
    mutationFn: () => api("/discounts", { method: "POST", body: JSON.stringify({ ...form, value: Number(form.value), minOrderPaise: Number(form.minOrderPaise), startsAt: form.startsAt, endsAt: form.endsAt }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["discounts"] })
  });
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Discounts</h1>
      <div className="card p-5 mb-4 space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input className="input" placeholder="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="PERCENT">Percent (bps)</option><option value="FIXED">Fixed (paise)</option></select>
          <input className="input" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          <input className="input" placeholder="Min order (paise)" value={form.minOrderPaise} onChange={(e) => setForm({ ...form, minOrderPaise: e.target.value })} />
        </div>
        <button onClick={() => create.mutate()} className="btn-primary">Create</button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Code</th><th className="p-3">Type</th><th className="p-3">Value</th><th className="p-3">Used</th></tr></thead>
          <tbody>
            {items.map((d: any) => (
              <tr key={d.id} className="border-t border-slate-100">
                <td className="p-3 font-mono">{d.code}</td>
                <td className="p-3">{d.type}</td>
                <td className="p-3">{d.value}</td>
                <td className="p-3">{d.usedCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}