"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AdminSellers() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-sellers"], queryFn: () => api<any>("/sellers") });
  const items = Array.isArray(data) ? data : [];
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: any) => api(`/sellers/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-sellers"] })
  });
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Sellers</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Store</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {items.map((s: any) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-3">{s.storeName} <span className="text-ink-500 text-xs">({s.slug})</span></td>
                <td className="p-3"><span className="badge bg-slate-100">{s.status}</span></td>
                <td className="p-3 flex gap-2">
                  <button onClick={() => updateStatus.mutate({ id: s.id, status: "APPROVED" })} className="btn-secondary py-1 px-3 text-xs">Approve</button>
                  <button onClick={() => updateStatus.mutate({ id: s.id, status: "SUSPENDED" })} className="btn-danger py-1 px-3 text-xs">Suspend</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}