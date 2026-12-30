import { useMemo, useState } from 'react';
import {
  CloudRain,
  Search,
  Sparkles,
  Check,
  Plane,
  Compass,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  HERO_IMAGE,
  PlaceShowcaseCard,
  getCityImage,
} from '../components/VisualElements';
import { CATEGORY_LABELS, formatCurrency } from '../utils/formatters';

export function ExplorePage() {
  const {
    cities,
    places,
    activityOptions,
    restaurantOptions,
    selectedCityId,
    setSelectedCityId,
    rainMode,
    toggleRainMode,
    openAddToTrip,
    requireAuthAction,
    setActiveTab,
    notify,
    notifyStamp,
    catalogLoading,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('all');
  const [restaurantFilter, setRestaurantFilter] = useState('all');
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? cities[0],
    [cities, selectedCityId]
  );

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      if (selectedCityId && p.cityId !== selectedCityId) return false;
      if (rainMode && !p.isIndoor) return false;
      if (activityFilter !== 'all' && p.activityType !== activityFilter) return false;
      if (restaurantFilter !== 'all' && p.restaurantType !== restaurantFilter) return false;
      if (q) {
        const text = `${p.name} ${p.neighborhood} ${p.description}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [places, selectedCityId, rainMode, activityFilter, restaurantFilter, query]);

  async function handleClaimStamp(placeId: string, placeName: string) {
    requireAuthAction(
      `Entre ou crie sua conta gratuita para registrar sua visita a "${placeName}" e ganhar o selo de viagem.`,
      async () => {
        setClaimingId(placeId);
        try {
          const res = await api.claimPlaceStamp(placeId);
          if (res.newlyEarned) {
            notifyStamp(res.stamp);
          } else {
            notify(`Você já possui o selo "${res.stamp.title}".`);
          }
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Não foi possível resgatar o selo.');
        } finally {
          setClaimingId(null);
        }
      }
    );
  }

  return (
    <section aria-labelledby="explore-title">
      {/* Banner Visual Hero */}
      <div className="hero-banner">
        <img
          src={HERO_IMAGE}
          alt="Paisagem costeira brasileira ao entardecer"
          className="hero-banner-img"
        />
        <div className="hero-banner-overlay" aria-hidden="true" />
        <div className="hero-banner-content">
          <span className="hero-eyebrow">
            <Compass size={15} aria-hidden="true" />
            Caderno de Rota • Navegação livre sem cadastro
          </span>
          <h1 id="explore-title">Tudo o que você precisa para viajar, em um só lugar</h1>
          <p>
            Descubra atrações reais, ative o Modo Chuva para passeios cobertos, planeje custos e
            monte seu roteiro sob medida.
          </p>
          <div className="row-wrap" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setActiveTab('roteiros')}
            >
              <Sparkles size={18} aria-hidden="true" />
              Montar cronograma
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={toggleRainMode}
            >
              <CloudRain size={18} aria-hidden="true" />
              {rainMode ? 'Desativar Modo Chuva' : 'Testar Modo Chuva'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveTab('planejar')}
            >
              <Plane size={18} aria-hidden="true" />
              Passagens & Hotéis
            </button>
          </div>
        </div>
      </div>

      {/* Seletor visual de cidades em cartões-postais */}
      <div style={{ marginBottom: 14 }}>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Escolha seu destino</h2>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {cities.length} cidades disponíveis no protótipo
          </span>
        </div>

        <div className="city-cards-grid" role="group" aria-label="Cidades disponíveis">
          {cities.map((city) => {
            const isSelected = selectedCityId === city.id;
            return (
              <button
                key={city.id}
                type="button"
                className={`city-photo-card ${isSelected ? 'selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedCityId(city.id)}
              >
                <img
                  src={getCityImage(city.id)}
                  alt=""
                  aria-hidden="true"
                  className="city-photo-img"
                />
                <div className="city-photo-scrim" aria-hidden="true" />
                {isSelected && (
                  <span className="city-selected-pill">
                    <Check size={12} aria-hidden="true" />
                    Ativa
                  </span>
                )}
                <div className="city-photo-meta">
                  <strong>{city.name}</strong>
                  <span>{city.stateOrCountry}</span>
                  <span>~{formatCurrency(city.avgDailyBudget)}/dia</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Destaque da cidade selecionada */}
      {selectedCity && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="row-between">
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
                {selectedCity.name} — {selectedCity.stateOrCountry}
              </h2>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
                {selectedCity.description}
              </p>
            </div>
            <div className="row-wrap">
              <span className="badge badge-neutral">
                Média diária: {formatCurrency(selectedCity.avgDailyBudget)}
              </span>
              <span className="badge badge-neutral">Melhor época: {selectedCity.bestSeason}</span>
            </div>
          </div>
        </div>
      )}

      {/* Banner Modo Chuva (Requisito 2) */}
      {rainMode ? (
        <div className="rain-banner" role="region" aria-label="Modo Chuva ativo">
          <div className="row-between">
            <div className="row-wrap">
              <CloudRain size={24} aria-hidden="true" />
              <strong style={{ fontSize: '1.05rem' }}>
                Modo Chuva ativo em {selectedCity?.name ?? 'sua cidade'}
              </strong>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={toggleRainMode}>
              Ver todas as atrações
            </button>
          </div>
          <p>{selectedCity?.rainTip}</p>
          <p style={{ fontSize: '0.9rem' }}>
            Exibindo <strong>{filteredPlaces.length}</strong>{' '}
            {filteredPlaces.length === 1
              ? 'opção que não é a céu aberto'
              : 'opções que não são a céu aberto'}
            .
          </p>
        </div>
      ) : (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <CloudRain size={22} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="row-between" style={{ flex: 1 }}>
            <span>
              <strong>Choveu durante a viagem?</strong> Ative o Modo Chuva para ver apenas museus,
              mercados, cafés e atrações cobertas na cidade.
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={toggleRainMode}>
              Ativar Modo Chuva
            </button>
          </div>
        </div>
      )}

      {/* Barra de filtros */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="grid-3">
          <div className="field">
            <label htmlFor="explore-search">Buscar lugar ou bairro</label>
            <input
              id="explore-search"
              className="input"
              placeholder="Ex.: museu, café, centro..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="explore-activity">Tipo de atividade</label>
            <select
              id="explore-activity"
              className="select"
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
            >
              <option value="all">Todas as atividades</option>
              {activityOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="explore-restaurant">Tipo de restaurante</label>
            <select
              id="explore-restaurant"
              className="select"
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
            >
              <option value="all">Qualquer restaurante</option>
              {restaurantOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid de Cards Imersivos com Imagens Reais dos Locais */}
      {catalogLoading ? (
        <div className="card">Carregando sugestões de lugares...</div>
      ) : filteredPlaces.length === 0 ? (
        <div className="card card-stack">
          <div className="row-wrap">
            <Search size={20} aria-hidden="true" />
            <strong>Nenhum lugar encontrado com estes filtros.</strong>
          </div>
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setQuery('');
                setActivityFilter('all');
                setRestaurantFilter('all');
              }}
            >
              Limpar filtros
            </button>
          </div>
        </div>
      ) : (
        <div className="showcase-grid">
          {filteredPlaces.map((place) => (
            <PlaceShowcaseCard
              key={place.id}
              place={place}
              categoryLabel={CATEGORY_LABELS[place.category] ?? place.category}
              rainModeActive={rainMode}
              primaryLabel="Adicionar ao roteiro"
              onPrimaryClick={() => openAddToTrip(place)}
              secondaryLabel={claimingId === place.id ? 'Registrando...' : 'Visitei • Selo'}
              secondaryDisabled={claimingId === place.id}
              onSecondaryClick={() => handleClaimStamp(place.id, place.name)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
