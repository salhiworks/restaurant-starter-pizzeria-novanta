// Choosing a pizza: size, extras within the engine's limits, the base, a note.
// A drawer from the right on larger screens, a sheet from the bottom on phones (one
// <dialog>, styled by CSS). The engine's selection controller checks every rule;
// this only shows them.
import { useEffect, useRef, useState } from 'react';
import type { Menu as MenuData, MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { money, price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { cart } from '../lib/store';
import { CloseButton } from './Cart';
import { inches, WithNumerals } from './Num';

export function ItemSheet({ item, menu: m, pizza, onClose }: { item: MenuItem; menu: MenuData; pizza: boolean; onClose(added: string | null): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const sel = useItemSelection(item);
  const [attempt, setAttempt] = useState(0);
  const added = useRef(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  // After a refused "Add", bring the first problem into view and give it focus.
  useEffect(() => {
    if (!attempt) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [attempt]);
  const add = () => {
    const line = sel.selection.confirm();
    if (!line) { setAttempt((n) => n + 1); return; }
    cart.add(line);
    added.current = true;
    ref.current?.close();
  };
  const tried = attempt > 0;
  // The engine refuses a sized item without a size; say so beside the sizes.
  const sizeMissing = tried && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  const path = itemImage(item);
  const pic = path ? picture({ path }) : null;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  return (
    <dialog ref={ref} className={`drawer sheet ${pic ? 'has-photo' : 'no-photo'}`} aria-labelledby="sheet-title"
      onClose={() => onClose(added.current ? item.name : null)}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <form className="panel" method="dialog" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <CloseButton className="sheet-close" onClick={() => ref.current?.close()} />
        <div className="panel-scroll">
          <div className={pic ? 'sheet-photo' : 'sheet-photo sheet-photo--none'}>
            {pic && <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 1100px) 680px, (min-width: 720px) 560px, 100vw" alt="" width={1440} height={1440} />}
          </div>
          <div className="sheet-body">
            <div>
              <h2 id="sheet-title" className="sheet-title">{item.name}</h2>
              {item.dietaryTags.length > 0 && <p className="marks">{item.dietaryTags.map((t) => <span key={t.code} className={`mark mark--${t.code}`}>{t.label}</span>)}</p>}
              {item.description && <p className="sheet-desc">{item.description}</p>}
              {item.allergenInfo === 'provided'
                ? (item.allergens.length > 0
                  ? <p className="sheet-allergens"><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}</p>
                  : <p className="sheet-allergens">No listed allergens.</p>)
                : <p className="sheet-allergens">Allergen information not provided — ask us before you order.</p>}
            </div>

            {item.variants.length > 0 && (
              <fieldset aria-invalid={sizeMissing ? true : undefined} aria-describedby={sizeMissing ? 'size-problem' : undefined}>
                <legend className="opt-head"><span className="opt-name">Size</span><span className="opt-rule">Choose one</span></legend>
                <div className="seg">
                  {item.variants.map((v) => (
                    <label key={v.id} className="seg-opt">
                      <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} />
                      <span className="seg-name"><WithNumerals text={inches(v.name)} /></span>
                      <span className={v.available ? 'seg-sub num' : 'seg-sub'}>{v.available ? price(v.price, m.currency) : 'Sold out'}</span>
                    </label>
                  ))}
                </div>
                {sizeMissing && <p id="size-problem" className="problem opt-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}

            {sel.groups.map((g) => (
              <fieldset key={g.group.id} aria-describedby={g.problem ? g.ids.problem : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend id={g.ids.legend} className="opt-head"><span className="opt-name">{g.group.name}</span><span id={g.ids.rule} className="opt-rule">{g.rule}</span></legend>
                <div className="chips">
                  {g.group.options.map((o) => (
                    <label key={o.id} className="chip">
                      <input type={g.control} name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} />
                      <svg className="chip-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      <span>{o.name}</span>
                      {!o.available ? <span className="chip-price">sold out</span> : o.priceDelta ? <span className="chip-price"><span className="sign">+</span>{price(o.priceDelta, m.currency)}</span> : null}
                    </label>
                  ))}
                </div>
                {g.problem && <p id={g.ids.problem} className="problem opt-problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            ))}

            {item.allowInstructions && (
              <div className="field">
                <label htmlFor="sheet-note">{pizza ? 'Note for the oven' : 'Note for the kitchen'} <span className="field-opt">(optional)</span></label>
                <textarea id="sheet-note" maxLength={200} rows={2} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} placeholder={pizza ? 'Well done, cut in eight…' : 'Anything we should know?'} />
              </div>
            )}
          </div>
        </div>
        {tried && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem sheet-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
        <div className="panel-foot">
          <div className="qty" role="group" aria-label="Quantity">
            <button type="button" className="icon-btn" aria-label="One fewer" disabled={sel.quantity <= 1} onClick={() => sel.selection.setQuantity(sel.quantity - 1)}>−</button>
            <output aria-live="polite">{sel.quantity}</output>
            <button type="button" className="icon-btn" aria-label="One more" disabled={sel.quantity >= item.maxQuantity} onClick={() => sel.selection.setQuantity(sel.quantity + 1)}>+</button>
          </div>
          <button type="submit" className="btn btn-primary sheet-add">
            <span>Add to order</span>
            {total !== null && <span className="num">{money(total, m.currency)}</span>}
          </button>
        </div>
      </form>
    </dialog>
  );
}
