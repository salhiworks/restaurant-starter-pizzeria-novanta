// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
//
// Version 2 (2026-12-15, the redesign): `top.image` (a wide 3:2 photo) is retired
// for `top.pie` (a square pizza from above that turns in the hero); `dough.oven`,
// `dough.still`, `visit.image` and each dough step's `time` are new.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });

export const NOVANTA_CONTENT = defineSiteContent({
  starterId: 'pizzeria-novanta',
  version: 2,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the pizzeria appears in the header, the footer and the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Pizzeria name', help: 'Shown in the header, the footer and the browser tab.', default: 'Novanta Pizza', maxLength: 40, required: true },
        { id: 'brand.place', kind: 'text', label: 'Neighbourhood', help: 'A few words beside the name, like a street or a district.', default: 'Wickham Row · Providence', maxLength: 50 },
        {
          id: 'brand.accent', kind: 'color', label: 'Action colour', help: 'Used for what a customer can press (order buttons, the cart) and the oven clock’s hand. White text must stay readable on it.',
          default: '#b92d1b', contrastWith: '#ffffff', minContrast: 4.5,
          options: ['#b92d1b', '#2f5d3a', '#1d1a17', '#8a3b12'],
        },
      ],
    },
    {
      id: 'top',
      label: 'Top of the home page',
      description: 'The home page opens with this, then the menu.',
      fields: [
        { id: 'top.headline', kind: 'text', label: 'Headline', default: 'Ninety seconds at 905°F.', maxLength: 48, required: true, help: 'Short and loud. Numbers are set in the serif.' },
        {
          id: 'top.intro', kind: 'longText', label: 'Welcome text', help: 'Two or three sentences under the headline: what you make and how people get it.', maxLength: 260,
          default: 'Neapolitan pies from a wood oven on Wickham Row. Dough rested for 48 hours, tomatoes from Campania, cheese pulled every morning. Order for pickup, or we bring it to you.',
        },
        {
          id: 'top.pie', kind: 'image', label: 'Pizza from above',
          help: 'A whole pizza shot straight from above, square. It turns slowly at the top of the page. A cut-out on a transparent background looks best; a photo is shown as a circle.',
          minWidth: 1000, aspectRatio: 1, altRequired: true, required: true,
          default: photo('photos/pie.png', 'A margherita seen from above: blistered crust, tomato, fior di latte and basil', 1600, 1600),
        },
      ],
    },
    {
      id: 'special',
      label: 'Banner over the menu',
      description: 'One line for a special, a holiday or news. Switch it off when there is nothing to say.',
      visibility: 'special.show',
      fields: [
        { id: 'special.show', kind: 'toggle', label: 'Show the banner', help: 'Turn off to hide the banner above the menu without losing its words.', default: true },
        { id: 'special.label', kind: 'text', label: 'Tag', help: 'One or two words in the banner’s small badge, like “This weekend” or “New”.', default: 'This weekend', maxLength: 18 },
        { id: 'special.text', kind: 'text', label: 'Message', help: 'One sentence: what is special and when.', default: 'Pizza del forno is back: the oven crew’s pick, Friday to Sunday.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'dough',
      label: 'The dough page',
      description: 'The story page, also previewed on the home page. Three or four steps read best.',
      fields: [
        { id: 'dough.title', kind: 'text', label: 'Heading', default: 'Flour, water, salt, time.', maxLength: 48, required: true },
        {
          id: 'dough.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences above the timeline: what makes your dough yours.', maxLength: 400,
          default: 'Our dough takes two days and ninety seconds. Everything in between is patience — and a very hot oven.',
        },
        {
          id: 'dough.steps', kind: 'list', label: 'Steps', help: 'The dough page’s timeline, first step first. Up to six.', itemLabel: 'Step', min: 1, max: 6,
          fields: [
            { id: 'time', kind: 'text', label: 'When', help: 'A short time mark, like “Hour 48” or “90 seconds”.', default: '', maxLength: 14 },
            { id: 'title', kind: 'text', label: 'Title', default: '', maxLength: 40, required: true },
            { id: 'text', kind: 'longText', label: 'Text', default: '', maxLength: 240 },
          ],
          default: [
            { time: 'Hour 0', title: 'Mixed by hand', text: 'Soft wheat flour, cold water, sea salt and a pinch of yeast. Nothing else, ever.' },
            { time: 'Hour 48', title: 'Rested in the cold', text: 'Two days in the cold make the dough light, open and easy to digest.' },
            { time: 'Your order', title: 'Stretched to order', text: 'No rolling pin. Each ball is opened by hand when your order comes in.' },
            { time: '90 seconds', title: 'Into the fire', text: 'The oven runs at 905°F. The crust puffs, blisters and chars at the edge — that is the point.' },
          ],
        },
        {
          id: 'dough.still', kind: 'image', label: 'Opening picture', help: 'Wide: ingredients or a detail of the kitchen.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/still.jpg', 'San Marzano tomatoes, fior di latte, basil, olive oil, flour and salt on a stone counter', 1800, 1200),
        },
        {
          id: 'dough.oven', kind: 'image', label: 'The oven', help: 'Wide: the oven at work. Also shown on the home page.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/oven.jpg', 'A pizza blistering beside the flames in a tiled wood-fired oven, turned with a long peel', 2000, 1333),
        },
        {
          id: 'dough.image', kind: 'image', label: 'Picture', help: 'Upright, at the end of the dough page: a person at work, hands or a finished pie.', minWidth: 900, aspectRatio: 4 / 5, altRequired: true,
          default: photo('photos/dough.jpg', 'Hands pressing out a ball of pizza dough on a floured stone counter', 1200, 1500),
        },
      ],
    },
    {
      id: 'visit',
      label: 'The visit page',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Come by the oven.', maxLength: 48, required: true },
        {
          id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the room. Leave an empty line between paragraphs.', maxLength: 500,
          default: 'Pickup is at the counter by the door: give your name and order number. There are a few stools at the window if you can’t wait to get home.',
        },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Street parking on Wickham Row; free after 6 PM.', maxLength: 120 },
        {
          id: 'visit.image', kind: 'image', label: 'The room', help: 'Wide: the room, the counter or the front door.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/room.jpg', 'The pizzeria at dusk: a stone counter, window stools and the tiled oven glowing at the back', 2000, 1333),
        },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@novanta-pizza.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Allergens are listed on every pizza. Ask us if you are unsure — we will tell you honestly.', maxLength: 140 },
      ],
    },
  ],
});
