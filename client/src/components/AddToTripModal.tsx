import React, { useEffect, useState } from 'react';
import { CalendarPlus, PlusCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatDate } from '../utils/formatters';

export function AddToTripModal() {
  const {
    placeToSchedule,
    closeAddToTrip,
    trips,
    cities,
    refreshTrips,
    rainMode,
    notify,
    notifyStamp,
    setActiveTab,
  } = useApp();

  const [actionMode, setActionMode] = useState<'existing' | 'new'>(
    trips.length > 0 ? 'existing' : 'new'
  );
  const [selectedTripId, setSelectedTripId] = useState('');
  const [dayNumber, setDayNumber] = useState(1);
  const [time, setTime] = useState('14:00');

  // New trip fields
  const today = new Date().toISOString().slice(0, 10);
  const inTwoDays = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const [newTitle, setNewTitle] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(inTwoDays);
  const [budget, setBudget] = useState('1200');
  const [createMode, setCreateMode] = useState<'automatico' | 'manual'>('automatico');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!placeToSchedule) return;
    const sameCityTrip = trips.find((t) => t.cityId === placeToSchedule.cityId);
    if (sameCityTrip) {
      setActionMode('existing');
      setSelectedTripId(sameCityTrip.id);
      setDayNumber(1);
    } else if (trips.length > 0) {
      setActionMode('existing');
      setSelectedTripId(trips[0].id);
      setDayNumber(1);
    } else {
      setActionMode('new');
    }
    const city = cities.find((c) => c.id === placeToSchedule.cityId);
    setNewTitle(`Roteiro em ${city?.name ?? 'Viagem'}`);
  }, [placeToSchedule, trips, cities]);

  if (!placeToSchedule) return null;

  const currentTrip = trips.find((t) => t.id === selectedTripId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!placeToSchedule) return;
    setSaving(true);
    try {
      if (actionMode === 'existing' && selectedTripId) {
        const res = await api.addTripItem(selectedTripId, {
          dayNumber,
          placeId: placeToSchedule.id,
          time,
          addedViaRainMode: rainMode && placeToSchedule.isIndoor,
        });
        await refreshTrips();
        notify(`"${placeToSchedule.name}" adicionado ao Dia ${dayNumber}!`);
        notifyStamp(res.earnedStamp);
      } else {
        const res = await api.createTrip({
          title: newTitle || `Viagem com ${placeToSchedule.name}`,
          cityId: placeToSchedule.cityId,
          startDate,
          endDate,
          budget: Number(budget) || 1200,
          mode: createMode,
          preferences: {
            restaurantTypes: ['regional', 'cafeteria'],
            activityTypes: [placeToSchedule.activityType, 'gastronomia'],
            pace: 'equilibrado',
          },
          rainMode,
          initialPlaceId: placeToSchedule.id,
        });
        await refreshTrips();
        notify(`Novo cronograma "${res.trip.title}" criado com ${placeToSchedule.name}!`);
        notifyStamp(res.earnedStamp);
        setActiveTab('roteiros');
      }
      closeAddToTrip();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar no cronograma.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-trip-modal-title"
    >
      <div className="modal-card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row-wrap">
            <CalendarPlus size={22} aria-hidden="true" />
            <h2 id="add-trip-modal-title" style={{ margin: 0, fontSize: '1.2rem' }}>
              Adicionar ao cronograma
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={closeAddToTrip}
            aria-label="Fechar janela"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontWeight: 700 }}>
          Lugar escolhido: {placeToSchedule.name} ({placeToSchedule.neighborhood})
        </p>

        <div className="tabs-bar" role="tablist">
          {trips.length > 0 && (
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={actionMode === 'existing'}
              onClick={() => setActionMode('existing')}
            >
              Cronograma existente
            </button>
          )}
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={actionMode === 'new'}
            onClick={() => setActionMode('new')}
          >
            <PlusCircle size={18} aria-hidden="true" />
            Criar novo cronograma
          </button>
        </div>

        <form onSubmit={handleSubmit} className="card-stack">
          {actionMode === 'existing' && trips.length > 0 ? (
            <>
              <div className="field">
                <label htmlFor="select-existing-trip">Escolha o cronograma</label>
                <select
                  id="select-existing-trip"
                  className="select"
                  value={selectedTripId}
                  onChange={(e) => {
                    setSelectedTripId(e.target.value);
                    setDayNumber(1);
                  }}
                >
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.cityName} ({formatDate(t.startDate)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="select-day">Dia da viagem</label>
                  <select
                    id="select-day"
                    className="select"
                    value={dayNumber}
                    onChange={(e) => setDayNumber(Number(e.target.value))}
                  >
                    {(currentTrip?.days ?? []).map((d) => (
                      <option key={d.dayNumber} value={d.dayNumber}>
                        Dia {d.dayNumber} ({formatDate(d.date)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="select-time">Horário</label>
                  <input
                    id="select-time"
                    type="time"
                    className="input"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label htmlFor="new-trip-title">Nome da nova viagem</label>
                <input
                  id="new-trip-title"
                  className="input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="new-trip-start">Data de ida</label>
                  <input
                    id="new-trip-start"
                    type="date"
                    className="input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-trip-end">Data de volta</label>
                  <input
                    id="new-trip-end"
                    type="date"
                    className="input"
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="new-trip-budget">Orçamento (R$)</label>
                  <input
                    id="new-trip-budget"
                    type="number"
                    min={100}
                    step={50}
                    className="input"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-trip-mode">Como montar</label>
                  <select
                    id="new-trip-mode"
                    className="select"
                    value={createMode}
                    onChange={(e) => setCreateMode(e.target.value as 'automatico' | 'manual')}
                  >
                    <option value="automatico">Gerar automático + este lugar</option>
                    <option value="manual">Manual (começar só com este lugar)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={closeAddToTrip}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Salvando...' : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
