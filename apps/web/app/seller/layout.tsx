"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const items = [
    { href: "/seller", label: "Dashboard" },
    { href: "/seller/products", label: "Products" },
    { href: "/seller/products/new", label: "Add product" },
    { href: "/seller/orders", label: "Orders" },
    { href: "/seller/inventory", label: "Inventory" },
    { href: "/seller/settlements", label: "Settlements" }
  ];
  return (
    <div className="container py-8 grid md:grid-cols-5 gap-6">
      <aside className="md:col-span-1">
        <div className="card p-3 space-y-1">
          <div className="font-bold text-ink-900 px-2 py-1">Seller console</div>
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={`block px-3 py-2 rounded-lg text-sm ${pathname === i.href ? "bg-brand-50 text-brand-700 font-medium" : "text-ink-700 hover:bg-slate-50"}`}>{i.label}</Link>
          ))}
        </div>
      </aside>
      <div className="md:col-span-4">{children}</div>
    </div>
  );
}