import React, { useState } from 'react';
import { Lock, UserPlus, LogIn, X, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AuthModal() {
  const { authModal, closeAuthModal, login, register } = useApp();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModal.open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível autenticar.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setSubmitting(true);
    try {
      await login('turista@cadernoderota.app', 'rota123');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar na conta demonstração.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row-wrap">
            <Lock size={22} aria-hidden="true" />
            <h2 id="auth-modal-title" style={{ margin: 0, fontSize: '1.25rem' }}>
              Acesse sua conta
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={closeAuthModal}
            aria-label="Fechar janela de acesso"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 14 }}>
          <span>
            {authModal.reason ||
              'Você pode navegar livremente pelo app. Crie uma conta gratuita apenas quando quiser salvar cronogramas, gastos, diário ou selos.'}
          </span>
        </div>

        <div className="tabs-bar" role="tablist" aria-label="Tipo de acesso">
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            <UserPlus size={18} aria-hidden="true" />
            Criar conta
          </button>
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            <LogIn size={18} aria-hidden="true" />
            Já tenho conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="card-stack">
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-name">Seu nome</label>
              <input
                id="auth-name"
                className="input"
                type="text"
                required
                minLength={2}
                placeholder="Ex.: Ana Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              placeholder="voce@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Senha</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              minLength={6}
              placeholder="Mínimo de 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Processando...'
              : mode === 'register'
                ? 'Criar conta e continuar'
                : 'Entrar e continuar'}
          </button>
        </form>

        <hr className="divider" />

        <div className="card-stack" style={{ gap: 8 }}>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Quer testar o protótipo já com uma viagem, gastos e selos cadastrados?
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDemoLogin}
            disabled={submitting}
          >
            <Sparkles size={18} aria-hidden="true" />
            Entrar com conta demonstração (Clara)
          </button>
        </div>
      </div>
    </div>
  );
}
