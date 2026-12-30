import { ExpenseCategory, PlaceCategory } from '../types';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  cultura: 'Cultura',
  natureza: 'Natureza',
  gastronomia: 'Gastronomia',
  aventura: 'Aventura',
  compras: 'Compras',
  vida_noturna: 'Vida Noturna',
  familia: 'Família',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  passagens: 'Passagens',
  hospedagem: 'Hospedagem',
  alimentacao: 'Alimentação',
  passeios: 'Passeios',
  transporte: 'Transporte',
  compras: 'Compras',
  outros: 'Outros',
};
