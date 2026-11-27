"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AdminProducts() {
  const { data } = useQuery({ queryKey: ["admin-products"], queryFn: () => api<any>("/products?limit=100&status=ACTIVE") });
  const items = data?.items || [];
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Products</h1>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-ink-500"><tr><th className="p-3 text-left">Title</th><th className="p-3">Seller</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {items.map((p: any) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3">{p.title}</td>
                <td className="p-3">{p.seller?.storeName}</td>
                <td className="p-3"><span className="badge bg-slate-100">{p.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}