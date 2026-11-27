"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AdminAudit() {
  const { data } = useQuery({ queryKey: ["audit"], queryFn: () => api<any>("/admin/audit") });
  const items = Array.isArray(data) ? data : [];
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Audit log</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">When</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Entity</th></tr></thead>
          <tbody>
            {items.map((a: any) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3">{new Date(a.createdAt).toLocaleString()}</td>
                <td className="p-3 font-mono text-xs">{a.actorId}</td>
                <td className="p-3">{a.action}</td>
                <td className="p-3">{a.entityType} {a.entityId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}