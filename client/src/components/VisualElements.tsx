import React from 'react';
import {
  Landmark,
  Trees,
  Utensils,
  Mountain,
  ShoppingBag,
  Music,
  Sparkles,
  CloudRain,
  Award,
  BookOpen,
  Wallet,
  Compass,
  Plane,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { EarnedStamp, PlaceCategory } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

export const HERO_IMAGE = '/images/hero-travel.jpg';

export const CITY_IMAGES: Record<string, string> = {
  'rio-de-janeiro': '/images/city-rio.jpg',
  'sao-paulo': '/images/city-sp.jpg',
  florianopolis: '/images/city-floripa.jpg',
  salvador: '/images/city-salvador.jpg',
  gramado: '/images/city-gramado.jpg',
  recife: '/images/city-recife.jpg',
};

export function getCityImage(cityId?: string, cityName?: string): string {
  if (cityId && CITY_IMAGES[cityId]) return CITY_IMAGES[cityId];
  if (cityName) {
    const lower = cityName.toLowerCase();
    if (lower.includes('rio')) return CITY_IMAGES['rio-de-janeiro'];
    if (lower.includes('paulo')) return CITY_IMAGES['sao-paulo'];
    if (lower.includes('florian')) return CITY_IMAGES['florianopolis'];
    if (lower.includes('salvador')) return CITY_IMAGES['salvador'];
    if (lower.includes('gramado')) return CITY_IMAGES['gramado'];
    if (lower.includes('recife')) return CITY_IMAGES['recife'];
  }
  return HERO_IMAGE;
}

export function getPlaceImage(placeId: string): string {
  return `/images/places/${placeId}.jpg`;
}

const CATEGORY_THEMES: Record<
  PlaceCategory,
  {
    bg: string;
    accent: string;
    label: string;
    Icon: React.ComponentType<{ size?: number }>;
  }
> = {
  cultura: {
    bg: 'linear-gradient(135deg, #0b4f6c 0%, #1e3a8a 100%)',
    accent: '#bae6fd',
    label: 'Cultura & História',
    Icon: Landmark,
  },
  natureza: {
    bg: 'linear-gradient(135deg, #14532d 0%, #0f766e 100%)',
    accent: '#bbf7d0',
    label: 'Natureza & Paisagens',
    Icon: Trees,
  },
  gastronomia: {
    bg: 'linear-gradient(135deg, #9a3412 0%, #b45309 100%)',
    accent: '#fed7aa',
    label: 'Gastronomia',
    Icon: Utensils,
  },
  aventura: {
    bg: 'linear-gradient(135deg, #065f46 0%, #0b4f6c 100%)',
    accent: '#a7f3d0',
    label: 'Aventura & Trilhas',
    Icon: Mountain,
  },
  compras: {
    bg: 'linear-gradient(135deg, #6b21a8 0%, #1e3a8a 100%)',
    accent: '#e9d5ff',
    label: 'Compras & Feiras',
    Icon: ShoppingBag,
  },
  vida_noturna: {
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%)',
    accent: '#ddd6fe',
    label: 'Vida Noturna',
    Icon: Music,
  },
  familia: {
    bg: 'linear-gradient(135deg, #0369a1 0%, #0b4f6c 100%)',
    accent: '#e0f2fe',
    label: 'Família & Lazer',
    Icon: Sparkles,
  },
};

export function getCategoryIcon(category: PlaceCategory) {
  return CATEGORY_THEMES[category]?.Icon ?? Compass;
}

export function PlaceCardBanner({
  cityId,
  category,
  isIndoor,
  priceText,
}: {
  cityId: string;
  category: PlaceCategory;
  isIndoor: boolean;
  priceText: string;
}) {
  const theme = CATEGORY_THEMES[category] ?? CATEGORY_THEMES.cultura;
  const Icon = theme.Icon;
  const bgImg = getCityImage(cityId);

  return (
    <div className="place-visual-banner" style={{ backgroundImage: `${theme.bg}` }}>
      <img src={bgImg} alt="" aria-hidden="true" className="place-visual-bg-img" />
      <div className="place-visual-overlay" style={{ background: theme.bg }} />
      <div className="place-visual-content">
        <div className="place-visual-icon-wrap" aria-hidden="true">
          <Icon size={24} />
        </div>
        <div className="place-visual-badges">
          <span className="visual-pill">
            {isIndoor ? <CloudRain size={14} aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
            {isIndoor ? 'Coberto • Bom na chuva' : 'Ao ar livre'}
          </span>
          <span className="visual-pill visual-pill-price">{priceText}</span>
        </div>
      </div>
    </div>
  );
}

export function RingProgress({
  percent,
  label,
  valueText,
  subtext,
  tone = 'primary',
}: {
  percent: number;
  label: string;
  valueText: string;
  subtext: string;
  tone?: 'primary' | 'success' | 'danger' | 'accent';
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === 'danger'
      ? 'var(--danger)'
      : tone === 'success'
        ? 'var(--success)'
        : tone === 'accent'
          ? 'var(--brand-accent)'
          : 'var(--brand-primary)';

  return (
    <div className="ring-card">
      <div className="ring-svg-wrap" aria-hidden="true">
        <svg viewBox="0 0 88 88" width="84" height="84">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="var(--surface-subtle)"
            strokeWidth="9"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 44 44)"
          />
        </svg>
        <span className="ring-center-text">{Math.round(clamped)}%</span>
      </div>
      <div className="ring-info">
        <span className="ring-label">{label}</span>
        <strong className="ring-value">{valueText}</strong>
        <span className="ring-subtext">{subtext}</span>
      </div>
    </div>
  );
}

// Okabe-Ito color-blind-safe palette for charts
const CHART_COLORS = [
  '#0B4F6C', // Deep Ocean Blue
  '#D97706', // Warm Amber
  '#0F766E', // Deep Teal
  '#7C3AED', // Vivid Violet
  '#BE185D', // Deep Rose
  '#334155', // Slate
  '#15803D', // Forest Green
];

export function ExpenseDonutChart({
  items,
  total,
}: {
  items: { key: string; label: string; amount: number }[];
  total: number;
}) {
  if (items.length === 0 || total <= 0) return null;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="donut-layout">
      <div className="donut-wrap" aria-hidden="true">
        <svg viewBox="0 0 140 140" width="150" height="150">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--surface-subtle)"
            strokeWidth="20"
          />
          {items.map((item, idx) => {
            const fraction = item.amount / total;
            const dash = fraction * circumference;
            const offset = -cumulative * circumference;
            cumulative += fraction;
            return (
              <circle
                key={item.key}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth="20"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
                transform="rotate(-90 70 70)"
              />
            );
          })}
        </svg>
        <div className="donut-center">
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Total</span>
          <strong style={{ fontSize: '0.92rem' }}>{formatCurrency(total)}</strong>
        </div>
      </div>

      <ul className="donut-legend" aria-label="Distribuição de gastos por categoria">
        {items.map((item, idx) => {
          const pct = Math.round((item.amount / total) * 100);
          return (
            <li key={item.key} className="donut-legend-item">
              <span
                className="legend-dot"
                style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                aria-hidden="true"
              />
              <span className="legend-label">{item.label}</span>
              <strong className="legend-value">
                {formatCurrency(item.amount)} ({pct}%)
              </strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FlightRouteVisual({
  origin,
  destination,
  departureTime,
  arrivalTime,
  duration,
  stops,
}: {
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
}) {
  return (
    <div className="flight-route-visual">
      <div className="flight-endpoint">
        <span className="flight-time">{departureTime}</span>
        <span className="flight-code">{origin}</span>
      </div>

      <div className="flight-track" aria-label={`Duração ${duration}, ${stops === 0 ? 'voo direto' : `${stops} conexão`}`}>
        <span className="flight-duration">{duration}</span>
        <div className="flight-line-row" aria-hidden="true">
          <span className="flight-dot" />
          <span className="flight-dashed" />
          <Plane size={18} className="flight-plane-icon" />
          <span className="flight-dashed" />
          <span className="flight-dot" />
        </div>
        <span className="flight-stops">
          {stops === 0 ? 'Voo direto' : `${stops} conexão`}
        </span>
      </div>

      <div className="flight-endpoint" style={{ textAlign: 'right' }}>
        <span className="flight-time">{arrivalTime}</span>
        <span className="flight-code">{destination}</span>
      </div>
    </div>
  );
}

function getStampIcon(category: EarnedStamp['category']) {
  switch (category) {
    case 'chuva':
      return CloudRain;
    case 'diario':
      return BookOpen;
    case 'financeiro':
      return Wallet;
    case 'cidade':
      return Compass;
    case 'marco':
      return Sparkles;
    default:
      return Award;
  }
}

export function PassportStampVisual({
  title,
  description,
  cityName,
  category,
  earnedAt,
}: {
  title: string;
  description: string;
  cityName: string;
  category: EarnedStamp['category'];
  earnedAt?: string;
}) {
  const earned = Boolean(earnedAt);
  const Icon = getStampIcon(category);

  return (
    <div className={`passport-stamp-card ${earned ? 'is-earned' : 'is-locked'}`}>
      <div className="stamp-emblem-wrap" aria-hidden="true">
        <div className={`stamp-seal ${earned ? 'seal-earned' : 'seal-locked'}`}>
          <div className="stamp-seal-inner">
            <span className="stamp-seal-city">{cityName.slice(0, 14)}</span>
            <Icon size={24} />
            <span className="stamp-seal-status">
              {earned ? 'CARIMBADO' : 'BLOQUEADO'}
            </span>
          </div>
        </div>
      </div>

      <div className="stamp-details">
        <div className="row-between">
          <strong style={{ fontSize: '1rem' }}>{title}</strong>
          {earned ? (
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} aria-hidden="true" />
          ) : (
            <Lock size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
          )}
        </div>
        <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {description}
        </p>
        <div style={{ marginTop: 6, fontSize: '0.78rem', fontWeight: 700, color: earned ? 'var(--brand-primary)' : 'var(--text-muted)' }}>
          {earned && earnedAt ? `Conquistado em ${formatDate(earnedAt)}` : `Destino: ${cityName}`}
        </div>
      </div>
    </div>
  );
}


const SHOWCASE_TONES: Record<PlaceCategory, string> = {
  cultura: 'linear-gradient(180deg, rgba(11, 28, 44, 0.08) 0%, rgba(11, 37, 56, 0.38) 42%, rgba(9, 34, 52, 0.92) 70%, rgba(7, 25, 39, 0.98) 100%)',
  natureza: 'linear-gradient(180deg, rgba(12, 32, 24, 0.08) 0%, rgba(14, 45, 33, 0.4) 42%, rgba(11, 41, 28, 0.92) 70%, rgba(8, 30, 20, 0.98) 100%)',
  gastronomia: 'linear-gradient(180deg, rgba(36, 19, 12, 0.08) 0%, rgba(52, 27, 15, 0.42) 42%, rgba(44, 21, 12, 0.92) 70%, rgba(30, 14, 8, 0.98) 100%)',
  aventura: 'linear-gradient(180deg, rgba(10, 32, 34, 0.08) 0%, rgba(11, 48, 48, 0.4) 42%, rgba(9, 42, 42, 0.92) 70%, rgba(6, 29, 31, 0.98) 100%)',
  compras: 'linear-gradient(180deg, rgba(28, 17, 42, 0.08) 0%, rgba(40, 24, 58, 0.42) 42%, rgba(33, 19, 49, 0.92) 70%, rgba(22, 13, 34, 0.98) 100%)',
  vida_noturna: 'linear-gradient(180deg, rgba(20, 16, 44, 0.08) 0%, rgba(31, 23, 64, 0.45) 42%, rgba(24, 18, 52, 0.93) 70%, rgba(16, 11, 36, 0.98) 100%)',
  familia: 'linear-gradient(180deg, rgba(10, 30, 48, 0.08) 0%, rgba(12, 45, 72, 0.4) 42%, rgba(10, 39, 64, 0.92) 70%, rgba(7, 27, 46, 0.98) 100%)',
};

export interface PlaceShowcaseCardProps {
  place: {
    id: string;
    cityId: string;
    name: string;
    category: PlaceCategory;
    isIndoor: boolean;
    rainFriendlyReason?: string;
    avgCost: number;
    durationMinutes: number;
    neighborhood: string;
    description: string;
    accessibilityNotes: string;
    stampTitle: string;
  };
  categoryLabel: string;
  rainModeActive?: boolean;
  primaryLabel: string;
  onPrimaryClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
  secondaryDisabled?: boolean;
  badgeText?: string;
  compact?: boolean;
}

export function PlaceShowcaseCard({
  place,
  categoryLabel,
  rainModeActive = false,
  primaryLabel,
  onPrimaryClick,
  secondaryLabel,
  onSecondaryClick,
  secondaryDisabled = false,
  badgeText,
  compact = false,
}: PlaceShowcaseCardProps) {
  const [imgSrc, setImgSrc] = React.useState(() => getPlaceImage(place.id));

  React.useEffect(() => {
    setImgSrc(getPlaceImage(place.id));
  }, [place.id]);

  const priceText = place.avgCost === 0 ? 'Gratuito' : formatCurrency(place.avgCost);
  const toneGradient = SHOWCASE_TONES[place.category] ?? SHOWCASE_TONES.cultura;

  return (
    <article className={`showcase-card ${compact ? 'showcase-compact' : ''} ${badgeText ? 'showcase-selected' : ''}`}>
      <img
        src={imgSrc}
        alt={`Foto real de ${place.name}`}
        className="showcase-bg-img"
        loading="lazy"
        onError={() => {
          const fallback = getCityImage(place.cityId);
          if (imgSrc !== fallback) setImgSrc(fallback);
        }}
      />
      <div className="showcase-scrim" style={{ background: toneGradient }} aria-hidden="true" />

      {/* Topo limpo com badge de clima/seleção e botão discreto de selo */}
      <div className="showcase-top">
        <span className="showcase-top-pill">
          {place.isIndoor ? (
            <>
              <CloudRain size={13} aria-hidden="true" /> Coberto
            </>
          ) : (
            <>
              <Sparkles size={13} aria-hidden="true" /> Ao ar livre
            </>
          )}
        </span>

        <div className="row-wrap" style={{ gap: 6 }}>
          {badgeText && <span className="showcase-selected-pill">{badgeText}</span>}
          {secondaryLabel && onSecondaryClick && (
            <button
              type="button"
              className="showcase-secondary-btn"
              disabled={secondaryDisabled}
              onClick={onSecondaryClick}
              title={`Resgatar selo ${place.stampTitle}`}
            >
              <Award size={14} aria-hidden="true" />
              <span>{secondaryLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Base do card inspirada na referência: pontos •••, título + preço, descrição, tags e CTA branco */}
      <div className="showcase-body">
        <div className="showcase-dots" aria-hidden="true">
          <span className="dot active" />
          <span className="dot" />
          <span className="dot" />
        </div>

        <div className="showcase-title-row">
          <h3 className="showcase-title">{place.name}</h3>
          <span className="showcase-price-pill">{priceText}</span>
        </div>

        <p className="showcase-desc">
          {rainModeActive && place.isIndoor && place.rainFriendlyReason
            ? `${place.rainFriendlyReason} ${place.description}`
            : place.description}
        </p>

        {!compact && (
          <p className="showcase-a11y">
            <strong>Acessibilidade:</strong> {place.accessibilityNotes}
          </p>
        )}

        <div className="showcase-tags">
          <span className="showcase-tag">{categoryLabel}</span>
          <span className="showcase-tag">{place.neighborhood}</span>
          <span className="showcase-tag">~{place.durationMinutes} min</span>
        </div>

        <button type="button" className="showcase-cta-btn" onClick={onPrimaryClick}>
          {primaryLabel}
        </button>
      </div>
    </article>
  );
}
