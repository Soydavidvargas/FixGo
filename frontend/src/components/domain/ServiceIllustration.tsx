import { normalizeSearch } from '@/lib/marketplace';

const toolbox = [
  'M26 48h35a5 5 0 0 1 5 5v15H21V53a5 5 0 0 1 5-5Zm6 0v-7h23v7M21 58h45m-28 0v5h10v-5',
  'm27 39-7-19 8-3 8 19m14-2 5-12 7-1-1 8-5 7',
] as const;
const illustrations: Record<string, readonly string[]> = {
  luminarias: [
    'M23 35a19 19 0 1 1 34 12l-5 8H32l-5-8a19 19 0 0 1-4-12Z',
    'M34 56v9h16v-9m-13 10v4h10v-4M42 6v6M16 18l5 5m47-5-5 5M10 37h7m49 0h7',
    'm41 29-5 10h7l-2 10 9-14h-7l2-6',
  ],
  tomacorrientes: [
    'M22 14h40a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z',
    'M25 42a17 17 0 1 0 34 0 17 17 0 1 0-34 0',
    'M36 39v5m12-5v5m-6 7h.1',
  ],
  'fallas electricas': [
    'M43 14 64 50H44l-9 20-4-28H20z',
    'M67 15v12m-6-6h12M16 60v10m-5-5h10',
    'M49 20 29 39h13l-2 15 14-19H43z',
  ],
  'mantenimiento electrico': [
    'M17 23h43a6 6 0 0 1 6 6v34H17zM23 16h32v7m-28 13h11m-11 11h11m-11 11h11',
    'M48 35h10v8H48zm0 15h10v8H48zM12 65h60',
    'm39 9-8 8h7l-3 9 10-12h-7l3-5',
  ],
  fugas: [
    'M42 14c-10 15-20 25-20 36a20 20 0 0 0 40 0c0-11-10-21-20-36Z',
    'M30 51c0 6 4 11 10 12m21-40 5-8 5 8a5 5 0 0 1-10 0Z',
  ],
  griferia: [
    'M37 34V20h17a10 10 0 0 1 10 10v9h-9v-7H46v9m-21 0h23v10H25zm4 10v17h15V51M38 20h-9m4 0v-8',
    'M60 45c-5 7-7 10-7 13a7 7 0 1 0 14 0c0-3-2-6-7-13Z',
  ],
  'destape de tuberias': [
    'M13 24h31v19a11 11 0 0 0 22 0V31h8v13a19 19 0 0 1-38 0V32H13z',
    'M13 20v16m12-16v16m39-9h12m-12 8h12M14 55h12m-6-6v12m5 8h10',
  ],
  sanitarios: [
    'M18 18h24v25H18zM18 25h24m-18 6h6',
    'M42 36h25a4 4 0 0 1 0 8H42m-21 0h47c-1 11-10 16-19 16H38v9h22m-33 0h11',
  ],
  pintura: [
    'M22 18h33a7 7 0 0 1 0 14H22a7 7 0 0 1 0-14Z',
    'M61 24h7v15L45 49v9m-5 0h10v13H40zM19 18v14M15 54l4-5m3 13 6-3',
  ],
  'montaje de muebles': [
    'M17 21h50v42H17zm25 0v42m-25-9h50m-44 9v5m38-5v5m-28-32v7m18-7v7',
    'm12 18 4-6 5 4m47 0 5-4 4 6',
  ],
  puertas: ['M19 69h50M24 15h36v54H24zm7 5 22 4v45H31zm14 25h.1', 'M65 26h5m-3-3v6M15 35h5m-2-3v6'],
  'mantenimiento general': toolbox,
};

export function ServiceIllustration({ name }: { name: string }) {
  const drawing = illustrations[normalizeSearch(name)] ?? toolbox;
  return (
    <svg className="premium-service-art" viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="35" fill="white" opacity=".51" />
      <ellipse cx="42" cy="73" rx="25" ry="4" fill="currentColor" opacity=".12" />
      <g
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {drawing.map((line, index) => (
          <path
            key={line}
            d={line}
            fill={index === 0 ? 'var(--market-art-fill, #c2b6fa)' : 'none'}
          />
        ))}
      </g>
    </svg>
  );
}
