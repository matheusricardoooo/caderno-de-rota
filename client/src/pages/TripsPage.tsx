import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  CloudRain,
  Sun,
  CheckCircle2,
  Circle,
  Trash2,
  RefreshCw,
  Calendar,
  Wallet,
  Utensils,
  Compass,
  Award,
  Check,
  MapPin,
  Clock,
  ArrowLeft,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  ActivityType,
  Place,
  PlaceCategory,
  RestaurantType,
  TripDay,
  TripPace,
} from '../types';
import {
  PlaceShowcaseCard,
  getCategoryIcon,
  getCityImage,
} from '../components/VisualElements';
import { CATEGORY_LABELS, formatCurrency, formatDate } from '../utils/formatters';

interface ManualPick {
  id: string;
  dayNumber: number;
  time: string;
  place: Place;
}

function buildClientDateRange(startDate: string, endDate: string): string[] {
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [new Date().toISOString().slice(0, 10)];
  }
  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < 14) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates.length > 0 ? dates : [startDate];
}

export function TripsPage() {
  const {
    user,
    cities,
    places,
    restaurantOptions,
    activityOptions,
    trips,
    refreshTrips,
    rainMode,
    toggleRainMode,
    selectedCityId,
    requireAuthAction,
    notify,
    notifyStamp,
    newTripTrigger,
  } = useApp();

  const [viewMode, setViewMode] = useState<'my_trips' | 'builder'>(
    trips.length > 0 ? 'my_trips' : 'builder'
  );
  const [openedTripId, setOpenedTripId] = useState<string | null>(null);

  // Builder form state
  const today = new Date().toISOString().slice(0, 10);
  const inThreeDays = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  const [builderMode, setBuilderMode] = useState<'automatico' | 'manual'>('automatico');
  const [title, setTitle] = useState('');
  const [cityId, setCityId] = useState(selectedCityId || 'rio-de-janeiro');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(inThreeDays);
  const [budget, setBudget] = useState('1500');
  const [pace, setPace] = useState<TripPace>('equilibrado');
  const [selectedRestaurants, setSelectedRestaurants] = useState<RestaurantType[]>([
    'regional',
    'cafeteria',
  ]);
  const [selectedActivities, setSelectedActivities] = useState<ActivityType[]>([
    'cultura_museus',
    'gastronomia',
  ]);
  const [preferIndoorOnly, setPreferIndoorOnly] = useState(false);

  // Manual builder destination suggestions & selected picks
  const [manualPicks, setManualPicks] = useState<ManualPick[]>([]);
  const [manualTargetDay, setManualTargetDay] = useState(1);
  const [manualTargetTime, setManualTargetTime] = useState('10:00');
  const [manualSuggestionCategory, setManualSuggestionCategory] = useState<string>('all');

  // Guest / quick preview state
  const [preview, setPreview] = useState<{
    cityName: string;
    days: TripDay[];
    estimatedTotalCost: number;
    budgetNote: string;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [savingTrip, setSavingTrip] = useState(false);

  // Manual add item to saved trip
  const [addDayNumber, setAddDayNumber] = useState(1);
  const [manualTitle, setManualTitle] = useState('');
  const [manualTime, setManualTime] = useState('10:00');
  const [manualCategory, setManualCategory] = useState<PlaceCategory>('cultura');
  const [manualIndoor, setManualIndoor] = useState(true);
  const [manualCost, setManualCost] = useState('0');
  const [manualNotes, setManualNotes] = useState('');

  // Rain mode swap selector state
  const [swappingItemId, setSwappingItemId] = useState<string | null>(null);

  useEffect(() => {
    if (openedTripId && !trips.some((t) => t.id === openedTripId)) {
      setOpenedTripId(null);
    }
  }, [trips, openedTripId]);

  useEffect(() => {
    if (newTripTrigger > 0) {
      setViewMode('builder');
    }
  }, [newTripTrigger]);

  const builderDates = useMemo(
    () => buildClientDateRange(startDate, endDate),
    [startDate, endDate]
  );

  // Keep manualTargetDay within date range
  useEffect(() => {
    if (manualTargetDay > builderDates.length) {
      setManualTargetDay(1);
    }
  }, [builderDates.length, manualTargetDay]);

  // Clear picks from a different city when destination changes
  useEffect(() => {
    setManualPicks((prev) => prev.filter((p) => p.place.cityId === cityId));
  }, [cityId]);

  const selectedCityObj = useMemo(
    () => cities.find((c) => c.id === cityId) ?? cities[0],
    [cities, cityId]
  );

  // Destination-based suggestions for Manual mode
  const manualDestinationSuggestions = useMemo(() => {
    return places.filter((p) => {
      if (p.cityId !== cityId) return false;
      if (rainMode && !p.isIndoor) return false;
      if (manualSuggestionCategory !== 'all' && p.category !== manualSuggestionCategory) {
        return false;
      }
      return true;
    });
  }, [places, cityId, rainMode, manualSuggestionCategory]);

  const manualPicksTotalCost = useMemo(
    () => manualPicks.reduce((sum, p) => sum + p.place.avgCost, 0),
    [manualPicks]
  );

  const activeTrip = useMemo(
    () => (openedTripId ? trips.find((t) => t.id === openedTripId) ?? null : null),
    [trips, openedTripId]
  );

  const indoorAlternativesForTrip = useMemo(() => {
    if (!activeTrip) return [];
    return places.filter((p) => p.cityId === activeTrip.cityId && p.isIndoor);
  }, [activeTrip, places]);

  // Suggestions for an already-saved trip (places in that city not yet scheduled)
  const savedTripSuggestions = useMemo(() => {
    if (!activeTrip) return [];
    const existingIds = new Set(
      activeTrip.days.flatMap((d) => d.items.map((i) => i.placeId).filter(Boolean))
    );
    return places.filter((p) => {
      if (p.cityId !== activeTrip.cityId) return false;
      if (rainMode && !p.isIndoor) return false;
      return !existingIds.has(p.id);
    });
  }, [activeTrip, places, rainMode]);

  function toggleRestaurant(id: RestaurantType) {
    setSelectedRestaurants((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleActivity(id: ActivityType) {
    setSelectedActivities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddManualPick(place: Place) {
    const safeDay = Math.min(manualTargetDay, builderDates.length);
    setManualPicks((prev) => [
      ...prev,
      {
        id: `${place.id}_${Date.now()}_${Math.random()}`,
        dayNumber: safeDay,
        time: manualTargetTime,
        place,
      },
    ]);
    notify(`"${place.name}" adicionado ao Dia ${safeDay} do seu cronograma manual!`);
  }

  function handleRemoveManualPick(pickId: string) {
    setManualPicks((prev) => prev.filter((p) => p.id !== pickId));
  }

  async function handleGeneratePreview() {
    setLoadingPreview(true);
    try {
      const data = await api.previewItinerary({
        cityId,
        startDate,
        endDate,
        budget: Number(budget) || 1200,
        preferences: {
          restaurantTypes: selectedRestaurants,
          activityTypes: selectedActivities,
          pace,
        },
        rainMode: preferIndoorOnly || rainMode,
      });
      setPreview(data);
      notify('Prévia do cronograma gerada com suas preferências!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao gerar prévia.');
    } finally {
      setLoadingPreview(false);
    }
  }

  async function executeSaveTrip() {
    setSavingTrip(true);
    try {
      const city = cities.find((c) => c.id === cityId);
      const res = await api.createTrip({
        title: title.trim() || `Viagem para ${city?.name ?? 'Destino'}`,
        cityId,
        startDate,
        endDate,
        budget: Number(budget) || 1200,
        mode: builderMode,
        preferences: {
          restaurantTypes: selectedRestaurants,
          activityTypes: selectedActivities,
          pace,
        },
        rainMode: preferIndoorOnly || rainMode,
        initialItems:
          builderMode === 'manual'
            ? manualPicks.map((p) => ({
                dayNumber: Math.min(p.dayNumber, builderDates.length),
                placeId: p.place.id,
                time: p.time,
              }))
            : undefined,
      });
      await refreshTrips();
      setOpenedTripId(null);
      setViewMode('my_trips');
      setPreview(null);
      setManualPicks([]);
      setTitle('');
      notify(`Cronograma "${res.trip.title}" salvo com sucesso!`);
      notifyStamp(res.earnedStamp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar cronograma.');
    } finally {
      setSavingTrip(false);
    }
  }

  function handleSaveTripClick(e: React.FormEvent) {
    e.preventDefault();
    requireAuthAction(
      'Crie sua conta gratuita para salvar este cronograma, editar dias e ganhar selos ao visitar cada lugar.',
      () => {
        void executeSaveTrip();
      }
    );
  }

  async function handleAddManualItem(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTrip) return;
    try {
      await api.addTripItem(activeTrip.id, {
        dayNumber: addDayNumber,
        title: manualTitle,
        time: manualTime,
        category: manualCategory,
        isIndoor: manualIndoor,
        estimatedCost: Number(manualCost) || 0,
        notes: manualNotes,
      });
      await refreshTrips();
      setManualTitle('');
      setManualCost('0');
      setManualNotes('');
      notify('Atividade adicionada ao cronograma!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao adicionar atividade.');
    }
  }

  async function handleQuickAddSuggestionToSavedTrip(place: Place) {
    if (!activeTrip) return;
    try {
      const res = await api.addTripItem(activeTrip.id, {
        dayNumber: addDayNumber,
        placeId: place.id,
        time: manualTime,
        addedViaRainMode: rainMode && place.isIndoor,
      });
      await refreshTrips();
      notify(`"${place.name}" adicionado ao Dia ${addDayNumber}!`);
      notifyStamp(res.earnedStamp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao adicionar sugestão.');
    }
  }

  async function handleToggleItem(itemId: string) {
    if (!activeTrip) return;
    try {
      const res = await api.toggleTripItem(activeTrip.id, itemId);
      await refreshTrips();
      notifyStamp(res.earnedStamp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao atualizar atividade.');
    }
  }

  async function handleDeleteItem(itemId: string) {
    if (!activeTrip) return;
    try {
      await api.deleteTripItem(activeTrip.id, itemId);
      await refreshTrips();
      notify('Atividade removida do dia.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao remover atividade.');
    }
  }

  async function handleSwapOutdoorItem(itemId: string, replacementPlaceId: string) {
    if (!activeTrip) return;
    try {
      const res = await api.swapTripItem(activeTrip.id, itemId, replacementPlaceId);
      await refreshTrips();
      setSwappingItemId(null);
      notify('Atividade trocada por opção coberta (Modo Chuva)!');
      notifyStamp(res.earnedStamp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao trocar atividade.');
    }
  }

  async function handleDeleteTrip(tripId: string) {
    try {
      await api.deleteTrip(tripId);
      await refreshTrips();
      notify('Cronograma excluído.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir cronograma.');
    }
  }

  const tripStats = useMemo(() => {
    if (!activeTrip) {
      return { estimatedTotal: 0, outdoorCount: 0, totalItems: 0, completedItems: 0 };
    }
    let estimatedTotal = 0;
    let outdoorCount = 0;
    let totalItems = 0;
    let completedItems = 0;
    for (const d of activeTrip.days) {
      for (const i of d.items) {
        totalItems += 1;
        estimatedTotal += i.estimatedCost;
        if (!i.isIndoor) outdoorCount += 1;
        if (i.completed) completedItems += 1;
      }
    }
    return { estimatedTotal, outdoorCount, totalItems, completedItems };
  }, [activeTrip]);

  return (
    <section aria-labelledby="trips-page-title">
      <div className="page-header">
        <div className="row-between">
          <div>
            <h1 id="trips-page-title" className="page-title">
              Cronogramas de Viagem
            </h1>
            <p className="page-subtitle">
              Monte seu roteiro manualmente com sugestões do destino ou gere automaticamente com
              datas, orçamento e preferências.
            </p>
          </div>
          <div className="row-wrap">
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'builder' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('builder')}
            >
              <Plus size={18} aria-hidden="true" />
              Novo cronograma
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'my_trips' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setViewMode('my_trips');
                setOpenedTripId(null);
              }}
            >
              <Calendar size={18} aria-hidden="true" />
              Meus roteiros ({trips.length})
            </button>
          </div>
        </div>
      </div>

      {/* ==================================================================
          CRIADOR DE CRONOGRAMA (Automático ou Manual com Sugestões do Destino)
         ================================================================== */}
      {viewMode === 'builder' && (
        <div className="card-stack">
          <form onSubmit={handleSaveTripClick} className="card card-stack">
            <div className="row-between">
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Configurar nova viagem</h2>
              <div className="chip-group" role="group" aria-label="Modo de criação">
                <button
                  type="button"
                  className={`chip ${builderMode === 'automatico' ? 'selected' : ''}`}
                  aria-pressed={builderMode === 'automatico'}
                  onClick={() => setBuilderMode('automatico')}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  Automático
                </button>
                <button
                  type="button"
                  className={`chip ${builderMode === 'manual' ? 'selected' : ''}`}
                  aria-pressed={builderMode === 'manual'}
                  onClick={() => setBuilderMode('manual')}
                >
                  <Plus size={16} aria-hidden="true" />
                  Manual
                </button>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="trip-city">Cidade de destino</label>
                <select
                  id="trip-city"
                  className="select"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.stateOrCountry}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="trip-title">Nome do cronograma (opcional)</label>
                <input
                  id="trip-title"
                  className="input"
                  placeholder="Ex.: Férias de julho em família"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="trip-start">Data de ida</label>
                <input
                  id="trip-start"
                  type="date"
                  className="input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="trip-end">Data de volta</label>
                <input
                  id="trip-end"
                  type="date"
                  className="input"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="trip-budget">Orçamento disponível (R$)</label>
                <input
                  id="trip-budget"
                  type="number"
                  min={100}
                  step={50}
                  className="input"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Cards Visuais de Preferências — exibidos apenas no modo Automático */}
            {builderMode === 'automatico' && (
              <>
                <hr className="divider" />

                <div className="field">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Utensils size={18} aria-hidden="true" />
                    Quais tipos de restaurante você prefere?
                  </label>
                  <div className="pref-grid">
                    {restaurantOptions.map((opt) => {
                      const selected = selectedRestaurants.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`pref-card ${selected ? 'selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => toggleRestaurant(opt.id)}
                        >
                          <span className="pref-card-title">
                            {selected && <Check size={16} aria-hidden="true" />}
                            {opt.label}
                          </span>
                          <span className="pref-card-desc">{opt.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Compass size={18} aria-hidden="true" />
                    Quais tipos de atividade você quer fazer?
                  </label>
                  <div className="pref-grid">
                    {activityOptions.map((opt) => {
                      const selected = selectedActivities.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`pref-card ${selected ? 'selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => toggleActivity(opt.id)}
                        >
                          <span className="pref-card-title">
                            {selected && <Check size={16} aria-hidden="true" />}
                            {opt.label}
                          </span>
                          <span className="pref-card-desc">{opt.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="trip-pace">Ritmo dos passeios</label>
                    <select
                      id="trip-pace"
                      className="select"
                      value={pace}
                      onChange={(e) => setPace(e.target.value as TripPace)}
                    >
                      <option value="tranquilo">Tranquilo (2 paradas por dia)</option>
                      <option value="equilibrado">Equilibrado (3 paradas por dia)</option>
                      <option value="intenso">Intenso (4 paradas por dia)</option>
                    </select>
                  </div>

                  <div className="field" style={{ justifyContent: 'flex-end' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        minHeight: 44,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={preferIndoorOnly || rainMode}
                        onChange={(e) => setPreferIndoorOnly(e.target.checked)}
                        style={{ width: 20, height: 20 }}
                      />
                      <span>Priorizar somente lugares cobertos (Modo Chuva)</span>
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* ==============================================================
                SUGESTÕES DE LOCAIS PARA CRONOGRAMA MANUAL (por destino!)
               ============================================================== */}
            {builderMode === 'manual' && (
              <>
                <hr className="divider" />
                <div className="card-stack" style={{ gap: 12 }}>
                  <div className="row-between">
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.12rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={18} aria-hidden="true" />
                        Sugestões de locais em {selectedCityObj?.name ?? 'seu destino'}
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        Escolha o dia e o horário abaixo e toque nos lugares que deseja incluir no
                        seu cronograma manual.
                      </p>
                    </div>
                    <span className="badge badge-neutral">
                      {manualDestinationSuggestions.length}{' '}
                      {manualDestinationSuggestions.length === 1 ? 'sugestão' : 'sugestões'}
                    </span>
                  </div>

                  {/* Controles rápidos de Dia, Horário e Filtro de categoria */}
                  <div
                    className="grid-3"
                    style={{
                      background: 'var(--surface-subtle)',
                      padding: 12,
                      borderRadius: 12,
                      border: '1.5px solid var(--border)',
                    }}
                  >
                    <div className="field">
                      <label htmlFor="manual-pick-day">Adicionar em qual dia?</label>
                      <select
                        id="manual-pick-day"
                        className="select"
                        value={manualTargetDay}
                        onChange={(e) => setManualTargetDay(Number(e.target.value))}
                      >
                        {builderDates.map((d, idx) => (
                          <option key={d} value={idx + 1}>
                            Dia {idx + 1} ({formatDate(d)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="manual-pick-time">Horário sugerido</label>
                      <input
                        id="manual-pick-time"
                        type="time"
                        className="input"
                        value={manualTargetTime}
                        onChange={(e) => setManualTargetTime(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="manual-pick-cat">Filtrar sugestões</label>
                      <select
                        id="manual-pick-cat"
                        className="select"
                        value={manualSuggestionCategory}
                        onChange={(e) => setManualSuggestionCategory(e.target.value)}
                      >
                        <option value="all">Todas as categorias</option>
                        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Cards de sugestões do destino com o novo visual imersivo */}
                  {manualDestinationSuggestions.length === 0 ? (
                    <div className="alert alert-info">
                      Nenhum local encontrado com esse filtro. Experimente selecionar “Todas as
                      categorias” ou desativar o Modo Chuva.
                    </div>
                  ) : (
                    <div className="showcase-grid">
                      {manualDestinationSuggestions.map((place) => {
                        const addedCount = manualPicks.filter(
                          (p) => p.place.id === place.id
                        ).length;

                        return (
                          <PlaceShowcaseCard
                            key={place.id}
                            place={place}
                            categoryLabel={CATEGORY_LABELS[place.category] ?? place.category}
                            rainModeActive={rainMode}
                            compact
                            badgeText={addedCount > 0 ? `No roteiro (${addedCount}×)` : undefined}
                            primaryLabel={`Adicionar ao Dia ${manualTargetDay} (${manualTargetTime})`}
                            onPrimaryClick={() => handleAddManualPick(place)}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Resumo vivo do cronograma manual sendo montado */}
                  {manualPicks.length > 0 && (
                    <div
                      className="card card-stack"
                      style={{
                        background: 'var(--surface-subtle)',
                        borderColor: 'var(--brand-primary)',
                      }}
                    >
                      <div className="row-between">
                        <strong style={{ fontSize: '1rem' }}>
                          Locais selecionados para o cronograma manual ({manualPicks.length})
                        </strong>
                        <span
                          className={`badge ${
                            manualPicksTotalCost <= (Number(budget) || 0)
                              ? 'badge-success'
                              : 'badge-danger'
                          }`}
                        >
                          Estimado: {formatCurrency(manualPicksTotalCost)}
                        </span>
                      </div>

                      <div className="card-stack" style={{ gap: 8 }}>
                        {builderDates.map((d, idx) => {
                          const dayNum = idx + 1;
                          const dayItems = manualPicks
                            .filter((p) => p.dayNumber === dayNum)
                            .sort((a, b) => a.time.localeCompare(b.time));
                          if (dayItems.length === 0) return null;
                          return (
                            <div key={d} className="card" style={{ padding: 10 }}>
                              <strong style={{ display: 'block', marginBottom: 6 }}>
                                Dia {dayNum} — {formatDate(d)}
                              </strong>
                              <div className="card-stack" style={{ gap: 6 }}>
                                {dayItems.map((pick) => (
                                  <div key={pick.id} className="row-between">
                                    <span>
                                      <strong>{pick.time}</strong> • {pick.place.name} (
                                      {pick.place.avgCost === 0
                                        ? 'Gratuito'
                                        : formatCurrency(pick.place.avgCost)}
                                      )
                                    </span>
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      onClick={() => handleRemoveManualPick(pick.id)}
                                      aria-label={`Remover ${pick.place.name} do Dia ${dayNum}`}
                                    >
                                      <Trash2 size={15} aria-hidden="true" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="row-wrap">
              {builderMode === 'automatico' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleGeneratePreview}
                  disabled={loadingPreview}
                >
                  <Sparkles size={18} aria-hidden="true" />
                  {loadingPreview ? 'Gerando prévia...' : 'Testar prévia grátis'}
                </button>
              )}

              <button type="submit" className="btn btn-primary" disabled={savingTrip}>
                <Calendar size={18} aria-hidden="true" />
                {savingTrip
                  ? 'Salvando...'
                  : builderMode === 'automatico'
                    ? 'Gerar e salvar cronograma'
                    : manualPicks.length > 0
                      ? `Salvar cronograma manual (${manualPicks.length} ${
                          manualPicks.length === 1 ? 'local' : 'locais'
                        })`
                      : 'Criar cronograma manual'}
              </button>
            </div>
          </form>

          {/* Prévia pública do modo automático em linha do tempo visual */}
          {preview && builderMode === 'automatico' && (
            <div className="card card-stack" aria-live="polite">
              <div className="row-between">
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                    Prévia automática — {preview.cityName}
                  </h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
                    {preview.budgetNote}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    requireAuthAction(
                      'Crie sua conta gratuita para salvar esta prévia e editá-la quando quiser.',
                      () => {
                        void executeSaveTrip();
                      }
                    )
                  }
                >
                  Salvar este cronograma
                </button>
              </div>

              {preview.days.map((day) => (
                <div key={day.dayNumber} className="card-stack" style={{ gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>
                    Dia {day.dayNumber} — {formatDate(day.date)}
                  </h3>
                  <div className="timeline-list">
                    {day.items.map((item) => {
                      const CatIcon = getCategoryIcon(item.category);
                      return (
                        <div key={item.id} className="timeline-item">
                          <span className="timeline-node" aria-hidden="true" />
                          <div className="row-between">
                            <div>
                              <div className="row-wrap">
                                <CatIcon size={16} />
                                <strong>
                                  {item.time} • {item.title}
                                </strong>
                              </div>
                              <div
                                style={{
                                  fontSize: '0.86rem',
                                  color: 'var(--text-secondary)',
                                  marginTop: 4,
                                }}
                              >
                                {item.notes}
                              </div>
                            </div>
                            <div className="row-wrap">
                              <span
                                className={`badge ${
                                  item.isIndoor ? 'badge-indoor' : 'badge-outdoor'
                                }`}
                              >
                                {item.isIndoor ? 'Coberto' : 'Ao ar livre'}
                              </span>
                              <span className="badge badge-neutral">
                                {item.estimatedCost === 0
                                  ? 'Gratuito'
                                  : formatCurrency(item.estimatedCost)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================
          MEUS CRONOGRAMAS SALVOS (Capa da Cidade + Linha do Tempo)
         ================================================================== */}
      {viewMode === 'my_trips' && (
        <div className="card-stack">
          {!user ? (
            <div className="card card-stack">
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                Guarde seus roteiros em um só lugar
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Você pode testar o gerador de cronogramas livremente na aba{' '}
                <strong>Novo cronograma</strong>. Quando quiser salvar suas viagens, marcar visitas
                e ganhar selos, basta entrar ou criar sua conta gratuita.
              </p>
              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setViewMode('builder')}
                >
                  <Sparkles size={18} aria-hidden="true" />
                  Testar gerador grátis
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    requireAuthAction(
                      'Entre para ver e gerenciar seus cronogramas salvos.',
                      () => {}
                    )
                  }
                >
                  Entrar / Criar conta
                </button>
              </div>
            </div>
          ) : trips.length === 0 ? (
            <div className="card card-stack">
              <h2 style={{ margin: 0 }}>Você ainda não salvou um cronograma</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Crie seu primeiro roteiro manual ou automático para organizar seus passeios.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setViewMode('builder')}
                >
                  <Plus size={18} aria-hidden="true" />
                  Criar meu primeiro cronograma
                </button>
              </div>
            </div>
          ) : !activeTrip ? (
            /* Lista limpa de cronogramas criados — abre somente ao clicar em "Ver cronograma" */
            <div className="showcase-grid">
              {trips.map((t) => {
                const totalStops = t.days.reduce((sum, d) => sum + d.items.length, 0);
                const doneStops = t.days.reduce(
                  (sum, d) => sum + d.items.filter((i) => i.completed).length,
                  0
                );
                return (
                  <article key={t.id} className="showcase-card showcase-compact">
                    <img
                      src={getCityImage(t.cityId, t.cityName)}
                      alt={`Paisagem de ${t.cityName}`}
                      className="showcase-bg-img"
                    />
                    <div
                      className="showcase-scrim"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(11,23,42,0.12) 0%, rgba(11,23,42,0.48) 44%, rgba(11,23,42,0.94) 74%, rgba(7,17,32,0.98) 100%)',
                      }}
                      aria-hidden="true"
                    />

                    <div className="showcase-top">
                      <span className="showcase-top-pill">
                        <MapPin size={13} aria-hidden="true" />
                        {t.cityName}
                      </span>
                      <button
                        type="button"
                        className="showcase-secondary-btn"
                        onClick={() => handleDeleteTrip(t.id)}
                        aria-label={`Excluir cronograma ${t.title}`}
                        title="Excluir cronograma"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Excluir</span>
                      </button>
                    </div>

                    <div className="showcase-body">
                      <div className="showcase-title-row">
                        <h2 className="showcase-title">{t.title}</h2>
                        <span className="showcase-price-pill">{formatCurrency(t.budget)}</span>
                      </div>

                      <p className="showcase-desc">
                        {formatDate(t.startDate)} até {formatDate(t.endDate)} • Modo{' '}
                        {t.mode === 'automatico' ? 'Automático' : 'Manual'}
                      </p>

                      <div className="showcase-tags">
                        <span className="showcase-tag">
                          {t.days.length} {t.days.length === 1 ? 'dia' : 'dias'}
                        </span>
                        <span className="showcase-tag">
                          {totalStops} {totalStops === 1 ? 'parada' : 'paradas'}
                        </span>
                        <span className="showcase-tag">
                          {doneStops}/{totalStops} visitados
                        </span>
                      </div>

                      <button
                        type="button"
                        className="showcase-cta-btn"
                        onClick={() => setOpenedTripId(t.id)}
                      >
                        <Eye size={18} aria-hidden="true" />
                        Ver cronograma
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <>
              <div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setOpenedTripId(null)}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Voltar para meus roteiros
                </button>
              </div>

              {activeTrip && (
                <>
                  {/* Cabeçalho visual da viagem com foto da cidade */}
                  <div className="trip-hero-card">
                    <img
                      src={getCityImage(activeTrip.cityId, activeTrip.cityName)}
                      alt={`Paisagem de ${activeTrip.cityName}`}
                      className="hero-banner-img"
                    />
                    <div className="hero-banner-overlay" aria-hidden="true" />
                    <div className="trip-hero-content">
                      <div className="row-between">
                        <div>
                          <span className="hero-eyebrow" style={{ marginBottom: 6 }}>
                            {activeTrip.cityName} • {activeTrip.days.length}{' '}
                            {activeTrip.days.length === 1 ? 'dia' : 'dias'}
                          </span>
                          <h2 style={{ margin: '6px 0 4px', fontSize: '1.4rem', color: '#fff' }}>
                            {activeTrip.title}
                          </h2>
                          <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.92rem' }}>
                            {formatDate(activeTrip.startDate)} até {formatDate(activeTrip.endDate)}{' '}
                            • Modo {activeTrip.mode === 'automatico' ? 'Automático' : 'Manual'}
                          </p>
                        </div>

                        <div className="row-wrap">
                          <span className="visual-pill">
                            <Wallet size={14} aria-hidden="true" />
                            Orçamento: {formatCurrency(activeTrip.budget)}
                          </span>
                          <span className="visual-pill">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            {tripStats.completedItems}/{tripStats.totalItems} visitados
                          </span>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteTrip(activeTrip.id)}
                            aria-label={`Excluir cronograma ${activeTrip.title}`}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                            Excluir
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {rainMode && (
                    <div className="rain-banner" role="region" aria-label="Modo Chuva no cronograma">
                      <div className="row-between">
                        <div className="row-wrap">
                          <CloudRain size={22} aria-hidden="true" />
                          <strong>
                            Modo Chuva ativo em {activeTrip.cityName}: {tripStats.outdoorCount}{' '}
                            {tripStats.outdoorCount === 1
                              ? 'passeio ao ar livre encontrado'
                              : 'passeios ao ar livre encontrados'}
                          </strong>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={toggleRainMode}
                        >
                          Desativar Modo Chuva
                        </button>
                      </div>
                      <p style={{ fontSize: '0.92rem' }}>
                        Use o botão <strong>“Choveu? Trocar por local coberto”</strong> em qualquer
                        passeio ao ar livre destacado na linha do tempo abaixo.
                      </p>
                    </div>
                  )}

                  {/* Dias do cronograma com Linha do Tempo Visual */}
                  {activeTrip.days.map((day) => (
                    <div key={day.dayNumber} className="card card-stack">
                      <div className="row-between">
                        <h3 style={{ margin: 0, fontSize: '1.12rem' }}>
                          Dia {day.dayNumber} — {formatDate(day.date)}
                        </h3>
                        <span className="badge badge-neutral">
                          {day.items.length}{' '}
                          {day.items.length === 1 ? 'parada' : 'paradas'}
                        </span>
                      </div>

                      {day.items.length === 0 ? (
                        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                          Nenhuma atividade neste dia ainda. Use as sugestões de{' '}
                          {activeTrip.cityName} abaixo ou adicione uma atividade personalizada.
                        </p>
                      ) : (
                        <div className="timeline-list">
                          {day.items.map((item) => {
                            const CatIcon = getCategoryIcon(item.category);
                            const rainHighlight = rainMode && !item.isIndoor;
                            return (
                              <div
                                key={item.id}
                                className={`timeline-item ${
                                  rainHighlight ? 'rain-highlight' : ''
                                } ${item.completed ? 'is-completed' : ''}`}
                              >
                                <span className="timeline-node" aria-hidden="true" />
                                <div className="row-between">
                                  <div style={{ flex: 1, minWidth: 200 }}>
                                    <div className="row-wrap" style={{ marginBottom: 4 }}>
                                      <span className="badge badge-neutral">{item.time}</span>
                                      <CatIcon size={17} />
                                      <span
                                        style={{
                                          fontWeight: 700,
                                          textDecoration: item.completed ? 'line-through' : 'none',
                                        }}
                                      >
                                        {item.title}
                                      </span>
                                      <span className="badge badge-neutral">
                                        {CATEGORY_LABELS[item.category] ?? item.category}
                                      </span>
                                      <span
                                        className={`badge ${
                                          item.isIndoor ? 'badge-indoor' : 'badge-outdoor'
                                        }`}
                                      >
                                        {item.isIndoor ? (
                                          <>
                                            <CloudRain size={13} aria-hidden="true" /> Coberto
                                          </>
                                        ) : (
                                          <>
                                            <Sun size={13} aria-hidden="true" /> Ao ar livre
                                          </>
                                        )}
                                      </span>
                                    </div>
                                    {item.notes && (
                                      <p
                                        style={{
                                          margin: '4px 0 0',
                                          fontSize: '0.88rem',
                                          color: 'var(--text-secondary)',
                                        }}
                                      >
                                        {item.notes}
                                      </p>
                                    )}
                                  </div>

                                  <div className="row-wrap">
                                    <span style={{ fontWeight: 700 }}>
                                      {item.estimatedCost === 0
                                        ? 'Gratuito'
                                        : formatCurrency(item.estimatedCost)}
                                    </span>

                                    <button
                                      type="button"
                                      className={`btn btn-sm ${
                                        item.completed ? 'btn-primary' : 'btn-secondary'
                                      }`}
                                      onClick={() => handleToggleItem(item.id)}
                                      title="Marcar como visitado para ganhar selo"
                                    >
                                      {item.completed ? (
                                        <>
                                          <CheckCircle2 size={16} aria-hidden="true" />
                                          Visitado
                                        </>
                                      ) : (
                                        <>
                                          <Circle size={16} aria-hidden="true" />
                                          Marcar visita
                                        </>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      className="icon-btn"
                                      onClick={() => handleDeleteItem(item.id)}
                                      aria-label={`Remover ${item.title}`}
                                    >
                                      <Trash2 size={16} aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>

                                {item.completed && item.placeId && (
                                  <div
                                    style={{
                                      marginTop: 8,
                                      fontSize: '0.84rem',
                                      color: 'var(--success)',
                                      fontWeight: 700,
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                    }}
                                  >
                                    <Award size={15} aria-hidden="true" />
                                    Visita registrada no seu passaporte de selos!
                                  </div>
                                )}

                                {rainHighlight && (
                                  <div style={{ marginTop: 10 }}>
                                    {swappingItemId === item.id ? (
                                      <div className="card-stack" style={{ gap: 8 }}>
                                        <strong style={{ fontSize: '0.9rem' }}>
                                          Escolha uma atração coberta em {activeTrip.cityName}:
                                        </strong>
                                        <div className="chip-group">
                                          {indoorAlternativesForTrip.map((alt) => (
                                            <button
                                              key={alt.id}
                                              type="button"
                                              className="btn btn-primary btn-sm"
                                              onClick={() => handleSwapOutdoorItem(item.id, alt.id)}
                                            >
                                              {alt.name} (
                                              {alt.avgCost === 0
                                                ? 'Grátis'
                                                : formatCurrency(alt.avgCost)}
                                              )
                                            </button>
                                          ))}
                                          <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => setSwappingItemId(null)}
                                          >
                                            Cancelar
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn btn-accent btn-sm"
                                        onClick={() => setSwappingItemId(item.id)}
                                      >
                                        <RefreshCw size={16} aria-hidden="true" />
                                        Choveu? Trocar por local coberto
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Sugestões rápidas do destino para adicionar no cronograma salvo */}
                  {savedTripSuggestions.length > 0 && (
                    <div className="card card-stack">
                      <div className="row-between">
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
                            Sugestões de locais em {activeTrip.cityName}
                          </h3>
                          <p
                            style={{
                              margin: '4px 0 0',
                              fontSize: '0.86rem',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            Adicione lugares recomendados diretamente ao Dia {addDayNumber} às{' '}
                            {manualTime}.
                          </p>
                        </div>
                        <div className="row-wrap">
                          <select
                            aria-label="Escolher dia para sugestão rápida"
                            className="select"
                            style={{ width: 'auto', minHeight: 38 }}
                            value={addDayNumber}
                            onChange={(e) => setAddDayNumber(Number(e.target.value))}
                          >
                            {activeTrip.days.map((d) => (
                              <option key={d.dayNumber} value={d.dayNumber}>
                                Dia {d.dayNumber}
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label="Escolher horário para sugestão rápida"
                            type="time"
                            className="input"
                            style={{ width: 'auto', minHeight: 38 }}
                            value={manualTime}
                            onChange={(e) => setManualTime(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="showcase-grid">
                        {savedTripSuggestions.map((place) => (
                          <PlaceShowcaseCard
                            key={place.id}
                            place={place}
                            categoryLabel={CATEGORY_LABELS[place.category] ?? place.category}
                            rainModeActive={rainMode}
                            compact
                            primaryLabel={`Adicionar ao Dia ${addDayNumber} (${manualTime})`}
                            onPrimaryClick={() => handleQuickAddSuggestionToSavedTrip(place)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Formulário para adicionar atividade livre personalizada */}
                  <form onSubmit={handleAddManualItem} className="card card-stack">
                    <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
                      Ou adicionar uma atividade personalizada neste cronograma
                    </h3>
                    <div className="grid-3">
                      <div className="field">
                        <label htmlFor="manual-day">Dia</label>
                        <select
                          id="manual-day"
                          className="select"
                          value={addDayNumber}
                          onChange={(e) => setAddDayNumber(Number(e.target.value))}
                        >
                          {activeTrip.days.map((d) => (
                            <option key={d.dayNumber} value={d.dayNumber}>
                              Dia {d.dayNumber} ({formatDate(d.date)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="manual-time">Horário</label>
                        <input
                          id="manual-time"
                          type="time"
                          className="input"
                          value={manualTime}
                          onChange={(e) => setManualTime(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="manual-cat">Categoria</label>
                        <select
                          id="manual-cat"
                          className="select"
                          value={manualCategory}
                          onChange={(e) => setManualCategory(e.target.value as PlaceCategory)}
                        >
                          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid-2">
                      <div className="field">
                        <label htmlFor="manual-title">O que você vai fazer ou visitar?</label>
                        <input
                          id="manual-title"
                          className="input"
                          required
                          placeholder="Ex.: Almoço na padaria local"
                          value={manualTitle}
                          onChange={(e) => setManualTitle(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="manual-cost">Custo estimado (R$)</label>
                        <input
                          id="manual-cost"
                          type="number"
                          min={0}
                          step={5}
                          className="input"
                          value={manualCost}
                          onChange={(e) => setManualCost(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid-2">
                      <div className="field">
                        <label htmlFor="manual-notes">Anotações (opcional)</label>
                        <input
                          id="manual-notes"
                          className="input"
                          placeholder="Endereço, reserva ou dica rápida"
                          value={manualNotes}
                          onChange={(e) => setManualNotes(e.target.value)}
                        />
                      </div>
                      <div className="field" style={{ justifyContent: 'flex-end' }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            minHeight: 44,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={manualIndoor}
                            onChange={(e) => setManualIndoor(e.target.checked)}
                            style={{ width: 20, height: 20 }}
                          />
                          <span>Local coberto (funciona em dias de chuva)</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <button type="submit" className="btn btn-primary">
                        <Plus size={18} aria-hidden="true" />
                        Adicionar ao Dia {addDayNumber}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
