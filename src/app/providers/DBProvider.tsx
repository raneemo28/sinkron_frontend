import React, { ReactNode, useEffect, useState } from 'react';
import { initializeDatabase } from '../../db/client';

export function DBProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await initializeDatabase();
      } catch (e) {
        console.error('Failed to initialize database:', e);
      } finally {
        if (!cancelled) {
          setReady(true);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return null;
  }

  return <>{children}</>;
}