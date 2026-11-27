"use client";
import Link from "next/link";
import { ShoppingCart, Search, User, Store, ShieldCheck, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartCount } from "@/lib/cart";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const count = useCartCount();
  useEffect(() => {
    try { setUser(JSON.parse(localStorage.getItem("ms_user") || "null")); } catch {}
  }, []);
  const logout = () => { localStorage.removeItem("ms_access"); localStorage.removeItem("ms_refresh"); localStorage.removeItem("ms_user"); setUser(null); window.location.href = "/"; };
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-slate-100">
      <div className="container flex items-center justify-between h-16 gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-brand-600">
          <Store className="w-6 h-6" /> MarketSphere
        </Link>
        <div className="hidden md:flex flex-1 max-w-xl">
          <form action="/products" className="flex w-full">
            <input name="q" placeholder="Search products, brands…" className="input rounded-r-none" />
            <button className="btn-primary rounded-l-none px-4"><Search className="w-4 h-4" /></button>
          </form>
        </div>
        <nav className="hidden md:flex items-center gap-2">
          <Link href="/products" className="btn-ghost">Shop</Link>
          <Link href="/cart" className="btn-ghost relative">
            <ShoppingCart className="w-5 h-5" />
            {count > 0 && <span className="absolute -top-1 -right-1 bg-brand-600 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">{count}</span>}
          </Link>
          {user ? (
            <>
              {user.role === "SELLER" && <Link href="/seller" className="btn-ghost"><Store className="w-4 h-4" /> Seller</Link>}
              {user.role === "ADMIN" && <Link href="/admin" className="btn-ghost"><ShieldCheck className="w-4 h-4" /> Admin</Link>}
              <Link href="/orders" className="btn-ghost">Orders</Link>
              <button onClick={logout} className="btn-ghost">Logout</button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn-ghost">Login</Link>
              <Link href="/auth/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </nav>
        <button className="md:hidden btn-ghost" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="md:hidden border-t border-slate-100 p-4 space-y-2">
          <Link href="/products" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Shop</Link>
          <Link href="/cart" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Cart ({count})</Link>
          {user ? (
            <>
              {user.role === "SELLER" && <Link href="/seller" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Seller</Link>}
              {user.role === "ADMIN" && <Link href="/admin" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Admin</Link>}
              <Link href="/orders" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Orders</Link>
              <button onClick={logout} className="block btn-ghost w-full justify-start">Logout</button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="block btn-ghost w-full justify-start" onClick={() => setOpen(false)}>Login</Link>
              <Link href="/auth/register" className="block btn-primary w-full justify-center" onClick={() => setOpen(false)}>Sign up</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}