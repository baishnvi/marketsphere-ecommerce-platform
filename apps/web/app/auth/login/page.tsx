"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      const res = await api<any>("/auth/login", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("ms_access", res.accessToken);
      localStorage.setItem("ms_refresh", res.refreshToken);
      localStorage.setItem("ms_user", JSON.stringify(res.user));
      router.push(res.user.role === "ADMIN" ? "/admin" : res.user.role === "SELLER" ? "/seller" : "/");
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  };
  return (
    <div className="container py-12 max-w-md">
      <div className="card p-6">
        <h1 className="text-2xl font-bold mb-4">Login</h1>
        <form onSubmit={submit} className="space-y-3">
          <input className="input" type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input" type="password" placeholder="Password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {err && <div className="text-red-600 text-sm">{err}</div>}
          <button disabled={loading} className="btn-primary w-full justify-center">{loading ? "…" : "Login"}</button>
        </form>
        <div className="text-sm text-ink-500 mt-4">No account? <a href="/auth/register" className="text-brand-600">Sign up</a></div>
        <div className="text-xs text-ink-500 mt-4 space-y-1">
          <div>Demo: admin@marketsphere.local / Admin@123</div>
          <div>Demo: seller@marketsphere.local / Seller@123</div>
          <div>Demo: customer@marketsphere.local / Customer@123</div>
        </div>
      </div>
    </div>
  );
}