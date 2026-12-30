import crypto from 'node:crypto';
import { CITIES, PLACES } from '../data/catalog.js';
import { IDataRepository } from '../repositories/store.js';
import { EarnedStamp } from '../types/domain.js';

export interface StampCatalogItem {
  code: string;
  title: string;
  description: string;
  cityName: string;
  category: EarnedStamp['category'];
  placeId?: string;
}

export function getStampCatalog(): StampCatalogItem[] {
  const milestones: StampCatalogItem[] = [
    {
      code: 'PRIMEIRA_ROTA',
      title: 'Primeira Rota',
      description: 'Criou seu primeiro cronograma no Caderno de Rota.',
      cityName: 'Geral',
      category: 'marco',
    },
    {
      code: 'MODO_CHUVA_ATIVADO',
      title: 'À Prova de Chuva',
      description: 'Usou o Modo Chuva para salvar um dia de passeio com opção coberta.',
      cityName: 'Geral',
      category: 'chuva',
    },
    {
      code: 'PRIMEIRO_DIARIO',
      title: 'Cronista de Viagem',
      description: 'Registrou sua primeira memória no Diário de Viagem.',
      cityName: 'Geral',
      category: 'diario',
    },
    {
      code: 'CONTROLE_FINANCEIRO',
      title: 'Orçamento na Palma da Mão',
      description: 'Registrou gastos para acompanhar o orçamento da viagem.',
      cityName: 'Geral',
      category: 'financeiro',
    },
  ];

  const placeStamps: StampCatalogItem[] = PLACES.map((p) => {
    const city = CITIES.find((c) => c.id === p.cityId);
    return {
      code: p.stampCode,
      title: p.stampTitle,
      description: `Visitou ${p.name}.`,
      cityName: city?.name ?? p.cityId,
      category: 'lugar',
      placeId: p.id,
    };
  });

  return [...milestones, ...placeStamps];
}

export class StampService {
  constructor(private readonly repo: IDataRepository) {}

  grantMilestone(
    userId: string,
    code: 'PRIMEIRA_ROTA' | 'MODO_CHUVA_ATIVADO' | 'PRIMEIRO_DIARIO' | 'CONTROLE_FINANCEIRO',
    cityName = 'Geral'
  ) {
    const def = getStampCatalog().find((s) => s.code === code);
    if (!def) return null;
    return this.repo.grantStampIfMissing({
      id: `stp_${crypto.randomUUID().slice(0, 8)}`,
      userId,
      code: def.code,
      title: def.title,
      description: def.description,
      cityName,
      category: def.category,
      earnedAt: new Date().toISOString(),
    });
  }

  grantPlaceStamp(userId: string, placeId: string) {
    const place = PLACES.find((p) => p.id === placeId);
    if (!place) return null;
    const city = CITIES.find((c) => c.id === place.cityId);

    const placeResult = this.repo.grantStampIfMissing({
      id: `stp_${crypto.randomUUID().slice(0, 8)}`,
      userId,
      code: place.stampCode,
      title: place.stampTitle,
      description: `Visitou ${place.name}.`,
      cityName: city?.name ?? place.cityId,
      category: 'lugar',
      earnedAt: new Date().toISOString(),
      placeId: place.id,
    });

    if (city) {
      this.repo.grantStampIfMissing({
        id: `stp_${crypto.randomUUID().slice(0, 8)}`,
        userId,
        code: `CIDADE_${city.id.toUpperCase()}`,
        title: `Carimbo de ${city.name}`,
        description: `Visitou ao menos uma atração em ${city.name}.`,
        cityName: city.name,
        category: 'cidade',
        earnedAt: new Date().toISOString(),
      });
    }

    return placeResult;
  }

  getTravelerRank(stampCount: number): { label: string; nextGoal: number } {
    if (stampCount >= 12) return { label: 'Mestre das Rotas', nextGoal: 20 };
    if (stampCount >= 7) return { label: 'Explorador Experiente', nextGoal: 12 };
    if (stampCount >= 3) return { label: 'Viajante Curioso', nextGoal: 7 };
    return { label: 'Primeiro Embarque', nextGoal: 3 };
  }
}
