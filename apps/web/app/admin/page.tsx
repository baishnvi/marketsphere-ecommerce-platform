"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AdminDashboard() {
  const { data } = useQuery({ queryKey: ["admin-stats"], queryFn: () => api<any>("/admin/stats") });
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Users", value: data?.users },
          { label: "Sellers", value: data?.sellers },
          { label: "Products", value: data?.products },
          { label: "Orders", value: data?.orders },
        ].map((s) => (
          <div key={s.label} className="card p-5"><div className="text-sm text-ink-500">{s.label}</div><div className="text-3xl font-bold">{s.value ?? "—"}</div></div>
        ))}
      </div>
      <div className="card p-5 mt-4"><div className="text-sm text-ink-500">Revenue</div><div className="text-3xl font-bold">₹{((data?.revenuePaise || 0) / 100).toFixed(2)}</div></div>
    </div>
  );
}