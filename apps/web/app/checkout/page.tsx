"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { api } from "@/lib/api";

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ line1: "", city: "", state: "", postalCode: "", country: "IN", phone: "" });
  const [discount, setDiscount] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { cart.refresh(); }, []);
  const total = cart.items.reduce((a, i) => a + (i.variant?.pricePaise || 0) * i.qty, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const sid = cart.sessionId;
      const order = await api<any>("/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          sessionId: sid,
          shippingAddress: form,
          discountCode: discount || undefined,
          idempotencyKey: "chk_" + Date.now()
        })
      });
      // mock capture payment
      const payment = order.payment;
      if (payment?.id) {
        await api(`/payments/mock/capture`, { method: "POST", body: JSON.stringify({ paymentId: payment.id }) });
      }
      await cart.clear();
      router.push(`/orders/${order.order.id}`);
    } catch (e: any) {
      setErr(e.message || "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  if (cart.items.length === 0) return <div className="container py-12 text-center">Cart empty. <a href="/products" className="text-brand-600">Shop</a></div>;

  return (
    <div className="container py-8 grid md:grid-cols-2 gap-8">
      <form onSubmit={submit} className="space-y-4">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <div className="card p-5 space-y-3">
          <div className="font-semibold">Shipping address</div>
          <input className="input" placeholder="Address line 1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input className="input" placeholder="State" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Postal code" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
            <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <div className="card p-5">
          <div className="font-semibold mb-2">Discount code</div>
          <div className="flex gap-2">
            <input className="input" placeholder="WELCOME10" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </div>
        </div>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center">{loading ? "Processing…" : "Place order"}</button>
      </form>
      <div className="card p-6 h-fit">
        <div className="font-bold text-lg mb-4">Order summary</div>
        {cart.items.map((i) => (
          <div key={i.id} className="flex justify-between text-sm mb-2">
            <span>{i.variant?.product?.title} × {i.qty}</span>
            <span>₹{(((i.variant?.pricePaise || 0) * i.qty) / 100).toFixed(2)}</span>
          </div>
        ))}
        <div className="border-t border-slate-100 my-3" />
        <div className="flex justify-between font-bold text-lg"><span>Total</span><span>₹{(total / 100).toFixed(2)}</span></div>
      </div>
    </div>
  );
}