// What the starter keeps fixed. The owner edits the rest from the dashboard's
// Website page (./schema.ts); the menu, prices, hours and ordering rules come
// from the engine. Fictional business.
export const site = {
  starterId: 'pizzeria-novanta',
  locale: 'en-US',
  /** The engine's menu categories shown as big pizza cards (the rest are compact rows). */
  pizzaCategories: ['Rosse', 'Bianche', 'Weekend pie'],
} as const;
