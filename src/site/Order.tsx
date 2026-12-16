// The home page is the order page: the turning pie, then the menu, then the oven and
// the room. Every name, price, size, option, allergen and "sold out" comes from the engine.
import { useEffect, useRef, useState } from 'react';
import type { Menu as MenuData, MenuCategory, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { Link } from '../lib/router';
import { menu } from '../lib/store';
import { Dial, MotionToggle, TurnClock, useMotionPause } from './Dial';
import { ItemSheet } from './ItemSheet';
import { inches, WithNumerals } from './Num';
import { OvenLine } from './OvenLine';
import { goTo, MenuLink, useUi } from './ui';

/** How wide the hero pizza is drawn: 88.5 % of the dial, which index.html's preload repeats. */
const PIE_SIZES = '(min-width: 1800px) 680px, (min-width: 960px) 40vw, (min-width: 560px) 390px, 72vw';
const isPizzaCategory = (c: MenuCategory) => (site.pizzaCategories as readonly string[]).includes(c.name);

export function Order() {
  const { menu: m, ordering, status, error } = useReadable(menu);
  const c = useContent();
  const ui = useUi();
  const [open, setOpen] = useState<MenuItem | null>(null);
  const ready = !!(m && ordering);

  // Arriving from another page's "Menu" link (/#menu): scroll once the menu is there.
  useEffect(() => {
    if (ready && location.hash === '#menu') requestAnimationFrame(() => goTo('menu', 'menu-h'));
  }, [ready]);

  return (
    <>
      <Hero />

      {c.on('special.show') && c.text('special.text') && (
        <aside className="special" aria-label={c.text('special.label') || 'News'}>
          <div className="wrap special-row">
            {c.text('special.label') && <span className="special-label">{c.text('special.label')}</span>}
            <p><WithNumerals text={c.text('special.text')} /></p>
          </div>
        </aside>
      )}

      <section id="menu" className="menu" aria-labelledby="menu-h">
        <div className="wrap menu-top">
          <h2 id="menu-h" className="h2" tabIndex={-1}>The menu</h2>
          <p className="menu-hint">Choose a pizza for its sizes and extras. Everything is made to order.</p>
        </div>
        {status === 'loading' && !m && <p role="status" className="wrap menu-state">Firing up the menu…</p>}
        {!ready && status !== 'loading' && (
          <div role="alert" className="wrap menu-state">
            <p className="problem">The menu could not be loaded{error ? ` (${error.code})` : ''}.</p>
            <button type="button" className="btn" onClick={() => void menu.load()}>Try again</button>
          </div>
        )}
        {m && ordering && (
          <>
            <Rail categories={m.categories} />
            <div className="wrap">
              {m.categories.map((cat) => (
                <section key={cat.id} id={`cat-${cat.id}`} className="cat" aria-labelledby={`h-${cat.id}`}>
                  <header className="cat-head">
                    <h3 id={`h-${cat.id}`} className="cat-name" tabIndex={-1}>{cat.name}</h3>
                    {cat.description && <p className="cat-desc"><WithNumerals text={inches(cat.description)} /></p>}
                    {servedWhen(cat) && <p className="cat-when">{servedWhen(cat)}</p>}
                  </header>
                  {isPizzaCategory(cat)
                    ? (cat.items.length === 1
                      ? <Feature item={cat.items[0]!} menu={m} onChoose={() => setOpen(cat.items[0]!)} />
                      : <ul className="pies">{cat.items.map((i) => <Pie key={i.id} item={i} menu={m} onChoose={() => setOpen(i)} />)}</ul>)
                    : <ul className="dishes">{cat.items.map((i) => <Dish key={i.id} item={i} menu={m} onChoose={() => setOpen(i)} />)}</ul>}
                </section>
              ))}
            </div>
          </>
        )}
      </section>

      <OvenBand />
      <VisitStrip />
      {open && m && <ItemSheet item={open} menu={m} pizza={m.categories.some((c) => isPizzaCategory(c) && c.items.some((i) => i.id === open.id))}
        onClose={(name) => { setOpen(null); if (name) ui.notifyAdded(name); }} />}
    </>
  );
}

function Hero() {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const pie = c.image('top.pie');
  const pic = picture(pie);
  const [paused, togglePause] = useMotionPause();
  const stone = picture({ path: 'photos/stone.jpg', w: 2000 });
  return (
    <section className="hero" aria-labelledby="hero-h">
      {/* The texture waits for the pie: lazy and low priority, so the hero picture alone is fetched first (C-19).
          The section's own limestone colour stands in until it arrives. */}
      {stone && <img className="hero-stone" src={stone.src} srcSet={stone.srcSet} sizes="100vw" alt="" aria-hidden="true" loading="lazy" fetchPriority="low" decoding="async" />}
      <div className="wrap hero-grid">
        <div className="hero-copy">
          {ordering && <OvenLine status={ordering} />}
          <h1 id="hero-h" className="display"><WithNumerals text={c.text('top.headline')} /></h1>
          {c.text('top.intro') && <p className="hero-intro">{c.text('top.intro')}</p>}
          <div className="hero-actions">
            <MenuLink className="btn btn-primary btn-lg">Start your order</MenuLink>
            <Link to="/dough" className="text-link">How we make the dough</Link>
          </div>
        </div>
        {pie && pic && (
          <figure className={`hero-pie${paused ? ' is-paused' : ''}`}>
            {/* The ring is the dial's square: the pie fills its inner 88.5 %, the ticks the rest. */}
            <div className="pie-ring">
              <div className="pie-shade" aria-hidden="true" />
              <div className="pie-spin">
                <picture>
                  {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={PIE_SIZES} />}
                  <img src={pic.src} srcSet={pic.srcSet} sizes={PIE_SIZES} alt={pie.alt} width={pie.w} height={pie.h} fetchPriority="high" />
                </picture>
              </div>
              <Dial className="pie-dial" hand />
            </div>
            <figcaption className="pie-caption">
              <span className="pie-timer"><MotionToggle paused={paused} onToggle={togglePause} /><TurnClock paused={paused} /></span>
              <span className="pie-caption-text">One turn every ninety seconds — as long as a pie stays in our oven.</span>
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

/** The sticky list of menu sections. It follows the reader down the page. */
function Rail({ categories }: { categories: MenuCategory[] }) {
  const [active, setActive] = useState(categories[0]?.id ?? '');
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (document.querySelector('.rail')?.getBoundingClientRect().bottom ?? 0) + 48;
      let current = categories[0]?.id ?? '';
      for (const cat of categories) {
        const el = document.getElementById(`cat-${cat.id}`);
        if (el && el.getBoundingClientRect().top <= line) current = cat.id;
      }
      setActive(current);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [categories]);
  // Keep the current section's name in view on a phone, where the rail scrolls sideways.
  useEffect(() => {
    const r = row.current;
    const link = r?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!r || !link) return;
    const left = link.offsetLeft - r.offsetLeft;
    if (left < r.scrollLeft || left + link.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollTo({ left: Math.max(0, left - 24), behavior: 'smooth' });
  }, [active]);
  return (
    <nav className="rail" aria-label="Menu sections">
      <div className="wrap rail-row" ref={row}>
        {categories.map((cat) => (
          <a key={cat.id} href={`#cat-${cat.id}`} data-cat={cat.id} aria-current={active === cat.id ? 'true' : undefined}
            onClick={(e) => { e.preventDefault(); goTo(`cat-${cat.id}`, `h-${cat.id}`); }}>
            {cat.name}<span className="rail-count num" aria-hidden="true">{cat.items.length}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function servedWhen(c: MenuCategory): string | null {
  if (!c.windows.length) return null;
  const days = [...new Set(c.windows.map((w) => w.weekday))];
  return `Served ${days.length === 7 ? 'daily' : days.map((d) => DAYS[d]).join(', ')}`;
}

function Prices({ item, menu: m }: { item: MenuItem; menu: MenuData }) {
  if (item.price !== null) return <p className="prices"><span className="pr"><span className="num">{price(item.price, m.currency)}</span></span></p>;
  return (
    <p className="prices">
      {item.variants.map((v) => (
        <span key={v.id} className={v.available ? 'pr' : 'pr is-gone'}>
          <span className="pr-size"><WithNumerals text={inches(v.name)} /></span>
          <span className="num">{price(v.price, m.currency)}</span>
          {!v.available && <span className="pr-note">sold out</span>}
        </span>
      ))}
    </p>
  );
}

function Marks({ item }: { item: MenuItem }) {
  const tags = item.dietaryTags.slice(0, 3);
  if (!tags.length) return null;
  return <p className="marks">{tags.map((t) => <span key={t.code} className={`mark mark--${t.code}`}>{t.label}</span>)}</p>;
}

function Pick({ item, onChoose, hint }: { item: MenuItem; onChoose(): void; hint: string }) {
  return (
    <button type="button" className="pick" disabled={!item.available} onClick={onChoose}>
      {item.name}<span className="sr-only">{item.available ? `, ${hint}` : ', sold out'}</span>
    </button>
  );
}

function Photo({ item, sizes }: { item: MenuItem; sizes: string }) {
  const path = itemImage(item);
  const pic = path ? picture({ path }) : null;
  return (
    <div className="pie-photo">
      {pic && <img src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt="" loading="lazy" decoding="async" width={1440} height={1440} />}
      {item.available ? <span className="plus" aria-hidden="true" /> : <span className="sold">Sold out</span>}
    </div>
  );
}

function Pie({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  return (
    <li className={item.available ? 'pie' : 'pie is-out'}>
      <Photo item={item} sizes="(min-width: 1100px) 330px, (min-width: 720px) 31vw, 46vw" />
      <h4 className="pie-name"><Pick item={item} onChoose={onChoose} hint="choose a size and add to your order" /></h4>
      <Marks item={item} />
      {item.description && <p className="pie-desc">{item.description}</p>}
      <Prices item={item} menu={m} />
    </li>
  );
}

function Feature({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  return (
    <div className={item.available ? 'feature' : 'feature is-out'}>
      <Photo item={item} sizes="(min-width: 1100px) 520px, (min-width: 720px) 46vw, 100vw" />
      <div>
        <h4 className="pie-name"><Pick item={item} onChoose={onChoose} hint="choose a size and add to your order" /></h4>
        <Marks item={item} />
        {item.description && <p className="pie-desc">{item.description}</p>}
        <Prices item={item} menu={m} />
        {item.available && <span className="btn btn-primary feature-cta" aria-hidden="true">Choose a size</span>}
      </div>
    </div>
  );
}

function Dish({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  // A dish with a photo (the house's signatures, or any the owner adds) shows it at the start of its row.
  const path = itemImage(item);
  const pic = path ? picture({ path }) : null;
  return (
    <li className={`dish${pic ? ' has-photo' : ''}${item.available ? '' : ' is-out'}`}>
      {pic && (
        <div className="dish-photo">
          <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 720px) 104px, 84px" alt="" loading="lazy" decoding="async" width={1440} height={1440} />
        </div>
      )}
      <div>
        <h4 className="dish-name"><Pick item={item} onChoose={onChoose} hint="add to your order" /></h4>
        <Marks item={item} />
        {item.description && <p className="dish-desc">{item.description}</p>}
      </div>
      <div className="dish-side">
        <Prices item={item} menu={m} />
        {item.available ? <span className="plus" aria-hidden="true" /> : <span className="sold">Sold out</span>}
      </div>
    </li>
  );
}

function OvenBand() {
  const c = useContent();
  const oven = c.image('dough.oven');
  const pic = picture(oven);
  return (
    <section className="band" aria-labelledby="band-h">
      <div className="band-text">
        <p className="eyebrow">The dough</p>
        <h2 id="band-h" className="h2"><WithNumerals text={c.text('dough.title')} /></h2>
        {c.text('dough.intro') && <p><WithNumerals text={c.text('dough.intro')} /></p>}
        <Link to="/dough" className="text-link">Read how we make it</Link>
      </div>
      {oven && pic && (
        <figure className="band-photo">
          <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 58vw, 100vw" alt={oven.alt} width={oven.w} height={oven.h} loading="lazy" decoding="async" />
        </figure>
      )}
    </section>
  );
}

function VisitStrip() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const room = c.image('visit.image');
  const pic = picture(room);
  const a = s?.business.address;
  return (
    <section className="wrap visit-strip" aria-labelledby="vs-h">
      <div className="visit-strip-grid">
        {room && pic && (
          <figure className="photo-frame vs-photo">
            <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 56vw, 100vw" alt={room.alt} width={room.w} height={room.h} loading="lazy" decoding="async" />
          </figure>
        )}
        <div className="vs-text">
          <p className="eyebrow">Visit</p>
          <h2 id="vs-h" className="h2">{c.text('visit.title')}</h2>
          {a && <address className="big-address"><WithNumerals text={a.line1 ?? ""} />{a.line2 ? <>, {a.line2}</> : null}<br />{[a.locality, a.region].filter(Boolean).join(', ')} <span className="num">{a.postcode}</span></address>}
          {s?.business.phone && <a className="num big-phone" href={`tel:${s.business.phone}`}>{phone(s.business.phone)}</a>}
          <Link to="/visit" className="text-link">Pickup, delivery areas and parking</Link>
        </div>
      </div>
    </section>
  );
}
