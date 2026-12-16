// The order: one panel, shown in the drawer (from any page) and as the /cart page.
// Lines, pickup or delivery, when, and the engine's estimate. Checkout asks the
// engine for the real price.
import { useEffect, useMemo, useState } from 'react';
import type { FulfillmentMethod, OrderingStatus } from '@profitstudio/restaurant-engine';
import { messageFor } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { client } from '../lib/engine';
import { dayLabel, money, price, timeIn } from '../lib/format';
import { navigate } from '../lib/router';
import { cart, menu } from '../lib/store';
import { inches, WithNumerals } from './Num';
import { OvenLine } from './OvenLine';
import { Totals } from './Summary';
import { MenuLink } from './ui';

const localDate = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const nextDay = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/**
 * The days after today that the restaurant takes orders for (its "days ahead" setting, at most a week).
 * The engine lists one day's times per ordering status, so each of those days is asked for on its own.
 */
function useDaysAhead(status: OrderingStatus | null): OrderingStatus[] {
  const [days, setDays] = useState<OrderingStatus[]>([]);
  useEffect(() => {
    const ahead = status?.accepting ? Math.min(status.scheduling.daysAhead, 7) : 0;
    if (!status || ahead <= 0) { setDays([]); return; }
    let alive = true;
    Promise.all(Array.from({ length: ahead }, (_, i) => client.getOrderingStatus(nextDay(status.date, i + 1)))).then(
      (rs) => { if (alive) setDays(rs.flatMap((r) => (r.ok ? [r.data] : []))); },
      () => { if (alive) setDays([]); },
    );
    return () => { alive = false; };
  }, [status]);
  return days;
}

export function CartPanel({ inDrawer = false, onClose }: { inDrawer?: boolean; onClose?(): void }) {
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const ahead = useDaysAhead(ordering ?? null);
  const estimate = useMemo(() => (m && ordering && c.lines.length ? cart.estimate(m, ordering) : null), [m, ordering, c]);
  const Title = inDrawer ? 'h2' : 'h1';
  const f = c.fulfillment;
  const count = c.lines.reduce((n, l) => n + l.quantity, 0);
  const head = (
    <div className="panel-head">
      <Title id="cart-title" className="cart-title" tabIndex={-1}>Your order{count > 0 && <span className="cart-count">{count} {count === 1 ? 'item' : 'items'}</span>}</Title>
      {inDrawer && <CloseButton onClick={() => onClose?.()} />}
    </div>
  );
  if (!c.lines.length) {
    return (
      <div className="panel">
        {head}
        <div className="cart-empty">
          <p>Nothing in the oven yet. Pick a pizza and it lands here.</p>
          <MenuLink className="btn btn-primary" onClick={() => onClose?.()}>See the menu</MenuLink>
        </div>
      </div>
    );
  }
  if (!m || !ordering) return <div className="panel">{head}<p className="cart-empty" role="status">Loading…</p></div>;
  // Today's times and those of the days ahead, for the chosen method. When "as soon as possible"
  // is not on offer (closed now, or too late today), the order needs one of these times.
  const slots = [...ordering.methods[f.method].slots, ...ahead.flatMap((d) => d.methods[f.method].slots)];
  const needsTime = !ordering.methods[f.method].asap && !f.requestedAt;
  const blocked = !estimate?.ok || (f.method === 'delivery' && !f.zoneId) || needsTime;
  // Paused or off: the oven line above already says so, so the engine's refusal is said once,
  // quietly, under the button it switches off, not again in red.
  const refused = !!estimate && !estimate.ok && !ordering.accepting && estimate.error.code === ordering.refusal;
  return (
    <div className="panel">
      {head}
      <div className="panel-scroll">
        <div className="cart-body">
          <OvenLine status={ordering} compact />
          <ul className="lines">
            {c.lines.map((l) => (
              <li key={l.key} className="line">
                <div>
                  <p className="line-name">{l.display.name}{l.display.variantName && <span className="pr-size"><WithNumerals text={inches(l.display.variantName)} /></span>}</p>
                  {l.display.options.length > 0 && <p className="line-meta">{l.display.options.join(', ')}</p>}
                  {l.instructions && <p className="line-meta">“{l.instructions}”</p>}
                </div>
                <p className="line-total num">{money(l.display.unitEstimate * l.quantity, m.currency)}</p>
                <div className="qty qty--small" role="group" aria-label={`Quantity of ${l.display.name}`}>
                  <button type="button" className="icon-btn" aria-label={l.quantity === 1 ? `Remove ${l.display.name}` : `One fewer ${l.display.name}`} onClick={() => (l.quantity === 1 ? cart.remove(l.key) : cart.setQuantity(l.key, l.quantity - 1))}>{l.quantity === 1 ? <TrashIcon /> : '−'}</button>
                  <output>{l.quantity}</output>
                  <button type="button" className="icon-btn" aria-label={`One more ${l.display.name}`} onClick={() => cart.setQuantity(l.key, l.quantity + 1)}>+</button>
                </div>
              </li>
            ))}
          </ul>
          <Fulfillment status={ordering} slots={slots} />
          {estimate && (estimate.ok
            ? <Totals q={estimate.data} label="Estimated total" />
            : !refused && <p className="problem" role="alert">{messageFor(estimate.error)}</p>)}
        </div>
      </div>
      <div className="panel-foot panel-foot--stack">
        <button type="button" className="btn btn-primary btn-block checkout-btn" disabled={blocked}
          onClick={() => { onClose?.(); navigate('/checkout'); }}>
          <span>Go to checkout</span>
          {estimate?.ok && <span className="num">{money(estimate.data.total, estimate.data.currency)}</span>}
        </button>
        <p className="cart-fine">{refused ? messageFor(estimate.error)
          : f.method === 'delivery' && !f.zoneId ? 'Choose your delivery area first.'
          : needsTime ? (slots.length ? 'Choose a time first.' : 'No times are available right now.')
          : 'The restaurant confirms the final price at checkout.'}</p>
      </div>
    </div>
  );
}

/** The /cart page: the same panel, at page width. */
export function CartPage() {
  return <div className="cart-page page-narrow"><CartPanel /></div>;
}

function Fulfillment({ status, slots }: { status: OrderingStatus; slots: OrderingStatus['methods']['pickup']['slots'] }) {
  const { fulfillment: f } = useReadable(cart);
  const methods = (['pickup', 'delivery'] as FulfillmentMethod[]).filter((x) => status.methods[x].enabled);
  const ms = status.methods[f.method];
  const tz = status.timeZone;
  const days = useMemo(() => {
    const by = new Map<string, typeof slots>();
    for (const s of slots) { const d = localDate(s.at, tz); by.set(d, [...(by.get(d) ?? []), s]); }
    return by;
  }, [slots, tz]);
  const chosenDay = f.requestedAt ? localDate(f.requestedAt, tz) : [...days.keys()][0];
  const zone = ms.zones?.find((z) => z.id === f.zoneId) ?? null;
  const set = (patch: Partial<typeof f>) => cart.setFulfillment({ ...f, ...patch });
  return (
    <section aria-labelledby="ful" className="ful">
      <h3 id="ful" className="ful-title">Pickup or delivery</h3>
      <fieldset>
        <legend className="sr-only">How you get your order</legend>
        <div className="seg">
          {methods.map((x) => (
            <label key={x} className="seg-opt">
              <input type="radio" name="method" checked={f.method === x} onChange={() => cart.setFulfillment({ method: x, requestedAt: null, zoneId: null, postcode: null })} />
              <span className="seg-name">{x === 'pickup' ? 'Pickup' : 'Delivery'}</span>
              <span className="seg-sub"><WithNumerals text={x === 'pickup' ? `ready in about ${status.methods.pickup.prepMinutes} min` : `about ${status.methods.delivery.prepMinutes} min`} /></span>
            </label>
          ))}
        </div>
      </fieldset>
      {f.method === 'delivery' && ms.zones && (
        <div className={zone?.postcodeRequired ? 'row-2' : undefined}>
          <div className="field">
            <label htmlFor="zone">Delivery area</label>
            <select id="zone" value={f.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || null, postcode: null })} required>
              <option value="">Choose your area</option>
              {ms.zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {z.fee ? price(z.fee, status.currency) : 'free'}{z.minimum ? `, minimum ${price(z.minimum, status.currency)}` : ''}</option>)}
            </select>
          </div>
          {zone?.postcodeRequired && (
            <div className="field">
              <label htmlFor="zip">ZIP code</label>
              <input id="zip" inputMode="numeric" autoComplete="postal-code" value={f.postcode ?? ''} onChange={(e) => set({ postcode: e.target.value })} required />
            </div>
          )}
        </div>
      )}
      <fieldset>
        <legend className="ful-legend">When</legend>
        {(ms.asap || slots.length > 0) && (
          <div className="seg">
            {ms.asap && (
              <label className="seg-opt seg-opt--line"><input type="radio" name="when" checked={!f.requestedAt} onChange={() => set({ requestedAt: null })} /><span className="seg-name">As soon as possible</span></label>
            )}
            {slots.length > 0 && (
              <label className="seg-opt seg-opt--line"><input type="radio" name="when" checked={!!f.requestedAt} onChange={() => set({ requestedAt: slots[0]!.at })} /><span className="seg-name">Schedule for later</span></label>
            )}
          </div>
        )}
        {!ms.asap && slots.length === 0 && (status.accepting
          ? <p className="problem">No times are available for {f.method} right now.</p>
          : <p className="hint">Times open again with online orders.</p>)}
        {f.requestedAt && (
          <div className="row-2 when-pick">
            <div className="field">
              <label htmlFor="day">Day</label>
              <select id="day" value={chosenDay} onChange={(e) => set({ requestedAt: days.get(e.target.value)?.[0]?.at ?? null })}>
                {[...days.keys()].map((d) => <option key={d} value={d}>{dayLabel(d, tz, status.date)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="time">Time</label>
              <select id="time" value={f.requestedAt} onChange={(e) => set({ requestedAt: e.target.value })}>
                {(days.get(chosenDay ?? '') ?? []).map((s) => <option key={s.at} value={s.at} disabled={s.remaining === 0}>{timeIn(s.at, tz)}{s.remaining === 0 ? ' (full)' : ''}</option>)}
              </select>
            </div>
          </div>
        )}
      </fieldset>
    </section>
  );
}

export function CloseButton({ onClick, className = '' }: { onClick(): void; className?: string }) {
  return (
    <button type="button" className={`icon-btn ${className}`.trim()} aria-label="Close" onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
    </button>
  );
}

function TrashIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" style={{ width: 16, height: 16 }}><path d="M4 6h12M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
