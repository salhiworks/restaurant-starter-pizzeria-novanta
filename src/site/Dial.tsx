// Ninety ticks: one for every second a pie spends in the oven. The same dial turns
// around the pizza at the top of the home page, marks an order's progress on the
// tracking page, and is the brand mark.
import { useEffect, useRef, useState } from 'react';

const TICKS = Array.from({ length: 90 }, (_, i) => i);

/**
 * The dial in a 200 × 200 box. `filled` (0–1) colours the ticks from the top, clockwise;
 * `hand` adds the oven clock's hand, which turns once every ninety seconds.
 */
export function Dial({ className, filled = 0, hand = false, inner = 90.5 }: { className?: string; filled?: number; hand?: boolean; inner?: number }) {
  const on = Math.round(Math.max(0, Math.min(1, filled)) * 90);
  return (
    <svg className={`dial${className ? ` ${className}` : ''}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      {TICKS.map((i) => {
        const major = i % 10 === 0;
        const a = (i / 90) * Math.PI * 2;
        const r1 = major ? inner : inner + 3.5;
        const r2 = 98.5;
        const sin = Math.sin(a), cos = Math.cos(a);
        return (
          <line key={i} className={`${major ? 'major' : ''}${i < on ? ' on' : ''}`.trim() || undefined}
            style={{ transitionDelay: `${i * 6}ms` }}
            x1={(100 + r1 * sin).toFixed(2)} y1={(100 - r1 * cos).toFixed(2)}
            x2={(100 + r2 * sin).toFixed(2)} y2={(100 - r2 * cos).toFixed(2)} />
        );
      })}
      {/* The hand is a long red tick just outside the pie: it never crosses the food. */}
      {hand && <g className="dial-hand"><line x1="100" y1={(100 - (inner - 3.5)).toFixed(2)} x2="100" y2="0.6" /></g>}
    </svg>
  );
}

/** Seconds into the current turn, as an oven timer would show them (0:00 → 1:29). Stops while paused. */
export function TurnClock({ paused = false }: { paused?: boolean }) {
  const [s, setS] = useState(0);
  const done = useRef(0); // milliseconds already turned before the last pause
  useEffect(() => {
    // With reduced motion the pie and the hand stand still at the top, so the clock stays at 0:00.
    if (paused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now() - done.current;
    const tick = () => { done.current = performance.now() - t0; setS(Math.floor(done.current / 1000) % 90); };
    const id = window.setInterval(tick, 250);
    return () => { tick(); window.clearInterval(id); };
  }, [paused]);
  return <span className="num pie-clock" aria-hidden="true">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}

const PAUSE_KEY = 'pizzeria-novanta:motion-paused';

/**
 * Whether the turning pie is paused (WCAG 2.2.2: motion that starts by itself and runs longer than
 * five seconds can be paused). The choice is remembered in this browser.
 */
export function useMotionPause(): [boolean, () => void] {
  const [paused, setPaused] = useState(() => { try { return window.localStorage.getItem(PAUSE_KEY) === '1'; } catch { return false; } });
  const toggle = () => setPaused((p) => {
    try { if (p) window.localStorage.removeItem(PAUSE_KEY); else window.localStorage.setItem(PAUSE_KEY, '1'); } catch { /* not remembered */ }
    return !p;
  });
  return [paused, toggle];
}

/** The pause / play button beside the oven clock: a small outlined disc, a 44 px target. */
export function MotionToggle({ paused, onToggle }: { paused: boolean; onToggle(): void }) {
  return (
    <button type="button" className="motion-toggle" aria-pressed={paused} onClick={onToggle}
      aria-label="Pause the turning pizza">
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        {paused ? <path d="M5.5 3.5v9l7-4.5z" fill="currentColor" /> : <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

/** The brand mark: a dial of thirty dashes with the clock's hand at ninety seconds (the top). */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="3.2" strokeDasharray="1.05 1.6727" />
      <path d="M16 16V4.5" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2.4" fill="currentColor" />
    </svg>
  );
}
