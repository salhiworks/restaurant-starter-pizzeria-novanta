import type { OrderingStatus } from '@profitstudio/restaurant-engine';
import { timeIn } from '../lib/format';
import { WithNumerals } from './Num';

/**
 * The oven line: whether orders are taken right now and how long they take.
 * The engine decides every word's facts; this only phrases them.
 */
export function ovenWords(s: OrderingStatus): { tone: 'open' | 'wait' | 'off'; head: string; detail: string } {
  const tz = s.timeZone;
  const pickup = s.methods.pickup.enabled ? `Pickup in about ${s.methods.pickup.prepMinutes}\u00a0min` : null;
  const delivery = s.methods.delivery.enabled ? `delivery about ${s.methods.delivery.prepMinutes}\u00a0min` : null;
  const times = [pickup, delivery].filter(Boolean).join(' · ');
  if (s.mode === 'off') return { tone: 'off', head: 'Online ordering is off', detail: 'Call us, or come by the counter.' };
  if (s.mode === 'paused') {
    return { tone: 'wait', head: 'Orders paused', detail: `${s.pauseMessage || 'We paused online orders for a moment.'}${s.pauseUntil ? ` Back around ${timeIn(s.pauseUntil, tz)}.` : ''}` };
  }
  if (s.openNow) return { tone: 'open', head: 'Oven open', detail: `${times}${s.currentWindowEnds ? ` · orders until ${timeIn(s.currentWindowEnds, tz)}` : ''}` };
  return {
    tone: 'wait', head: 'Oven cooling',
    detail: s.nextOpenAt ? `Opens ${timeIn(s.nextOpenAt, tz, true)}${s.scheduling.daysAhead > 0 || s.scheduling.laterToday ? ' — order ahead now' : ''}` : 'Closed for now',
  };
}

export function OvenLine({ status, compact = false }: { status: OrderingStatus; compact?: boolean }) {
  const w = ovenWords(status);
  return (
    <p className={`oven ${w.tone}${compact ? ' compact' : ''}`} role="status">
      <span className="oven-dot" aria-hidden="true" />
      <strong>{w.head}</strong>
      <span className="oven-detail"><WithNumerals text={w.detail} /></span>
    </p>
  );
}
