"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", name: "", role: "CUSTOMER", storeName: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      const res = await api<any>("/auth/register", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("ms_access", res.accessToken);
      localStorage.setItem("ms_refresh", res.refreshToken);
      localStorage.setItem("ms_user", JSON.stringify(res.user));
      router.push(res.user.role === "SELLER" ? "/seller" : "/");
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  };
  return (
    <div className="container py-12 max-w-md">
      <div className="card p-6">
        <h1 className="text-2xl font-bold mb-4">Create account</h1>
        <form onSubmit={submit} className="space-y-3">
          <input className="input" placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input" type="password" placeholder="Password (min 8)" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="CUSTOMER">Customer</option>
            <option value="SELLER">Seller</option>
          </select>
          {form.role === "SELLER" && <input className="input" placeholder="Store name" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />}
          {err && <div className="text-red-600 text-sm">{err}</div>}
          <button disabled={loading} className="btn-primary w-full justify-center">{loading ? "…" : "Create account"}</button>
        </form>
      </div>
    </div>
  );
}