import React, { useState } from 'react';
import {
  Compass,
  CalendarRange,
  Plane,
  BookOpen,
  LayoutDashboard,
  CloudRain,
  Eye,
  UserCircle2,
  LogOut,
  LogIn,
  Map,
  Plus,
  Settings,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { NavTab, useApp } from '../context/AppContext';
import { AuthModal } from './AuthModal';
import { AccessibilityModal } from './AccessibilityModal';
import { AddToTripModal } from './AddToTripModal';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'explorar', label: 'Explorar', icon: Compass },
  { id: 'roteiros', label: 'Roteiros', icon: CalendarRange },
  { id: 'planejar', label: 'Planejar', icon: Plane },
  { id: 'diario', label: 'Diário', icon: BookOpen },
  { id: 'painel', label: 'Painel', icon: LayoutDashboard },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    rainMode,
    toggleRainMode,
    themeMode,
    setThemeMode,
    toggleThemeMode,
    setAccessibilityOpen,
    user,
    logout,
    requireAuthAction,
    openNewTripBuilder,
    toasts,
  } = useApp();

  const [railExpanded, setRailExpanded] = useState<boolean>(() => {
    return localStorage.getItem('cr_rail_expanded') === 'true';
  });

  function toggleRail() {
    setRailExpanded((prev) => {
      const next = !prev;
      localStorage.setItem('cr_rail_expanded', String(next));
      return next;
    });
  }

  const userInitials = user
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CR';

  return (
    <div className="app-shell">
      <a href="#conteudo-principal" className="skip-link">
        Pular para o conteúdo principal
      </a>

      {/* ==================================================================
          CABEÇALHO LIMPO (Sem menu duplicado: apenas Logo | Ações + Perfil)
         ================================================================== */}
      <header className="top-header">
        <button
          type="button"
          className="brand-group brand-reset-btn"
          onClick={() => setActiveTab('explorar')}
          aria-label="Caderno de Rota - Ir para Explorar"
        >
          <div className="brand-mark" aria-hidden="true">
            <Map size={20} />
          </div>
          <span className="brand-title">Caderno de Rota</span>
        </button>

        <div className="header-actions">
          <div className="header-icon-capsule">
            <button
              type="button"
              className={`capsule-icon-btn ${rainMode ? 'rain-active' : ''}`}
              aria-pressed={rainMode}
              onClick={toggleRainMode}
              aria-label={rainMode ? 'Desativar Modo Chuva' : 'Ativar Modo Chuva'}
              title={rainMode ? 'Modo Chuva ativo (clique para desativar)' : 'Ativar Modo Chuva'}
            >
              <CloudRain size={18} aria-hidden="true" />
              {rainMode && <span className="capsule-dot" aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="capsule-icon-btn mobile-only-btn"
              onClick={toggleThemeMode}
              aria-label={themeMode === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={themeMode === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {themeMode === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="capsule-icon-btn"
              onClick={openNewTripBuilder}
              aria-label="Criar novo cronograma"
              title="Novo cronograma"
            >
              <Plus size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="capsule-icon-btn"
              onClick={() => setAccessibilityOpen(true)}
              aria-label="Ajustes de acessibilidade visual"
              title="Acessibilidade (Aa)"
            >
              <Eye size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="capsule-icon-btn mobile-only-btn"
              onClick={() => setActiveTab('configuracoes')}
              aria-label="Abrir configurações"
              title="Configurações"
            >
              <Settings size={18} aria-hidden="true" />
            </button>
          </div>

          {user ? (
            <button
              type="button"
              className="profile-pill-btn"
              onClick={() => setActiveTab('configuracoes')}
              title="Ver conta e configurações"
            >
              <span className="profile-pill-avatar" aria-hidden="true">
                {userInitials}
              </span>
              <span className="profile-pill-info">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="profile-pill-btn"
              onClick={() =>
                requireAuthAction(
                  'Entre ou crie sua conta gratuita para salvar viagens, gastos, fotos e selos.',
                  () => {}
                )
              }
            >
              <span className="profile-pill-avatar" aria-hidden="true">
                <UserCircle2 size={18} />
              </span>
              <span className="profile-pill-info">
                <strong>Entrar</strong>
                <span>Visitante livre</span>
              </span>
            </button>
          )}
        </div>
      </header>

      {/* ==================================================================
          CORPO: MENU LATERAL ÚNICO EM CÁPSULAS (Aumentar / Diminuir) + CONTEÚDO
         ================================================================== */}
      <div className="shell-body">
        <aside
          className={`icon-rail ${railExpanded ? 'expanded' : ''}`}
          aria-label="Menu principal"
        >
          {/* Botão para aumentar / diminuir o menu */}
          <div className="rail-capsule rail-capsule-toggle">
            <button
              type="button"
              className="rail-icon-btn"
              onClick={toggleRail}
              aria-expanded={railExpanded}
              aria-label={railExpanded ? 'Diminuir menu lateral' : 'Aumentar menu lateral'}
              title={railExpanded ? 'Diminuir menu' : 'Aumentar menu'}
            >
              {railExpanded ? (
                <ChevronLeft size={18} aria-hidden="true" />
              ) : (
                <ChevronRight size={18} aria-hidden="true" />
              )}
              {railExpanded && <span className="rail-label">Recolher</span>}
            </button>
          </div>

          {/* Cápsula 1: Tema Claro / Escuro */}
          <div className="rail-capsule" role="group" aria-label="Alternar tema claro ou escuro">
            <button
              type="button"
              className={`rail-icon-btn ${themeMode === 'light' ? 'rail-subtle-active' : ''}`}
              aria-pressed={themeMode === 'light'}
              onClick={() => setThemeMode('light')}
              aria-label="Modo claro"
              title="Modo claro"
            >
              <Sun size={18} aria-hidden="true" />
              {railExpanded && <span className="rail-label">Claro</span>}
            </button>
            <button
              type="button"
              className={`rail-icon-btn ${themeMode === 'dark' ? 'rail-subtle-active' : ''}`}
              aria-pressed={themeMode === 'dark'}
              onClick={() => setThemeMode('dark')}
              aria-label="Modo escuro"
              title="Modo escuro"
            >
              <Moon size={18} aria-hidden="true" />
              {railExpanded && <span className="rail-label">Escuro</span>}
            </button>
          </div>

          {/* Cápsula 2: Navegação Principal + Configurações */}
          <nav className="rail-capsule rail-capsule-main" aria-label="Seções do aplicativo">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`rail-icon-btn ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  title={!railExpanded ? item.label : undefined}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={19} />
                  {railExpanded && <span className="rail-label">{item.label}</span>}
                </button>
              );
            })}
            <button
              type="button"
              className={`rail-icon-btn ${activeTab === 'configuracoes' ? 'active' : ''}`}
              aria-current={activeTab === 'configuracoes' ? 'page' : undefined}
              aria-label="Configurações"
              title={!railExpanded ? 'Configurações' : undefined}
              onClick={() => setActiveTab('configuracoes')}
            >
              <Settings size={19} aria-hidden="true" />
              {railExpanded && <span className="rail-label">Configurações</span>}
            </button>
          </nav>

          {/* Cápsula 3: Modo Chuva + Entrar / Sair */}
          <div className="rail-capsule rail-capsule-bottom">
            <button
              type="button"
              className={`rail-icon-btn ${rainMode ? 'rail-rain-active' : ''}`}
              aria-pressed={rainMode}
              onClick={toggleRainMode}
              aria-label={rainMode ? 'Desativar Modo Chuva' : 'Ativar Modo Chuva'}
              title={!railExpanded ? (rainMode ? 'Modo Chuva ativo' : 'Modo Chuva') : undefined}
            >
              <CloudRain size={18} aria-hidden="true" />
              {railExpanded && (
                <span className="rail-label">{rainMode ? 'Chuva: ON' : 'Modo Chuva'}</span>
              )}
            </button>
            {user ? (
              <button
                type="button"
                className="rail-icon-btn"
                onClick={logout}
                aria-label="Sair da conta"
                title={!railExpanded ? 'Sair da conta' : undefined}
              >
                <LogOut size={18} aria-hidden="true" />
                {railExpanded && <span className="rail-label">Sair</span>}
              </button>
            ) : (
              <button
                type="button"
                className="rail-icon-btn"
                onClick={() =>
                  requireAuthAction(
                    'Entre ou crie sua conta gratuita para salvar viagens, gastos, fotos e selos.',
                    () => {}
                  )
                }
                aria-label="Entrar na conta"
                title={!railExpanded ? 'Entrar / Criar conta' : undefined}
              >
                <LogIn size={18} aria-hidden="true" />
                {railExpanded && <span className="rail-label">Entrar</span>}
              </button>
            )}
          </div>
        </aside>

        <main id="conteudo-principal" className="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>

      {/* Navegação Inferior Fixa no Celular (Mobile-First) */}
      <nav className="bottom-nav" aria-label="Navegação inferior">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Live region for screen readers and visual feedback */}
      <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">
            {t.text}
          </div>
        ))}
      </div>

      <AuthModal />
      <AccessibilityModal />
      <AddToTripModal />
    </div>
  );
}
