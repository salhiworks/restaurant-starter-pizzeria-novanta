// What every page can ask of the layout: open the order drawer, say an item was added,
// and take the customer to the menu (from any page).
import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import { navigate } from '../lib/router';

export type Ui = { openCart(): void; notifyAdded(name: string): void };
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Layout>');
  return ui;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls to a section and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string, focusId?: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  return true;
}

/** To the menu: a scroll on the home page, a page change (then a scroll) anywhere else. */
export function goToMenu() {
  if (location.pathname === '/' && goTo('menu', 'menu-h')) return;
  navigate('/#menu');
}

export function MenuLink({ className, children, onClick }: { className?: string; children: ReactNode; onClick?(): void }) {
  return (
    <a href="/#menu" className={className} onClick={(e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      onClick?.();
      goToMenu();
    }}>{children}</a>
  );
}
