import { useEffect, useState, type ReactNode } from 'react';
import { House } from 'lucide-react';
import '@/styles/loading-scroll.css';

export function StartupScreen({ children }: { children: ReactNode }) {
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setStarting(false), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      {starting && (
        <div className="startup-screen" role="status">
          <div className="startup-brand" aria-hidden="true">
            <House />
            <span>FIXGO</span>
          </div>
          <span className="sr-only">Cargando FixGo…</span>
        </div>
      )}
      <div inert={starting}>{children}</div>
    </>
  );
}
