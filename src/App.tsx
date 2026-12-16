import { useEffect } from 'react';
import { ContentProvider, useContent } from './lib/content';
import { demo } from './lib/engine';
import { usePath } from './lib/router';
import { menu } from './lib/store';
import { Admin } from './site/Admin';
import { CartPage } from './site/Cart';
import { Checkout } from './site/Checkout';
import { Dough } from './site/Dough';
import { Layout } from './site/Layout';
import { Order } from './site/Order';
import { OrderPlaced, Track } from './site/Track';
import { MenuLink } from './site/ui';
import { Visit } from './site/Visit';

const TITLES: Record<string, string> = { '/': '', '/dough': 'Our dough', '/visit': 'Visit', '/cart': 'Your order', '/checkout': 'Checkout', '/order-placed': 'Order placed', '/track': 'Track your order', '/admin': 'Dashboard' };

function Title({ path }: { path: string }) {
  const name = useContent().text('brand.name');
  useEffect(() => {
    const t = TITLES[path];
    if (t === '') return; // the home page keeps index.html's title (the defaults carry the SEO)
    document.title = `${t ?? 'Not found'} · ${name}`;
  }, [path, name]);
  return null;
}

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/';
  // The menu and ordering status stay fresh: on every page change and, in the demo, whenever the dashboard edits them.
  useEffect(() => { void menu.load(); }, [path]);
  useEffect(() => demo?.subscribe(() => void menu.load()), []);
  if (path === '/admin') return <Admin />;
  const page = (() => {
    switch (path) {
      case '/': return <Order />;
      case '/dough': return <Dough />;
      case '/visit': return <Visit />;
      case '/cart': return <div className="wrap page"><CartPage /></div>;
      case '/checkout': return <div className="wrap page"><Checkout /></div>;
      case '/order-placed': return <div className="wrap page"><OrderPlaced /></div>;
      case '/track': return <div className="wrap page"><Track /></div>;
      default: return (
        <div className="wrap page not-found">
          <h1 className="page-title">Wrong turn.</h1>
          <p>This page does not exist. The pizza is on the menu.</p>
          <p style={{ marginTop: 28 }}><MenuLink className="btn btn-primary">See the menu</MenuLink></p>
        </div>
      );
    }
  })();
  return <ContentProvider><Title path={path} /><Layout>{page}</Layout></ContentProvider>;
}
