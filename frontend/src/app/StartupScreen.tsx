import { useEffect, useState, type ReactNode } from 'react';
import { House } from 'lucide-react';
import { LoadingState } from '@/components/domain/LoadingState';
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
        <div className="startup-screen">
          <div className="startup-panel">
            <p className="startup-brand">
              <House aria-hidden="true" size={24} /> FixGo
            </p>
            <LoadingState label="Cargando FixGo…" rows={3} />
          </div>
        </div>
      )}
      <div inert={starting}>{children}</div>
    </>
  );
}
