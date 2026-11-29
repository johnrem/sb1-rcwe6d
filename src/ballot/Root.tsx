import { useEffect, useState } from 'react';
import { BallotApp } from './BallotApp';
import { AdminApp } from './AdminApp';

/** /ballot is the fan page; /ballot#admin is the producer page. */
export function Root() {
  const [admin, setAdmin] = useState(() => window.location.hash === '#admin');
  useEffect(() => {
    const on = () => setAdmin(window.location.hash === '#admin');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return admin ? <AdminApp /> : <BallotApp />;
}
