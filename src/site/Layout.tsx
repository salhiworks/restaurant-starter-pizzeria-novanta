// The frame of every public page: the header with the order button, the order drawer,
// the "added" toast, the phone's order bar and the footer.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { money, phone, price } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { CartPanel } from './Cart';
import { Mark } from './Dial';
import { OvenLine } from './OvenLine';
import { MenuLink, UiContext, type Ui } from './ui';

/**
 * Demo and preview only: what this website is, in the engine's words, at the foot of every page.
 * Nothing sits over the website itself, no banner and no floating bar (owner decision 2026-12-15,
 * docs/DEMO-PRESENTATION.md): the checkout says it again above "Place order", and a viewer that
 * frames the demo carries its own controls (Profit Studio, Phase 08). Callers branch on the
 * build-time constant, so production never contains it.
 */
function DemoNotice() {
  const n = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  return <p className="footer-mode"><span><strong>{n.title}.</strong> {n.body}</span></p>;
}

const NAV = [{ to: '/dough', label: 'Our dough' }, { to: '/visit', label: 'Visit' }, { to: '/track', label: 'Track an order' }];
/** Pages where the order is already the whole page: no drawer button, no phone bar. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];

const SITE_IMAGES = ['top.pie', 'dough.still', 'dough.oven', 'dough.image', 'visit.image'];

export function Layout({ children }: { children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/';
  const c = useContent();
  const usesBundled = useMemo(() => !isSimulated && (
    SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))
  ), [c, m]);
  const name = c.text('brand.name');
  const place = c.text('brand.place');

  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const estimate = useMemo(() => lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0), [lines]);
  // The engine's currency, once the menu has loaded; until then the order shows its count only.
  const currency = m?.currency;

  const [cartOpen, setCartOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; name?: string; text?: string } | null>(null);
  const [bump, setBump] = useState(false);
  const toastTimer = useRef(0);

  const openCart = useCallback(() => {
    setToast(null);
    if (location.pathname === '/checkout') { navigate('/cart'); return; } // checkout re-quotes when it opens again
    setCartOpen(true);
  }, []);
  const notifyAdded = useCallback((item: string) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), name: item });
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);
  const ui = useMemo<Ui>(() => ({ openCart, notifyAdded }), [openCart, notifyAdded]);
  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text: 'The demo is reset.' });
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  } : undefined;

  // The order button says hello when something lands in the order.
  const [lastCount, setLastCount] = useState(itemCount);
  if (itemCount !== lastCount) {
    setLastCount(itemCount);
    if (itemCount > lastCount) setBump(true);
  }
  useEffect(() => {
    if (!bump) return;
    const t = window.setTimeout(() => setBump(false), 500);
    return () => window.clearTimeout(t);
  }, [bump]);

  // Over the hero photograph the header is see-through; everywhere else it is paper.
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const on = () => setAtTop(window.scrollY < 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setNavOpen(false); setCartOpen(false); }, [path]);
  // Escape closes the phone's menu and hands focus back to its button.
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setNavOpen(false);
      document.querySelector<HTMLElement>('.nav-toggle')?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);
  const over = path === '/' && atTop && !navOpen;

  const onOrderPage = ORDER_PAGES.includes(path);
  const showBar = itemCount > 0 && !onOrderPage;
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);
  const items = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

  return (
    <UiContext.Provider value={ui}>
      <div className="site">
        <a className="skip" href="#main">Skip to content</a>
        <header className={`site-header${over ? ' is-over' : ''}${navOpen ? ' nav-open' : ''}`}>
          <div className="wrap header-row">
            <Link to="/" className="wordmark">
              <Mark className="wordmark-mark" />
              <span className={`wordmark-name${name.length > 16 ? ' is-long' : ''}${/\S{13,}/.test(name) ? ' long-word' : ''}`}>{name}</span>
              {place && <>{' '}<span className="wordmark-place">{place}</span></>}
              <span className="sr-only">, home</span>
            </Link>
            <nav aria-label="Main" className="nav">
              <MenuLink>Menu</MenuLink>
              {NAV.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}>{n.label}</Link>)}
            </nav>
            {itemCount > 0
              ? (
                <button type="button" className={`order-btn has-items${bump ? ' bump' : ''}`} onClick={openCart}
                  aria-label={`Your order${currency ? ` ${price(estimate, currency)}` : ''}, ${items}`} aria-haspopup={path === '/checkout' ? undefined : 'dialog'}>
                  <span className="order-label">Your order</span>{' '}
                  {currency && <><span className="num order-total">{price(estimate, currency)}</span>{' '}</>}
                  <span className="order-count" aria-hidden="true">{itemCount}</span>
                </button>
              )
              : <MenuLink className="order-btn">Order now</MenuLink>}
            <button type="button" className="icon-btn nav-toggle" aria-expanded={navOpen} aria-controls="mobile-nav" aria-label="Menu and pages" onClick={() => setNavOpen((o) => !o)}>
              <svg viewBox="0 0 20 20" aria-hidden="true">{navOpen
                ? <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                : <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />}</svg>
            </button>
          </div>
          {navOpen && (
            <nav id="mobile-nav" className="mobile-nav" aria-label="Pages">
              <div className="wrap">
                <MenuLink onClick={() => setNavOpen(false)}>Menu</MenuLink>
                {NAV.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}>{n.label}</Link>)}
                <div className="mobile-nav-foot">
                  {ordering && <OvenLine status={ordering} compact />}
                  {ordering?.business.phone && <p className="mobile-nav-meta">Questions about an order? Call <a href={`tel:${ordering.business.phone}`} className="num">{phone(ordering.business.phone)}</a></p>}
                </div>
              </div>
            </nav>
          )}
        </header>

        <main id="main" tabIndex={-1} className={`shell${showBar ? ' with-bar' : ''}`}>{children}</main>

        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-top">
              <div>
                <p className="footer-mark"><Mark />{name}</p>
                {place && <p className="footer-place">{place}</p>}
              </div>
              <div className="footer-col">
                <p className="footer-h">Find us</p>
                {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
                {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`} className="num">{phone(ordering.business.phone)}</a>}
                {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
              </div>
              <nav className="footer-col" aria-label="Footer">
                <p className="footer-h">Pages</p>
                <MenuLink>Menu</MenuLink>
                {NAV.map((n) => <Link key={n.to} to={n.to}>{n.label}</Link>)}
              </nav>
            </div>
            <div className="footer-bottom">
              <div className="footer-notes">
                {__RESTAURANT_MODE__ !== 'production' && <DemoNotice />}
                {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
                {/* The bundled pictures are AI illustrations. The demo and preview always say so; a live
                    site says so quietly only while it still shows one of them, and the line goes away once
                    the owner has replaced them all with their own photographs. */}
                {isSimulated
                  ? <p>The food and room images are AI illustrations made for this demo.</p>
                  : usesBundled && <p>Illustrative food pictures made with AI.</p>}
              </div>
              <div className="footer-links">
                <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
                {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
              </div>
            </div>
          </div>
        </footer>

        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

        <div className="toast-region" role="status" aria-live="polite">
          {toast && (
            <div className="toast" key={toast.id}>
              {toast.name ? (
                <>
                  <p><strong>{toast.name}</strong> is in your order.</p>
                  <button type="button" onClick={openCart}>View order</button>
                </>
              ) : <p>{toast.text}</p>}
            </div>
          )}
        </div>

        {showBar && (
          <div className="order-bar">
            <button type="button" className="btn btn-primary" onClick={openCart} aria-haspopup="dialog">
              <span>View order</span>
              {currency && <span className="num">{money(estimate, currency)}</span>}
              <span className="order-count" aria-label={items}>{itemCount}</span>
            </button>
          </div>
        )}
      </div>
    </UiContext.Provider>
  );
}

function CartDrawer({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="drawer" aria-labelledby="cart-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      {open && <CartPanel inDrawer onClose={() => ref.current?.close()} />}
    </dialog>
  );
}
