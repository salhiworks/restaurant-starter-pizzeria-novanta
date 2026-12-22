# Making Novanta Pizza yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices, what is sold out, opening and ordering
  hours, closures, delivery areas, payment methods, tax, pausing orders.**
  The website shows them as the dashboard sets them.
- **Allergens** are set per item. An item should list everything its choices can
  bring too (a milk, a dip, an extra, a bread), as "may contain" when it depends
  on the choice. The demo's menu is fictional: enter what your own recipes hold.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and colour:* the pizzeria's name, its neighbourhood line, and the
    action colour (four choices, each checked against white text).
  - *Top of the home page:* the headline, the welcome text and the turning
    pizza ("Pizza from above": a square picture taken straight above one
    pizza, at least 1000 px wide).
  - *Banner over the menu:* one line for a special or news; switch it off when
    there is nothing to say.
  - *The dough page:* heading, introduction, three or four steps, and three
    pictures (the opening still life, the oven, the hands).
  - *The visit page:* heading, text, how to get here, and the room.
  - *Footer:* links (email, social) and the small print.

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **Pictures that are files, not fields:** `public/photos/stone.jpg` (the
  stone surface behind the top of the home page) and `public/photos/share.jpg`
  (the link preview, 1200 × 630). The stone also has smaller `.webp` copies
  beside it (`stone.960w.webp`, `stone.1440w.webp`, `stone.2000w.webp`):
  replace those too, at the same widths.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is Novanta's dial.
- **The big pizza cards:** `src/content/site.ts` names the menu categories
  shown as large pizza cards (`Rosse`, `Bianche`, `Weekend pie`); every other
  category is a compact list. If you rename those categories in the
  dashboard, rename them here too.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The
  action colour comes from the dashboard; the rest is set there. Words are
  Archivo, numbers (prices, sizes, times, the temperature) are Bodoni Moda,
  both self-hosted from `@fontsource-variable`.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px up,
  and no motion when the visitor asks for reduced motion (the turning pizza and
  the clock then stand still).
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
