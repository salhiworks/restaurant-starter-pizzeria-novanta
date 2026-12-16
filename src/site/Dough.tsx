// The story page: two days and ninety seconds, told as the time marks they are.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import type { ImageValue } from '@profitstudio/restaurant-engine';
import { useContent } from '../lib/content';
import { picture } from '../lib/images';
import { menu } from '../lib/store';
import { WithNumerals } from './Num';
import { MenuLink } from './ui';

function Photo({ img, sizes, className, eager = false }: { img: ImageValue | null; sizes: string; className: string; eager?: boolean }) {
  const pic = picture(img);
  if (!img || !pic) return null;
  return (
    <figure className={`photo-frame ${className}`}>
      <img src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt={img.alt} width={img.w} height={img.h} loading={eager ? undefined : 'lazy'} decoding="async" />
    </figure>
  );
}

export function Dough() {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const steps = c.list('dough.steps');
  const prep = ordering?.methods.pickup.enabled ? ordering.methods.pickup.prepMinutes : null;
  return (
    <div className="story">
      <section className="wrap story-head" aria-labelledby="story-h">
        <div>
          <p className="eyebrow">The dough</p>
          <h1 id="story-h" className="display"><WithNumerals text={c.text('dough.title')} /></h1>
          {c.text('dough.intro') && <p className="lede"><WithNumerals text={c.text('dough.intro')} /></p>}
        </div>
        <Photo img={c.image('dough.still')} sizes="(min-width: 1000px) 56vw, 100vw" className="story-still" eager />
      </section>

      <section className="wrap" aria-label="How the dough is made">
        <ol className="story-steps" style={{ ['--n' as string]: Math.min(steps.length, 4) }}>
          {steps.map((s, i) => (
            <li key={i} className="story-step">
              <p className="story-time">{s.time ? <WithNumerals text={String(s.time)} /> : null}</p>
              <h2>{String(s.title ?? '')}</h2>
              {s.text ? <p><WithNumerals text={String(s.text)} /></p> : null}
            </li>
          ))}
        </ol>
      </section>

      <Photo img={c.image('dough.oven')} sizes="100vw" className="story-oven" />

      <section className="wrap story-close" aria-labelledby="close-h">
        <Photo img={c.image('dough.image')} sizes="(min-width: 900px) 40vw, 100vw" className="story-close-photo" />
        <div className="story-close-text">
          <h2 id="close-h" className="h2">Ready when you are.</h2>
          {prep !== null && <p className="lede"><WithNumerals text={`Order now and your pie is out of the oven in about ${prep} minutes.`} /></p>}
          <MenuLink className="btn btn-primary btn-lg">Order a pie</MenuLink>
        </div>
      </section>
    </div>
  );
}
