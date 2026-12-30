import { Eye, Type, X, Check, Moon, Sun, Contrast } from 'lucide-react';
import { FontScale, useApp } from '../context/AppContext';

export function AccessibilityModal() {
  const {
    accessibilityOpen,
    setAccessibilityOpen,
    themeMode,
    setThemeMode,
    contrast,
    setContrast,
    fontScale,
    setFontScale,
  } = useApp();

  if (!accessibilityOpen) return null;

  const activeAppearance =
    contrast === 'high' ? 'high' : themeMode === 'dark' ? 'dark' : 'light';

  const appearanceOptions = [
    {
      id: 'light' as const,
      label: 'Tema Claro (WCAG AAA)',
      desc: 'Fundo claro suave sem brilho excessivo, texto escuro e cores seguras para daltonismo.',
      Icon: Sun,
      onSelect: () => {
        setContrast('normal');
        setThemeMode('light');
      },
    },
    {
      id: 'dark' as const,
      label: 'Modo Escuro (Preto Suave)',
      desc: 'Fundo preto escurinho confortável para os olhos em ambientes com pouca luz.',
      Icon: Moon,
      onSelect: () => {
        setContrast('normal');
        setThemeMode('dark');
      },
    },
    {
      id: 'high' as const,
      label: 'Alto Contraste (Baixa Visão)',
      desc: 'Fundo preto puro com texto branco e destaques em amarelo de máxima legibilidade.',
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
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-modal-title"
    >
      <div className="modal-card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="row-wrap">
            <Eye size={22} aria-hidden="true" />
            <h2 id="a11y-modal-title" style={{ margin: 0, fontSize: '1.25rem' }}>
              Aparência & Acessibilidade
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setAccessibilityOpen(false)}
            aria-label="Fechar ajustes de acessibilidade"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          O Caderno de Rota usa tipografia sem serifa de alta legibilidade (Atkinson Hyperlegible),
          ícones acompanhados de texto e foco visível para teclado.
        </p>

        <div className="card-stack">
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>Tema e contraste</h3>
            <div className="card-stack" style={{ gap: 8 }}>
              {appearanceOptions.map((opt) => {
                const Icon = opt.Icon;
                const isSelected = activeAppearance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      height: 'auto',
                      padding: '12px 14px',
                    }}
                    aria-pressed={isSelected}
                    onClick={opt.onSelect}
                  >
                    <div style={{ flex: 1 }}>
                      <div className="row-wrap">
                        {isSelected ? (
                          <Check size={18} aria-hidden="true" />
                        ) : (
                          <Icon size={18} aria-hidden="true" />
                        )}
                        <span>{opt.label}</span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 400,
                          marginTop: 4,
                          opacity: 0.92,
                        }}
                      >
                        {opt.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3
              style={{
                margin: '0 0 8px',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Type size={18} aria-hidden="true" />
              Tamanho do texto
            </h3>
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

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAccessibilityOpen(false)}
          >
            Concluir ajustes
          </button>
        </div>
      </div>
    </div>
  );
}
