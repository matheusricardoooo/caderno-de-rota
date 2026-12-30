import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  MapPin,
  CalendarRange,
  Wallet,
  BookOpen,
  ImageDown,
  CheckCircle2,
  Sparkles,
  Compass,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  DashboardData,
  EarnedStamp,
  ExpenseCategory,
  StampCatalogItem,
} from '../types';
import {
  ExpenseDonutChart,
  PassportStampVisual,
  RingProgress,
  getCityImage,
} from '../components/VisualElements';
import {
  EXPENSE_CATEGORY_LABELS,
  formatBytes,
  formatCurrency,
} from '../utils/formatters';

export function DashboardPage() {
  const { user, requireAuthAction, setActiveTab } = useApp();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [earnedStamps, setEarnedStamps] = useState<EarnedStamp[]>([]);
  const [stampCatalog, setStampCatalog] = useState<StampCatalogItem[]>([]);
  const [stampFilter, setStampFilter] = useState<'all' | 'earned'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (user) {
      Promise.all([api.getDashboard(), api.listStamps()])
        .then(([dashData, stampsData]) => {
          setDashboard(dashData);
          setEarnedStamps(stampsData.earned);
          setStampCatalog(stampsData.catalog);
        })
        .catch(() => {
          setDashboard(null);
        })
        .finally(() => setLoading(false));
    } else {
      api
        .getStampsCatalog()
        .then((res) => {
          setStampCatalog(res.catalog);
          setEarnedStamps([]);
          setDashboard(null);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user]);

  const earnedByCode = useMemo(() => {
    const map = new Map<string, EarnedStamp>();
    for (const s of earnedStamps) {
      map.set(s.code, s);
    }
    return map;
  }, [earnedStamps]);

  const visibleStamps = useMemo(() => {
    if (stampFilter === 'earned') {
      return stampCatalog.filter((item) => earnedByCode.has(item.code));
    }
    return stampCatalog;
  }, [stampCatalog, stampFilter, earnedByCode]);

  const spendingDonutItems = useMemo(() => {
    if (!dashboard) return [];
    return Object.entries(dashboard.summary.spendingByCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([key, amount]) => ({
        key,
        label: EXPENSE_CATEGORY_LABELS[key as ExpenseCategory] ?? key,
        amount,
      }));
  }, [dashboard]);

  const rankProgressPct = dashboard
    ? Math.min(
        100,
        Math.round(
          (dashboard.summary.totalStamps / Math.max(1, dashboard.summary.rank.nextGoal)) * 100
        )
      )
    : 0;

  const activitiesPct =
    dashboard && dashboard.summary.totalPlannedActivities > 0
      ? (dashboard.summary.totalCompletedActivities / dashboard.summary.totalPlannedActivities) *
        100
      : 0;

  const budgetPct =
    dashboard && dashboard.summary.totalPlannedBudget > 0
      ? (dashboard.summary.totalSpent / dashboard.summary.totalPlannedBudget) * 100
      : 0;

  return (
    <section aria-labelledby="dashboard-title">
      <div className="page-header">
        <h1 id="dashboard-title" className="page-title">
          Painel do Turista & Passaporte de Selos
        </h1>
        <p className="page-subtitle">
          Visualize suas viagens, carimbos de passaporte conquistados, gráficos financeiros e
          memórias registradas.
        </p>
      </div>

      {loading ? (
        <div className="card">Carregando seu painel...</div>
      ) : !user || !dashboard ? (
        <div className="card-stack">
          <div className="passport-hero">
            <span className="hero-eyebrow">
              <Compass size={15} aria-hidden="true" />
              Passaporte Digital • Caderno de Rota
            </span>
            <h2 style={{ margin: 0, fontSize: '1.45rem', color: '#ffffff' }}>
              Colecione carimbos de cada destino que você visitar
            </h2>
            <p style={{ margin: 0, color: '#e2e8f0' }}>
              Entre ou teste a conta demonstração para acompanhar seus gráficos de viagens, cidades
              visitadas, gastos por categoria e sua coleção de selos.
            </p>
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  requireAuthAction(
                    'Entre ou crie sua conta gratuita para acompanhar seu painel e colecionar selos de viagem.',
                    () => {}
                  )
                }
              >
                <Sparkles size={18} aria-hidden="true" />
                Acessar meu painel / Testar conta demo
              </button>
            </div>
          </div>

          <div className="card card-stack">
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Selos disponíveis para conquistar ({stampCatalog.length})
            </h2>
            <div className="grid-2">
              {stampCatalog.slice(0, 6).map((s) => (
                <PassportStampVisual
                  key={s.code}
                  title={s.title}
                  description={s.description}
                  cityName={s.cityName}
                  category={s.category}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="card-stack">
          {/* Cartão Visual de Passaporte do Viajante */}
          <div className="passport-hero">
            <div className="row-between">
              <div>
                <span className="hero-eyebrow" style={{ marginBottom: 6 }}>
                  <Award size={15} aria-hidden="true" />
                  Passaporte de {user.name}
                </span>
                <h2 style={{ margin: '6px 0 0', fontSize: '1.5rem', color: '#ffffff' }}>
                  {dashboard.summary.rank.label}
                </h2>
              </div>
              <span className="visual-pill visual-pill-price">
                <Award size={16} aria-hidden="true" />
                {dashboard.summary.totalStamps} / {dashboard.summary.totalAvailableStamps} selos
              </span>
            </div>

            <div className="card-stack" style={{ gap: 6 }}>
              <div className="row-between" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                <span>
                  Progresso para o próximo nível ({dashboard.summary.totalStamps} de{' '}
                  {dashboard.summary.rank.nextGoal} selos)
                </span>
                <span>{rankProgressPct}%</span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={rankProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="progress-fill"
                  style={{ width: `${rankProgressPct}%`, background: '#38bdf8' }}
                />
              </div>
            </div>
          </div>

          {/* 3 Gráficos Circulares (Ring Gauges SVG) */}
          <div className="ring-grid">
            <RingProgress
              percent={rankProgressPct}
              label="Selos no passaporte"
              valueText={`${dashboard.summary.totalStamps} selos`}
              subtext={`Meta atual: ${dashboard.summary.rank.nextGoal} selos`}
              tone="primary"
            />
            <RingProgress
              percent={activitiesPct}
              label="Passeios concluídos"
              valueText={`${dashboard.summary.totalCompletedActivities}/${dashboard.summary.totalPlannedActivities}`}
              subtext={`${dashboard.summary.totalTrips} ${
                dashboard.summary.totalTrips === 1 ? 'viagem' : 'viagens'
              } no roteiro`}
              tone="success"
            />
            <RingProgress
              percent={Math.min(100, budgetPct)}
              label="Uso do orçamento"
              valueText={formatCurrency(dashboard.summary.totalSpent)}
              subtext={`Orçado: ${formatCurrency(dashboard.summary.totalPlannedBudget)}`}
              tone={budgetPct > 100 ? 'danger' : 'accent'}
            />
          </div>

          {/* KPIs rápidos complementares */}
          <div className="stats-grid">
            <div className="card">
              <div className="row-wrap" style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                <CalendarRange size={16} aria-hidden="true" />
                <span>Viagens</span>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                {dashboard.summary.totalTrips}
              </div>
            </div>

            <div className="card">
              <div className="row-wrap" style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                <MapPin size={16} aria-hidden="true" />
                <span>Cidades</span>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                {dashboard.summary.citiesCount}
              </div>
            </div>

            <div className="card">
              <div className="row-wrap" style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                <BookOpen size={16} aria-hidden="true" />
                <span>Diários</span>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                {dashboard.summary.totalJournalEntries}
              </div>
            </div>

            <div className="card">
              <div className="row-wrap" style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                <ImageDown size={16} aria-hidden="true" />
                <span>Economia fotos</span>
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4 }}>
                {formatBytes(dashboard.summary.bytesSavedByCompression)}
              </div>
            </div>
          </div>

          {/* Cidades visitadas com miniatura fotográfica + Gráfico Donut de Gastos */}
          <div className="grid-2">
            <div className="card card-stack">
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.08rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <MapPin size={18} aria-hidden="true" />
                Cidades no seu passaporte
              </h3>
              {dashboard.summary.cities.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  Crie um cronograma ou marque um lugar como visitado para adicionar cidades.
                </p>
              ) : (
                <div className="grid-2" style={{ gap: 10 }}>
                  {dashboard.summary.cities.map((c) => (
                    <div
                      key={c}
                      className="city-photo-card"
                      style={{ minHeight: 88, cursor: 'default' }}
                    >
                      <img
                        src={getCityImage(undefined, c)}
                        alt=""
                        aria-hidden="true"
                        className="city-photo-img"
                      />
                      <div className="city-photo-scrim" aria-hidden="true" />
                      <div className="city-photo-meta">
                        <strong style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={14} aria-hidden="true" /> {c}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dashboard.summary.totalPhotos > 0 && (
                <div className="alert alert-success">
                  <ImageDown size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>
                    A compressão de fotos já economizou{' '}
                    <strong>{formatBytes(dashboard.summary.bytesSavedByCompression)}</strong> nas
                    suas {dashboard.summary.totalPhotos} fotos!
                  </span>
                </div>
              )}
            </div>

            <div className="card card-stack">
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.08rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Wallet size={18} aria-hidden="true" />
                Distribuição de gastos
              </h3>
              {spendingDonutItems.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  Nenhum gasto lançado ainda. Acesse a aba Planejar para começar.
                </p>
              ) : (
                <ExpenseDonutChart
                  items={spendingDonutItems}
                  total={dashboard.summary.totalSpent}
                />
              )}
            </div>
          </div>

          {/* Coleção Visual de Carimbos de Passaporte */}
          <div className="card card-stack">
            <div className="row-between">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Carimbos de Viagem</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Cada lugar visitado ou marco atingido carimba o seu passaporte digital.
                </p>
              </div>
              <div className="chip-group">
                <button
                  type="button"
                  className={`chip ${stampFilter === 'all' ? 'selected' : ''}`}
                  aria-pressed={stampFilter === 'all'}
                  onClick={() => setStampFilter('all')}
                >
                  Todos ({stampCatalog.length})
                </button>
                <button
                  type="button"
                  className={`chip ${stampFilter === 'earned' ? 'selected' : ''}`}
                  aria-pressed={stampFilter === 'earned'}
                  onClick={() => setStampFilter('earned')}
                >
                  Conquistados ({earnedStamps.length})
                </button>
              </div>
            </div>

            {visibleStamps.length === 0 ? (
              <div className="card-stack">
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  Você ainda não conquistou selos neste filtro. Explore lugares e clique em “Visitei
                  • Ganhar Selo”!
                </p>
                <div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab('explorar')}
                  >
                    Ir para Explorar
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid-2">
                {visibleStamps.map((item) => {
                  const earned = earnedByCode.get(item.code);
                  return (
                    <PassportStampVisual
                      key={item.code}
                      title={item.title}
                      description={item.description}
                      cityName={item.cityName}
                      category={item.category}
                      earnedAt={earned?.earnedAt}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
