import { ArrowRight, Search, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CategoryDto, ServiceDto } from '@/contracts/types';

import { ServiceIllustration } from '@/components/domain/ServiceIllustration';
import { servicesUrl } from '@/lib/marketplace';

const trades = ['electricidad', 'plomeria', 'mantenimiento'] as const;
type Trade = (typeof trades)[number];

function tradeOf(category?: CategoryDto): Trade | undefined {
  return trades.find((trade) => category?.slug === trade);
}

export function TradeIllustration({ trade }: { trade?: Trade }) {
  return (
    <svg className="market-trade-art" viewBox="0 0 88 80" aria-hidden="true">
      <ellipse cx="46" cy="68" rx="28" ry="5" fill="currentColor" opacity=".13" />
      <circle cx="46" cy="37" r="31" fill="white" opacity=".39" />
      {trade === 'electricidad' ? (
        <>
          <path
            d="M25 22Q42 8 59 21Q70 32 58 45L54 54H35L31 44Q19 34 25 22Z"
            fill="#d8deef"
            stroke="#414a77"
            strokeWidth="2.5"
          />
          <path d="M37 54h15v8H37z" fill="#a9b4d0" stroke="#414a77" strokeWidth="2.5" />
          <path d="m48 23-9 13h7l-4 10 12-15h-8z" fill="#414a77" />
          <path d="M14 33h5m47 0h7M43 7v5" stroke="#596487" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : trade === 'plomeria' ? (
        <>
          <path
            d="M22 53V33a12 12 0 0 1 12-12h24a10 10 0 0 1 10 10v6H56v-4H34v20Z"
            fill="#b7c2dd"
            stroke="#414a77"
            strokeWidth="2.5"
          />
          <path
            d="M43 21v-8m-8 0h16M18 54h20v8H18z"
            stroke="#414a77"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M62 43c-3 5-6 8-6 12a6 6 0 0 0 12 0c0-4-3-7-6-12Z" fill="#586895" />
        </>
      ) : (
        <>
          <rect
            x="37"
            y="17"
            width="35"
            height="17"
            rx="6"
            fill="#d8deef"
            stroke="#414a77"
            strokeWidth="2.5"
            transform="rotate(25 54 25)"
          />
          <path
            d="m70 31 5 3-5 11-24-10-6 13"
            fill="none"
            stroke="#414a77"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="m35 45 9 4-8 19-9-4z"
            fill="#a9b4d0"
            stroke="#414a77"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="m20 18 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#586895" />
        </>
      )}
    </svg>
  );
}

export function CategoryTile({
  category,
  to,
  action,
}: {
  category: CategoryDto;
  to?: string;
  action?: string;
}) {
  const trade = tradeOf(category);
  return (
    <Link
      className={'market-category market-tone-' + (trade ?? 'default')}
      to={to ?? servicesUrl(category.id)}
    >
      <TradeIllustration trade={trade} />
      <span>{action ?? category.name}</span>
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function MarketplaceServiceCard({
  service,
  category,
  featured = false,
}: {
  service: ServiceDto;
  category?: CategoryDto;
  featured?: boolean;
}) {
  const trade = tradeOf(category);
  const params = new URLSearchParams({ categoryId: service.categoryId, serviceId: service.id });
  const action = featured ? 'Explorar categoría' : 'Solicitar este servicio';
  return (
    <article
      className={
        'market-service market-tone-' +
        (trade ?? 'default') +
        (featured && trade ? ' market-service-photo' : ' market-service-illustrated')
      }
    >
      <div className="market-service-copy">
        <p className="market-service-label">{category?.name ?? 'Servicio'}</p>
        <h3>{service.name}</h3>
        {!featured && (
          <p>{service.description ?? 'Servicio disponible bajo solicitud en FixGo.'}</p>
        )}
        <Link
          className="market-service-link"
          aria-label={action + ': ' + service.name}
          to={
            featured ? servicesUrl(service.categoryId) : '/client/requests/new?' + params.toString()
          }
        >
          {action} <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div className="market-service-media" aria-hidden="true">
        {featured && trade ? (
          <img
            src={'/premium/' + trade + '.webp'}
            alt=""
            width="400"
            height="714"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <ServiceIllustration name={service.name} />
        )}
      </div>
    </article>
  );
}

export function TechnicianAvatar({ name, portrait = false }: { name: string; portrait?: boolean }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      className={portrait ? 'market-avatar market-avatar-portrait' : 'market-avatar'}
      aria-hidden="true"
    >
      {portrait ? (
        <>
          <UserRound strokeWidth={1.5} />
          <span>{initials}</span>
        </>
      ) : (
        initials || <UserRound />
      )}
    </span>
  );
}

export function CatalogSearch({
  id,
  label,
  value,
  onChange,
  action,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  action: string;
  placeholder: string;
}) {
  return (
    <div className="market-search">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Search aria-hidden="true" size={20} />
      <input
        id={id}
        type="search"
        maxLength={100}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <button className="market-button" type="submit">
        {action}
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
