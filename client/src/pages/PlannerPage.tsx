import React, { useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Hotel,
  Wallet,
  Search,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Star,
  Accessibility,
  Luggage,
  Coffee,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Expense, ExpenseCategory, FlightQuote, HotelQuote } from '../types';
import {
  ExpenseDonutChart,
  FlightRouteVisual,
  getCityImage,
} from '../components/VisualElements';
import {
  EXPENSE_CATEGORY_LABELS,
  formatCurrency,
  formatDate,
} from '../utils/formatters';

export function PlannerPage() {
  const {
    user,
    cities,
    originHubs,
    trips,
    selectedCityId,
    requireAuthAction,
    notify,
    notifyStamp,
  } = useApp();

  const [subTab, setSubTab] = useState<'flights' | 'hotels' | 'expenses'>('flights');

  const today = new Date().toISOString().slice(0, 10);
  const inFourDays = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);

  // Flights search state
  const [origin, setOrigin] = useState('GRU');
  const [flightDestCityId, setFlightDestCityId] = useState(selectedCityId || 'rio-de-janeiro');
  const [departDate, setDepartDate] = useState(today);
  const [returnDate, setReturnDate] = useState(inFourDays);
  const [passengers, setPassengers] = useState(1);
  const [cabin, setCabin] = useState<'economica' | 'executiva'>('economica');
  const [flightQuotes, setFlightQuotes] = useState<FlightQuote[]>([]);
  const [flightNote, setFlightNote] = useState('');
  const [loadingFlights, setLoadingFlights] = useState(false);

  // Hotels search state
  const [hotelCityId, setHotelCityId] = useState(selectedCityId || 'rio-de-janeiro');
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(inFourDays);
  const [hotelTier, setHotelTier] = useState('todos');
  const [hotelQuotes, setHotelQuotes] = useState<HotelQuote[]>([]);
  const [hotelNights, setHotelNights] = useState(4);
  const [hotelNote, setHotelNote] = useState('');
  const [loadingHotels, setLoadingHotels] = useState(false);

  // Expenses state
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filterTripId, setFilterTripId] = useState('all');
  const [expTripId, setExpTripId] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('alimentacao');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(today);
  const [expPayment, setExpPayment] = useState('Pix');
  const [savingExpense, setSavingExpense] = useState(false);

  useEffect(() => {
    void runFlightSearch();
    void runHotelSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      void loadExpenses();
    } else {
      setExpenses([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (trips.length > 0 && !expTripId) {
      setExpTripId(trips[0].id);
    }
  }, [trips, expTripId]);

  async function runFlightSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setLoadingFlights(true);
    try {
      const res = await api.searchFlights({
        origin,
        destinationCityId: flightDestCityId,
        departDate,
        returnDate,
        passengers,
        cabin,
      });
      setFlightQuotes(res.quotes);
      setFlightNote(res.note);
    } catch {
      notify('Não foi possível consultar passagens agora.');
    } finally {
      setLoadingFlights(false);
    }
  }

  async function runHotelSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setLoadingHotels(true);
    try {
      const res = await api.searchHotels({
        cityId: hotelCityId,
        checkIn,
        checkOut,
        tier: hotelTier,
      });
      setHotelQuotes(res.quotes);
      setHotelNights(res.nights);
      setHotelNote(res.note);
    } catch {
      notify('Não foi possível consultar hotéis agora.');
    } finally {
      setLoadingHotels(false);
    }
  }

  async function loadExpenses() {
    try {
      const res = await api.listExpenses();
      setExpenses(res.expenses);
    } catch {
      setExpenses([]);
    }
  }

  function handleSaveQuoteToBudget(category: ExpenseCategory, description: string, amount: number) {
    requireAuthAction(
      'Crie sua conta gratuita para salvar cotações de passagens e hotéis na sua gestão de gastos.',
      async () => {
        try {
          const res = await api.createExpense({
            tripId: trips[0]?.id,
            category,
            description,
            amount,
            date: today,
            paymentMethod: 'Planejado',
          });
          await loadExpenses();
          notify(`"${description}" adicionado ao controle de gastos!`);
          notifyStamp(res.earnedStamp);
          setSubTab('expenses');
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Erro ao salvar gasto.');
        }
      }
    );
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    requireAuthAction(
      'Crie sua conta gratuita para registrar e acompanhar os gastos da sua viagem.',
      async () => {
        setSavingExpense(true);
        try {
          const res = await api.createExpense({
            tripId: expTripId || undefined,
            category: expCategory,
            description: expDesc,
            amount: Number(expAmount),
            date: expDate,
            paymentMethod: expPayment,
          });
          setExpDesc('');
          setExpAmount('');
          await loadExpenses();
          notify('Gasto registrado no controle financeiro!');
          notifyStamp(res.earnedStamp);
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Erro ao registrar gasto.');
        } finally {
          setSavingExpense(false);
        }
      }
    );
  }

  async function handleDeleteExpense(id: string) {
    try {
      await api.deleteExpense(id);
      await loadExpenses();
      notify('Gasto removido.');
    } catch {
      notify('Não foi possível remover o gasto.');
    }
  }

  const visibleExpenses = useMemo(() => {
    if (filterTripId === 'all') return expenses;
    return expenses.filter((e) => e.tripId === filterTripId);
  }, [expenses, filterTripId]);

  const totalSpent = useMemo(
    () => visibleExpenses.reduce((sum, e) => sum + e.amount, 0),
    [visibleExpenses]
  );

  const selectedBudget = useMemo(() => {
    if (filterTripId === 'all') {
      return trips.reduce((sum, t) => sum + t.budget, 0);
    }
    return trips.find((t) => t.id === filterTripId)?.budget ?? 0;
  }, [trips, filterTripId]);

  const budgetUsagePct = selectedBudget > 0 ? Math.min(100, (totalSpent / selectedBudget) * 100) : 0;
  const isOverBudget = selectedBudget > 0 && totalSpent > selectedBudget;

  const donutItems = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of visibleExpenses) {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([key, amount]) => ({
        key,
        label: EXPENSE_CATEGORY_LABELS[key as ExpenseCategory] ?? key,
        amount,
      }));
  }, [visibleExpenses]);

  return (
    <section aria-labelledby="planner-title">
      <div className="page-header">
        <h1 id="planner-title" className="page-title">
          Planejar & Gestão de Gastos
        </h1>
        <p className="page-subtitle">
          Compare estimativas de passagens aéreas e hotéis antes de viajar e controle todo o seu
          orçamento visualmente.
        </p>
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Ferramentas de planejamento">
        <button
          type="button"
          role="tab"
          className="tab-btn"
          aria-selected={subTab === 'flights'}
          onClick={() => setSubTab('flights')}
        >
          <Plane size={18} aria-hidden="true" />
          Passagens Aéreas
        </button>
        <button
          type="button"
          role="tab"
          className="tab-btn"
          aria-selected={subTab === 'hotels'}
          onClick={() => setSubTab('hotels')}
        >
          <Hotel size={18} aria-hidden="true" />
          Hotéis
        </button>
        <button
          type="button"
          role="tab"
          className="tab-btn"
          aria-selected={subTab === 'expenses'}
          onClick={() => setSubTab('expenses')}
        >
          <Wallet size={18} aria-hidden="true" />
          Gestão de Gastos ({expenses.length})
        </button>
      </div>

      {/* ==================================================================
          PASSAGENS AÉREAS (Cartões de Embarque Visuais)
         ================================================================== */}
      {subTab === 'flights' && (
        <div className="card-stack">
          <form onSubmit={runFlightSearch} className="card card-stack">
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Consultar preços de passagens</h2>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="flight-origin">Origem</label>
                <select
                  id="flight-origin"
                  className="select"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                >
                  {originHubs.map((hub) => (
                    <option key={hub.code} value={hub.code}>
                      {hub.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="flight-dest">Destino</label>
                <select
                  id="flight-dest"
                  className="select"
                  value={flightDestCityId}
                  onChange={(e) => setFlightDestCityId(e.target.value)}
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.airportCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="flight-cabin">Classe</label>
                <select
                  id="flight-cabin"
                  className="select"
                  value={cabin}
                  onChange={(e) => setCabin(e.target.value as 'economica' | 'executiva')}
                >
                  <option value="economica">Econômica</option>
                  <option value="executiva">Executiva</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="flight-depart">Data de ida</label>
                <input
                  id="flight-depart"
                  type="date"
                  className="input"
                  value={departDate}
                  onChange={(e) => setDepartDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="flight-return">Data de volta (opcional)</label>
                <input
                  id="flight-return"
                  type="date"
                  className="input"
                  min={departDate}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="flight-pax">Passageiros</label>
                <input
                  id="flight-pax"
                  type="number"
                  min={1}
                  max={8}
                  className="input"
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={loadingFlights}>
                <Search size={18} aria-hidden="true" />
                {loadingFlights ? 'Consultando...' : 'Buscar passagens'}
              </button>
            </div>
          </form>

          {flightNote && <div className="alert alert-info">{flightNote}</div>}

          <div className="card-stack">
            {flightQuotes.map((q) => (
              <article key={q.id} className="boarding-card">
                <div className="boarding-top">
                  <div className="row-wrap">
                    <Plane size={18} aria-hidden="true" />
                    <strong>{q.airline}</strong>
                    <span className="badge badge-neutral">
                      {q.cabin === 'executiva' ? 'Executiva' : 'Econômica'}
                    </span>
                  </div>
                  <span className="badge badge-neutral">
                    <Luggage size={14} aria-hidden="true" />
                    {q.baggageIncluded ? 'Bagagem despachada inclusa' : 'Mala de mão inclusa'}
                  </span>
                </div>

                <div className="boarding-body">
                  <FlightRouteVisual
                    origin={q.origin}
                    destination={q.destination}
                    departureTime={q.departureTime}
                    arrivalTime={q.arrivalTime}
                    duration={q.duration}
                    stops={q.stops}
                  />

                  <div className="row-between" style={{ paddingTop: 6, borderTop: '1.5px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                        {formatCurrency(q.totalPrice)}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {formatCurrency(q.pricePerPerson)} por pessoa{' '}
                        {returnDate ? '(ida e volta)' : '(só ida)'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        handleSaveQuoteToBudget(
                          'passagens',
                          `Passagem ${q.airline} (${q.origin} -> ${q.destination})`,
                          q.totalPrice
                        )
                      }
                    >
                      <Plus size={16} aria-hidden="true" />
                      Salvar nos gastos
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================
          HOTÉIS (Cards com Foto do Destino e Comodidades)
         ================================================================== */}
      {subTab === 'hotels' && (
        <div className="card-stack">
          <form onSubmit={runHotelSearch} className="card card-stack">
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Consultar preços de hotéis</h2>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="hotel-city">Cidade</label>
                <select
                  id="hotel-city"
                  className="select"
                  value={hotelCityId}
                  onChange={(e) => setHotelCityId(e.target.value)}
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.stateOrCountry}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="hotel-tier">Faixa de hospedagem</label>
                <select
                  id="hotel-tier"
                  className="select"
                  value={hotelTier}
                  onChange={(e) => setHotelTier(e.target.value)}
                >
                  <option value="todos">Todas as categorias</option>
                  <option value="economico">Econômico</option>
                  <option value="conforto">Conforto</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="hotel-in">Check-in</label>
                <input
                  id="hotel-in"
                  type="date"
                  className="input"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="hotel-out">Check-out</label>
                <input
                  id="hotel-out"
                  type="date"
                  className="input"
                  min={checkIn}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={loadingHotels}>
                <Search size={18} aria-hidden="true" />
                {loadingHotels ? 'Consultando...' : 'Buscar hotéis'}
              </button>
            </div>
          </form>

          {hotelNote && (
            <div className="alert alert-info">
              {hotelNote} ({hotelNights} {hotelNights === 1 ? 'diária' : 'diárias'})
            </div>
          )}

          <div className="grid-2">
            {hotelQuotes.map((h) => (
              <article key={h.id} className="card place-card">
                <div className="place-visual-banner" style={{ height: 120 }}>
                  <img
                    src={getCityImage(h.cityId, h.cityName)}
                    alt={`Região de ${h.cityName}`}
                    className="hero-banner-img"
                  />
                  <div className="city-photo-scrim" aria-hidden="true" />
                  <div className="place-visual-content">
                    <span className="visual-pill" style={{ textTransform: 'capitalize' }}>
                      <Hotel size={14} aria-hidden="true" />
                      {h.tier}
                    </span>
                    <span className="visual-pill visual-pill-price">
                      <Star size={14} aria-hidden="true" /> {h.rating.toFixed(1)} ({h.reviewCount})
                    </span>
                  </div>
                </div>

                <div className="place-card-body">
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1.14rem' }}>{h.name}</h3>
                    <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                      {h.neighborhood} • {h.cityName}
                    </p>
                  </div>

                  <div className="row-wrap">
                    {h.breakfastIncluded && (
                      <span className="badge badge-success">
                        <Coffee size={13} aria-hidden="true" /> Café da manhã incluso
                      </span>
                    )}
                    {h.freeCancellation && (
                      <span className="badge badge-neutral">Cancelamento grátis</span>
                    )}
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.86rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6,
                    }}
                  >
                    <Accessibility
                      size={16}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    <span>{h.accessibilityFeature}</span>
                  </p>

                  <div className="row-between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                        {formatCurrency(h.totalPrice)}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {formatCurrency(h.pricePerNight)}/diária × {h.nights} noites
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        handleSaveQuoteToBudget(
                          'hospedagem',
                          `Hotel ${h.name} (${h.nights} diárias)`,
                          h.totalPrice
                        )
                      }
                    >
                      <Plus size={16} aria-hidden="true" />
                      Salvar nos gastos
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================
          GESTÃO DE GASTOS (Com Gráfico Donut SVG Acessível)
         ================================================================== */}
      {subTab === 'expenses' && (
        <div className="card-stack">
          {!user ? (
            <div className="card card-stack">
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Controle financeiro da sua viagem</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Registre passagens, hospedagem, refeições e passeios para acompanhar quanto já
                gastou e visualizar gráficos do seu orçamento.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    requireAuthAction(
                      'Crie sua conta gratuita para registrar gastos e acompanhar o orçamento das suas viagens.',
                      () => {}
                    )
                  }
                >
                  Entrar ou criar conta gratuita
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="card card-stack">
                <div className="row-between">
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Resumo do orçamento</h2>
                  <div className="field" style={{ minWidth: 220 }}>
                    <label htmlFor="filter-exp-trip" className="sr-only">
                      Filtrar gastos por viagem
                    </label>
                    <select
                      id="filter-exp-trip"
                      className="select"
                      value={filterTripId}
                      onChange={(e) => setFilterTripId(e.target.value)}
                    >
                      <option value="all">Todas as viagens</option>
                      {trips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.cityName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="card" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Total gasto
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                      {formatCurrency(totalSpent)}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Orçamento definido
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                      {formatCurrency(selectedBudget)}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Saldo restante
                    </div>
                    <div
                      style={{
                        fontSize: '1.3rem',
                        fontWeight: 700,
                        color: isOverBudget ? 'var(--danger)' : 'var(--success)',
                      }}
                    >
                      {formatCurrency(selectedBudget - totalSpent)}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Lançamentos
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                      {visibleExpenses.length}
                    </div>
                  </div>
                </div>

                {selectedBudget > 0 && (
                  <div className="card-stack" style={{ gap: 6 }}>
                    <div className="row-between" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                      <span>
                        Uso do orçamento: {Math.round((totalSpent / selectedBudget) * 100)}%
                      </span>
                      <span>
                        {isOverBudget ? (
                          <span
                            style={{
                              color: 'var(--danger)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <AlertTriangle size={16} aria-hidden="true" /> Acima do orçamento
                          </span>
                        ) : (
                          <span
                            style={{
                              color: 'var(--success)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <CheckCircle2 size={16} aria-hidden="true" /> Dentro do planejado
                          </span>
                        )}
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-valuenow={Math.round(budgetUsagePct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Percentual do orçamento utilizado"
                    >
                      <div
                        className={`progress-fill ${isOverBudget ? 'over-budget' : ''}`}
                        style={{ width: `${budgetUsagePct}%` }}
                      />
                    </div>
                  </div>
                )}

                {donutItems.length > 0 && (
                  <>
                    <hr className="divider" />
                    <h3 style={{ margin: 0, fontSize: '1rem' }}>
                      Distribuição visual por categoria
                    </h3>
                    <ExpenseDonutChart items={donutItems} total={totalSpent} />
                  </>
                )}
              </div>

              <form onSubmit={handleAddExpense} className="card card-stack">
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Registrar novo gasto</h3>
                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="exp-desc">Descrição</label>
                    <input
                      id="exp-desc"
                      className="input"
                      required
                      placeholder="Ex.: Almoço, metrô, ingresso..."
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="exp-amount">Valor (R$)</label>
                    <input
                      id="exp-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      className="input"
                      placeholder="0,00"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="exp-cat">Categoria</label>
                    <select
                      id="exp-cat"
                      className="select"
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    >
                      {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="exp-trip">Viagem vinculada</label>
                    <select
                      id="exp-trip"
                      className="select"
                      value={expTripId}
                      onChange={(e) => setExpTripId(e.target.value)}
                    >
                      <option value="">Sem vínculo específico</option>
                      {trips.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="exp-date">Data</label>
                    <input
                      id="exp-date"
                      type="date"
                      className="input"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="exp-pay">Forma de pagamento</label>
                    <select
                      id="exp-pay"
                      className="select"
                      value={expPayment}
                      onChange={(e) => setExpPayment(e.target.value)}
                    >
                      <option value="Pix">Pix</option>
                      <option value="Cartão de Crédito">Cartão de Crédito</option>
                      <option value="Cartão de Débito">Cartão de Débito</option>
                      <option value="Dinheiro">Dinheiro</option>
                    </select>
                  </div>
                </div>

                <div>
                  <button type="submit" className="btn btn-primary" disabled={savingExpense}>
                    <Plus size={18} aria-hidden="true" />
                    {savingExpense ? 'Salvando...' : 'Adicionar gasto'}
                  </button>
                </div>
              </form>

              <div className="card card-stack">
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Gastos registrados</h3>
                {visibleExpenses.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    Nenhum gasto registrado ainda.
                  </p>
                ) : (
                  visibleExpenses.map((e) => (
                    <div
                      key={e.id}
                      className="row-between"
                      style={{
                        borderBottom: '1.5px solid var(--border)',
                        paddingBottom: 10,
                      }}
                    >
                      <div>
                        <strong>{e.description}</strong>
                        <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          {EXPENSE_CATEGORY_LABELS[e.category]} • {formatDate(e.date)} •{' '}
                          {e.paymentMethod}
                        </div>
                      </div>
                      <div className="row-wrap">
                        <strong>{formatCurrency(e.amount)}</strong>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => handleDeleteExpense(e.id)}
                          aria-label={`Excluir gasto ${e.description}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
