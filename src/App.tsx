import { useEffect, useState } from 'react';
import { Home } from './pages/Home';
import { EventPage } from './pages/Event';
import { GuestPage } from './pages/Guest';
import { Archive } from './pages/Archive';
import { Public2026 } from './pages/Public2026';
import { api } from './api';

export function App() {
  const [, section, param] = location.pathname.split('/');
  const [needsPasscode, setNeedsPasscode] = useState(false);
  useEffect(() => {
    void api<{ needsPasscode: boolean }>('/config')
      .then(c => setNeedsPasscode(c.needsPasscode))
      .catch(() => {});
  }, []);

  if (section === '2026') return <Public2026 />;
  if (section === 'g' && param) return <GuestPage code={param} />;
  if (section === 'events' && param) return <EventPage id={param} />;
  if (section === 'archive') return <Archive />;
  return <Home needsPasscode={needsPasscode} />;
}
