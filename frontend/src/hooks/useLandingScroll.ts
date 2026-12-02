import { useEffect, useRef, useState } from 'react';

export function useLandingScroll() {
  const landingRef = useRef<HTMLDivElement>(null);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const root = landingRef.current;
    if (root && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target instanceof HTMLElement) {
              entry.target.dataset.inView = String(entry.isIntersecting);
            }
          }
        },
        { rootMargin: '0px 0px 48px 0px' },
      );
      // El contenido puede llegar después de la primera respuesta de la API.
      function observeSections() {
        if (!root) return;
        for (const section of root.querySelectorAll(':scope > section:not(.market-hero)')) {
          observer.observe(section);
        }
      }
      observeSections();
      const changes = new MutationObserver(observeSections);
      changes.observe(root, { childList: true });

      return () => {
        changes.disconnect();
        observer.disconnect();
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    const update = () => setShowBackTop(window.scrollY > 560);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function backToTop() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
  }

  return { landingRef, showBackTop, backToTop };
}
