import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Trash2,
  Sparkles,
  CheckCircle2,
  ImageDown,
  UploadCloud,
  MapPin,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { JournalEntry, JournalPhoto } from '../types';
import { getCityImage } from '../components/VisualElements';
import { compressTravelPhoto } from '../utils/imageCompressor';
import { formatBytes, formatDate } from '../utils/formatters';

const MOODS = ['Encantado(a)', 'Relaxado(a)', 'Empolgado(a)', 'Inspirado(a)', 'Grato(a)'];

export function JournalPage() {
  const { user, trips, cities, requireAuthAction, notify, notifyStamp } = useApp();

  const today = new Date().toISOString().slice(0, 10);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState('');
  const [cityName, setCityName] = useState(cities[0]?.name ?? 'Rio de Janeiro');
  const [tripId, setTripId] = useState('');
  const [date, setDate] = useState(today);
  const [mood, setMood] = useState(MOODS[0]);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<JournalPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      void loadEntries();
    } else {
      setEntries([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (cities.length > 0 && !cityName) {
      setCityName(cities[0].name);
    }
  }, [cities, cityName]);

  async function loadEntries() {
    setLoading(true);
    try {
      const res = await api.listJournal();
      setEntries(res.entries);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

  async function handlePhotoFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setCompressing(true);
    try {
      const compressedList: JournalPhoto[] = [];
      for (const file of files.slice(0, 6 - photos.length)) {
        const compressed = await compressTravelPhoto(file, {
          maxDimension: 1200,
          quality: 0.72,
        });
        compressedList.push(compressed);
      }
      setPhotos((prev) => [...prev, ...compressedList].slice(0, 6));
      notify(
        `${compressedList.length} ${
          compressedList.length === 1 ? 'foto comprimida' : 'fotos comprimidas'
        } automaticamente para ocupar menos espaço.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao comprimir a foto.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  }

  function removeDraftPhoto(index: number) {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    requireAuthAction(
      'Crie sua conta gratuita para salvar seus relatos e fotos comprimidas no Diário de Viagem.',
      async () => {
        setSaving(true);
        try {
          const res = await api.createJournal({
            tripId: tripId || undefined,
            cityName,
            title,
            date,
            mood,
            notes,
            photos,
          });
          setTitle('');
          setNotes('');
          setPhotos([]);
          await loadEntries();
          notify('Registro salvo no seu Diário de Viagem!');
          notifyStamp(res.earnedStamp);
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Erro ao salvar diário.');
        } finally {
          setSaving(false);
        }
      }
    );
  }

  async function handleDeleteEntry(id: string) {
    try {
      await api.deleteJournal(id);
      await loadEntries();
      notify('Registro removido do diário.');
    } catch {
      notify('Não foi possível remover este registro.');
    }
  }

  const draftOriginalTotal = photos.reduce((sum, p) => sum + p.originalBytes, 0);
  const draftCompressedTotal = photos.reduce((sum, p) => sum + p.compressedBytes, 0);
  const draftSavingsPct =
    draftOriginalTotal > 0
      ? Math.max(
          0,
          Math.round(((draftOriginalTotal - draftCompressedTotal) / draftOriginalTotal) * 100)
        )
      : 0;

  return (
    <section aria-labelledby="journal-title">
      <div className="page-header">
        <h1 id="journal-title" className="page-title">
          Diário de Viagem
        </h1>
        <p className="page-subtitle">
          Guarde suas memórias em formato de álbum com fotos comprimidas automaticamente para
          economizar espaço e dados móveis.
        </p>
      </div>

      {/* Formulário de novo registro */}
      <form onSubmit={handleSaveEntry} className="card card-stack" style={{ marginBottom: 18 }}>
        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Novo registro de viagem</h2>
          <span className="badge badge-success">
            <ImageDown size={15} aria-hidden="true" />
            Compressão automática ativa
          </span>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="jrn-title">Título da memória</label>
            <input
              id="jrn-title"
              className="input"
              required
              placeholder="Ex.: Pôr do sol no Farol da Barra"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="jrn-city">Cidade visitada</label>
            <input
              id="jrn-city"
              className="input"
              list="cities-datalist"
              required
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
            />
            <datalist id="cities-datalist">
              {cities.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="jrn-date">Data</label>
            <input
              id="jrn-date"
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="jrn-mood">Como foi a experiência?</label>
            <select
              id="jrn-mood"
              className="select"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
            >
              {MOODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="jrn-trip">Vincular a um cronograma (opcional)</label>
            <select
              id="jrn-trip"
              className="select"
              value={tripId}
              onChange={(e) => setTripId(e.target.value)}
            >
              <option value="">Sem vínculo</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="jrn-notes">O que você viveu neste dia?</label>
          <textarea
            id="jrn-notes"
            className="textarea"
            placeholder="Conte o que mais gostou, dicas de lugares, comida ou curiosidades..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Dropzone visual de fotos */}
        <div className="field">
          <label htmlFor="jrn-photos">Fotos da viagem (até 6 por registro)</label>
          <label htmlFor="jrn-photos" className="upload-dropzone">
            <UploadCloud size={30} aria-hidden="true" style={{ color: 'var(--brand-primary)' }} />
            <strong style={{ fontSize: '1rem' }}>
              {compressing ? 'Comprimindo suas fotos...' : 'Toque para selecionar fotos da galeria'}
            </strong>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Redimensionamento automático (máx. 1200 px) + compressão inteligente WebP/JPEG antes
              de salvar.
            </span>
            <span className="btn btn-primary btn-sm" style={{ marginTop: 4 }}>
              <Camera size={16} aria-hidden="true" />
              Escolher fotos
            </span>
          </label>
          <input
            id="jrn-photos"
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoFiles}
            disabled={compressing || photos.length >= 6}
            className="sr-only"
          />

          {photos.length > 0 && (
            <div className="alert alert-success" style={{ marginTop: 8 }}>
              <CheckCircle2 size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>
                <strong>Compressão aplicada:</strong> {formatBytes(draftOriginalTotal)} →{' '}
                {formatBytes(draftCompressedTotal)} ({draftSavingsPct}% mais leve!)
              </span>
            </div>
          )}
        </div>

        {/* Prévia Polaroid com barra visual de economia */}
        {photos.length > 0 && (
          <div className="polaroid-grid">
            {photos.map((photo, idx) => {
              const savedPct =
                photo.originalBytes > 0
                  ? Math.max(
                      0,
                      Math.round(
                        ((photo.originalBytes - photo.compressedBytes) / photo.originalBytes) * 100
                      )
                    )
                  : 0;
              const remainingPct = Math.max(8, 100 - savedPct);
              return (
                <div key={`${photo.caption}-${idx}`} className="polaroid-card">
                  <img src={photo.dataUrl} alt={photo.caption || 'Foto da viagem'} />
                  <div className="compression-bar-wrap">
                    <div className="row-between">
                      <strong>-{savedPct}% peso</strong>
                      <span>
                        {formatBytes(photo.originalBytes)} → {formatBytes(photo.compressedBytes)}
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 8 }}>
                      <div className="progress-fill" style={{ width: `${remainingPct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeDraftPhoto(idx)}
                  >
                    Remover foto
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving || compressing}>
            <BookOpen size={18} aria-hidden="true" />
            {saving ? 'Salvando memória...' : 'Salvar no Diário'}
          </button>
        </div>
      </form>

      {/* Álbum de memórias salvas */}
      {!user ? (
        <div className="card card-stack">
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Suas memórias ficam guardadas aqui</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Você já pode testar a compressão de fotos acima sem cadastro. Para guardar seus relatos
            na sua conta, clique em <strong>Salvar no Diário</strong>.
          </p>
        </div>
      ) : loading ? (
        <div className="card">Carregando seu diário...</div>
      ) : entries.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Nenhum registro ainda. Escreva sua primeira memória de viagem acima para conquistar o
            selo <strong>Cronista de Viagem</strong>!
          </p>
        </div>
      ) : (
        <div className="card-stack">
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Álbum de Memórias ({entries.length})</h2>
          {entries.map((entry) => (
            <article key={entry.id} className="card place-card">
              <div className="place-visual-banner" style={{ height: 112 }}>
                <img
                  src={getCityImage(undefined, entry.cityName)}
                  alt={`Destino ${entry.cityName}`}
                  className="hero-banner-img"
                />
                <div className="city-photo-scrim" aria-hidden="true" />
                <div className="place-visual-content">
                  <div>
                    <span className="visual-pill" style={{ marginBottom: 4 }}>
                      <MapPin size={13} aria-hidden="true" /> {entry.cityName} •{' '}
                      {formatDate(entry.date)}
                    </span>
                    <h3 style={{ margin: '4px 0 0', fontSize: '1.2rem', color: '#ffffff' }}>
                      {entry.title}
                    </h3>
                  </div>
                  <div className="row-wrap">
                    <span className="visual-pill visual-pill-price">
                      <Sparkles size={13} aria-hidden="true" /> {entry.mood}
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteEntry(entry.id)}
                      aria-label={`Excluir registro ${entry.title}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="place-card-body">
                {entry.notes && <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{entry.notes}</p>}

                {entry.photos.length > 0 && (
                  <div className="polaroid-grid">
                    {entry.photos.map((photo, idx) => (
                      <div key={photo.id ?? idx} className="polaroid-card">
                        <img src={photo.dataUrl} alt={photo.caption || entry.title} />
                        <div style={{ fontSize: '0.82rem' }}>
                          <div style={{ fontWeight: 700 }}>{photo.caption || 'Foto da viagem'}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>
                            {formatBytes(photo.originalBytes)} → {formatBytes(photo.compressedBytes)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
