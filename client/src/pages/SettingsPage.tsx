import {
  Settings,
  Sun,
  Moon,
  Contrast,
  Type,
  CloudRain,
  MapPin,
  UserCircle2,
  LogOut,
  Check,
} from 'lucide-react';
import { FontScale, useApp } from '../context/AppContext';
import { formatDate } from '../utils/formatters';

export function SettingsPage() {
  const {
    themeMode,
    setThemeMode,
    contrast,
    setContrast,
    fontScale,
    setFontScale,
    rainMode,
    toggleRainMode,
    cities,
    selectedCityId,
    setSelectedCityId,
    user,
    logout,
    requireAuthAction,
  } = useApp();

  const activeAppearance =
    contrast === 'high' ? 'high' : themeMode === 'dark' ? 'dark' : 'light';

  const appearanceOptions = [
    {
      id: 'light' as const,
      label: 'Tema Claro (WCAG AAA)',
      desc: 'Fundo suave sem ofuscamento com texto escuro de alto contraste.',
      Icon: Sun,
      onSelect: () => {
        setContrast('normal');
        setThemeMode('light');
      },
    },
    {
      id: 'dark' as const,
      label: 'Modo Escuro (Preto Suave)',
      desc: 'Fundo preto escurinho confortável para uso em ambientes com pouca luz.',
      Icon: Moon,
      onSelect: () => {
        setContrast('normal');
        setThemeMode('dark');
      },
    },
    {
      id: 'high' as const,
      label: 'Alto Contraste (Baixa Visão)',
      desc: 'Fundo preto puro com texto branco e destaques em amarelo para máxima legibilidade.',
      Icon: Contrast,
      onSelect: () => {
        setContrast('high');
      },
    },
  ];

  const fontOptions: { id: FontScale; label: string }[] = [
    { id: 'normal', label: 'Normal (100%)' },
    { id: 'large', label: 'Grande (112%)' },
    { id: 'xlarge', label: 'Extra Grande (125%)' },
  ];

  return (
    <section aria-labelledby="settings-title">
      <div className="page-header">
        <div className="row-wrap">
          <Settings size={26} aria-hidden="true" />
          <h1 id="settings-title" className="page-title">
            Configurações
          </h1>
        </div>
        <p className="page-subtitle">
          Personalize a aparência, acessibilidade visual, preferências de viagem e sua conta no
          Caderno de Rota.
        </p>
      </div>

      <div className="card-stack">
        {/* Aparência e Acessibilidade */}
        <div className="card card-stack">
          <h2 style={{ margin: 0, fontSize: '1.18rem' }}>Aparência e acessibilidade visual</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Escolha o esquema de cores mais confortável para a sua leitura. Todas as opções mantêm
            tipografia sem serifa (Atkinson Hyperlegible) e cores seguras para daltonismo.
          </p>

          <div className="grid-3">
            {appearanceOptions.map((opt) => {
              const Icon = opt.Icon;
              const isSelected = activeAppearance === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`pref-card ${isSelected ? 'selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={opt.onSelect}
                  style={{ padding: 14 }}
                >
                  <span className="pref-card-title" style={{ fontSize: '0.96rem' }}>
                    {isSelected ? (
                      <Check size={17} aria-hidden="true" />
                    ) : (
                      <Icon size={17} aria-hidden="true" />
                    )}
                    {opt.label}
                  </span>
                  <span className="pref-card-desc" style={{ fontSize: '0.84rem' }}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <hr className="divider" />

          <div className="field">
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Type size={18} aria-hidden="true" />
              Tamanho do texto
            </label>
            <div className="chip-group">
              {fontOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`chip ${fontScale === opt.id ? 'selected' : ''}`}
                  aria-pressed={fontScale === opt.id}
                  onClick={() => setFontScale(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preferências de Viagem */}
        <div className="card card-stack">
          <h2 style={{ margin: 0, fontSize: '1.18rem' }}>Preferências de viagem</h2>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="settings-city" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={17} aria-hidden="true" />
                Cidade principal em Explorar
              </label>
              <select
                id="settings-city"
                className="select"
                value={selectedCityId}
                onChange={(e) => setSelectedCityId(e.target.value)}
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.stateOrCountry}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CloudRain size={17} aria-hidden="true" />
                Modo Chuva
              </label>
              <button
                type="button"
                className={`btn ${rainMode ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={rainMode}
                onClick={toggleRainMode}
              >
                <CloudRain size={18} aria-hidden="true" />
                {rainMode ? 'Modo Chuva ativo (somente cobertos)' : 'Modo Chuva desativado'}
              </button>
            </div>
          </div>
        </div>

        {/* Conta do Turista */}
        <div className="card card-stack">
          <h2 style={{ margin: 0, fontSize: '1.18rem' }}>Conta</h2>

          {user ? (
            <div className="row-between">
              <div>
                <strong style={{ fontSize: '1.05rem', display: 'block' }}>{user.name}</strong>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {user.email} • Conta criada em {formatDate(user.createdAt)}
                </span>
              </div>
              <button type="button" className="btn btn-danger btn-sm" onClick={logout}>
                <LogOut size={16} aria-hidden="true" />
                Sair da conta
              </button>
            </div>
          ) : (
            <div className="row-between">
              <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 560 }}>
                Você está navegando livremente como visitante. Crie uma conta gratuita quando quiser
                salvar cronogramas, gastos, fotos no diário e selos de viagem.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  requireAuthAction(
                    'Entre ou crie sua conta gratuita para salvar suas viagens e conquistas.',
                    () => {}
                  )
                }
              >
                <UserCircle2 size={18} aria-hidden="true" />
                Entrar / Criar conta
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
