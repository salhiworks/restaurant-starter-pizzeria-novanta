// Where and when. The address, phone, today's status, weekly hours and delivery areas are the
// engine's (restaurant settings); only the words around them are content.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { picture } from '../lib/images';
import { menu } from '../lib/store';
import { WithNumerals } from './Num';
import { OvenLine } from './OvenLine';
import { MenuLink } from './ui';
import { WeekHours } from './WeekHours';

export function Visit() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const a = s?.business.address;
  const zones = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  const room = c.image('visit.image');
  const pic = picture(room);
  return (
    <div className="visit">
      <section className="wrap visit-head" aria-labelledby="visit-h">
        <p className="eyebrow">Visit</p>
        <h1 id="visit-h" className="display">{c.text('visit.title')}</h1>
        {s && <OvenLine status={s} />}
      </section>
      {room && pic && (
        <figure className="photo-frame visit-photo">
          <img src={pic.src} srcSet={pic.srcSet} sizes="100vw" alt={room.alt} width={room.w} height={room.h} decoding="async" />
        </figure>
      )}
      <div className="wrap visit-grid">
        <section aria-labelledby="where" className="visit-col">
          <h2 id="where" className="eyebrow">Where</h2>
          {a && <address className="big-address">{s?.business.name}<br /><WithNumerals text={a.line1 ?? ""} />{a.line2 && <>, {a.line2}</>}<br />{[a.locality, a.region].filter(Boolean).join(', ')} <span className="num">{a.postcode}</span></address>}
          {s?.business.phone && <a href={`tel:${s.business.phone}`} className="num big-phone">{phone(s.business.phone)}</a>}
          {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
          <WeekHours headClass="eyebrow" />
        </section>
        <section aria-labelledby="pickup" className="visit-col">
          <h2 id="pickup" className="eyebrow">Pickup</h2>
          {c.text('visit.body').split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          {s?.methods.pickup.enabled && <p><WithNumerals text={`Ready in about ${s.methods.pickup.prepMinutes} minutes after we accept your order.`} /></p>}
          <MenuLink className="btn btn-primary">Order for pickup</MenuLink>
        </section>
        {s && (
          <section aria-labelledby="delivery" className="visit-col">
            <h2 id="delivery" className="eyebrow">Delivery</h2>
            {zones.length === 0
              ? <p>We are not delivering right now. Pickup is always on while the oven is.</p>
              : (
                <>
                  <p><WithNumerals text={`About ${s.methods.delivery.prepMinutes} minutes, to these areas:`} /></p>
                  <ul className="zones">
                    {zones.map((z) => (
                      <li key={z.id}>
                        <span className="zone-name">{z.name}</span>
                        <span className="zone-fee num">{z.fee ? price(z.fee, s.currency) : 'Free'}</span>
                        {z.minimum ? <span className="zone-min">Minimum order <span className="num">{price(z.minimum, s.currency)}</span></span> : null}
                      </li>
                    ))}
                  </ul>
                </>
              )}
          </section>
        )}
      </div>
    </div>
  );
}
