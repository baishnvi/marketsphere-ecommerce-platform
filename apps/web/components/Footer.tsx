export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-100 bg-white">
      <div className="container py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm text-ink-500">
        <div>
          <div className="font-bold text-ink-900 mb-2">MarketSphere</div>
          <p>Multi-vendor commerce platform. Demo build for Project 4.</p>
        </div>
        <div>
          <div className="font-semibold text-ink-900 mb-2">Shop</div>
          <ul className="space-y-1"><li><a href="/products">All products</a></li><li><a href="/products?q=headphones">Headphones</a></li></ul>
        </div>
        <div>
          <div className="font-semibold text-ink-900 mb-2">Sell</div>
          <ul className="space-y-1"><li><a href="/auth/register">Become a seller</a></li><li><a href="/seller">Seller console</a></li></ul>
        </div>
        <div>
          <div className="font-semibold text-ink-900 mb-2">Ops</div>
          <ul className="space-y-1"><li><a href="http://localhost:4000/health" target="_blank">API health</a></li><li><a href="http://localhost:4000/ready" target="_blank">Readiness</a></li></ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-ink-500">© {new Date().getFullYear()} MarketSphere. Sandbox demo.</div>
    </footer>
  );
}