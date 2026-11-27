"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function NewProduct() {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", slug: "", description: "", categoryId: "", status: "ACTIVE", price: "999", sku: "", stock: "50" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      const cats = await api<any>("/categories");
      const cat = cats.find((c: any) => c.slug === "electronics") || cats[0];
      await api("/products", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          description: form.description,
          categoryId: cat?.id,
          status: form.status,
          variants: [{ sku: form.sku || (form.slug + "-default"), title: "Default", pricePaise: Math.round(Number(form.price) * 100), attributes: {} }]
        })
      });
      router.push("/seller/products");
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  };
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-4">Add product</h1>
      <form onSubmit={submit} className="card p-6 space-y-3">
        <input className="input" placeholder="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input className="input" placeholder="Slug (optional)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        <textarea className="input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="Price (INR)" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="input" placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
        </div>
        <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
        </select>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button disabled={loading} className="btn-primary">{loading ? "…" : "Create product"}</button>
      </form>
    </div>
  );
}