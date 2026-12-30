import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  DatabaseState,
  EarnedStamp,
  Expense,
  JournalEntry,
  Trip,
  User,
} from '../types/domain.js';

/**
 * Repository interface designed so the persistence layer can be swapped
 * from JSON storage to PostgreSQL, Supabase, or MongoDB without changing
 * routes or business services.
 */
export interface IDataRepository {
  findUserByEmail(email: string): User | undefined;
  findUserById(id: string): User | undefined;
  createUser(user: User): User;

  listTripsByUser(userId: string): Trip[];
  findTripById(tripId: string): Trip | undefined;
  saveTrip(trip: Trip): Trip;
  deleteTrip(tripId: string, userId: string): boolean;

  listExpensesByUser(userId: string, tripId?: string): Expense[];
  createExpense(expense: Expense): Expense;
  deleteExpense(expenseId: string, userId: string): boolean;

  listJournalByUser(userId: string): JournalEntry[];
  createJournalEntry(entry: JournalEntry): JournalEntry;
  deleteJournalEntry(entryId: string, userId: string): boolean;

  listStampsByUser(userId: string): EarnedStamp[];
  grantStampIfMissing(stamp: EarnedStamp): { stamp: EarnedStamp; newlyEarned: boolean };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  if (derived.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(derived, keyBuffer);
}

function createSeedState(): DatabaseState {
  const demoUserId = 'user-demo-caderno';
  const now = new Date().toISOString();

  return {
    users: [
      {
        id: demoUserId,
        name: 'Clara Viajante',
        email: 'turista@cadernoderota.app',
        passwordHash: hashPassword('rota123'),
        createdAt: now,
      },
    ],
    trips: [
      {
        id: 'trip-demo-rio',
        userId: demoUserId,
        title: 'Feriado no Rio de Janeiro',
        cityId: 'rio-de-janeiro',
        cityName: 'Rio de Janeiro',
        startDate: '2027-02-12',
        endDate: '2027-02-14',
        budget: 1400,
        mode: 'automatico',
        preferences: {
          restaurantTypes: ['cafeteria', 'frutos_do_mar'],
          activityTypes: ['cultura_museus', 'natureza_praias', 'gastronomia'],
          pace: 'equilibrado',
        },
        days: [
          {
            dayNumber: 1,
            date: '2027-02-12',
            items: [
              {
                id: 'item-demo-1',
                placeId: 'rio-museu-amanha',
                title: 'Museu do Amanhã',
                time: '09:30',
                category: 'cultura',
                isIndoor: true,
                estimatedCost: 30,
                notes: 'Ótima primeira parada no Porto Maravilha.',
                completed: true,
                visitedAt: now,
              },
              {
                id: 'item-demo-2',
                placeId: 'rio-confeitaria-colombo',
                title: 'Confeitaria Colombo',
                time: '13:00',
                category: 'gastronomia',
                isIndoor: true,
                estimatedCost: 85,
                notes: 'Almoço e doces tradicionais.',
                completed: true,
                visitedAt: now,
              },
              {
                id: 'item-demo-3',
                placeId: 'rio-pao-acucar',
                title: 'Bondinho Pão de Açúcar',
                time: '16:00',
                category: 'natureza',
                isIndoor: false,
                estimatedCost: 185,
                notes: 'Subir no fim da tarde para ver o pôr do sol.',
                completed: false,
              },
            ],
          },
          {
            dayNumber: 2,
            date: '2027-02-13',
            items: [
              {
                id: 'item-demo-4',
                placeId: 'rio-jardim-botanico',
                title: 'Jardim Botânico do Rio',
                time: '09:00',
                category: 'natureza',
                isIndoor: false,
                estimatedCost: 70,
                notes: 'Passeio tranquilo pelas palmeiras.',
                completed: false,
              },
              {
                id: 'item-demo-5',
                placeId: 'rio-peixaria-urca',
                title: 'Cozinha do Mar da Urca',
                time: '13:00',
                category: 'gastronomia',
                isIndoor: true,
                estimatedCost: 115,
                notes: 'Moqueca com vista para a baía.',
                completed: false,
              },
            ],
          },
          {
            dayNumber: 3,
            date: '2027-02-14',
            items: [
              {
                id: 'item-demo-6',
                placeId: 'rio-real-gabinete',
                title: 'Real Gabinete Português de Leitura',
                time: '10:00',
                category: 'cultura',
                isIndoor: true,
                estimatedCost: 0,
                notes: 'Entrada gratuita no Centro.',
                completed: false,
              },
            ],
          },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
    expenses: [
      {
        id: 'exp-demo-1',
        userId: demoUserId,
        tripId: 'trip-demo-rio',
        category: 'passagens',
        description: 'Passagem aérea ida e volta (SP -> RIO)',
        amount: 460,
        date: '2027-01-15',
        paymentMethod: 'Cartão de Crédito',
        createdAt: now,
      },
      {
        id: 'exp-demo-2',
        userId: demoUserId,
        tripId: 'trip-demo-rio',
        category: 'hospedagem',
        description: '2 diárias Hotel Glória Conforto',
        amount: 520,
        date: '2027-01-16',
        paymentMethod: 'Pix',
        createdAt: now,
      },
      {
        id: 'exp-demo-3',
        userId: demoUserId,
        tripId: 'trip-demo-rio',
        category: 'alimentacao',
        description: 'Almoço e café na Confeitaria Colombo',
        amount: 92,
        date: '2027-02-12',
        paymentMethod: 'Cartão de Débito',
        createdAt: now,
      },
    ],
    journalEntries: [
      {
        id: 'journal-demo-1',
        userId: demoUserId,
        tripId: 'trip-demo-rio',
        cityName: 'Rio de Janeiro',
        title: 'Primeiro dia pelo Centro Histórico',
        date: '2027-02-12',
        mood: 'Encantada',
        notes: 'Começamos no Museu do Amanhã e fechamos a manhã com café e pastel de nata na Confeitaria Colombo. Fácil de caminhar e super acessível.',
        photos: [],
        createdAt: now,
      },
    ],
    stamps: [
      {
        id: 'stamp-demo-1',
        userId: demoUserId,
        code: 'PRIMEIRA_ROTA',
        title: 'Primeira Rota',
        description: 'Criou seu primeiro cronograma no Caderno de Rota.',
        cityName: 'Rio de Janeiro',
        category: 'marco',
        earnedAt: now,
      },
      {
        id: 'stamp-demo-2',
        userId: demoUserId,
        code: 'RIO_AMANHA',
        title: 'Explorador do Amanhã',
        description: 'Visitou o Museu do Amanhã.',
        cityName: 'Rio de Janeiro',
        category: 'lugar',
        earnedAt: now,
        placeId: 'rio-museu-amanha',
      },
      {
        id: 'stamp-demo-3',
        userId: demoUserId,
        code: 'RIO_COLOMBO',
        title: 'Chá Histórico',
        description: 'Visitou a Confeitaria Colombo.',
        cityName: 'Rio de Janeiro',
        category: 'lugar',
        earnedAt: now,
        placeId: 'rio-confeitaria-colombo',
      },
    ],
  };
}

export class JsonFileRepository implements IDataRepository {
  private readonly filePath: string;
  private state: DatabaseState;

  constructor(filePath?: string) {
    this.filePath = filePath ?? path.resolve(process.cwd(), 'data', 'db.json');
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        return JSON.parse(raw) as DatabaseState;
      }
    } catch {
      // Fall back to fresh seed if corrupted
    }
    const seeded = createSeedState();
    this.persist(seeded);
    return seeded;
  }

  private persist(nextState: DatabaseState = this.state): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(nextState, null, 2), 'utf-8');
    fs.renameSync(tempPath, this.filePath);
  }

  findUserByEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === normalized);
  }

  findUserById(id: string): User | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  createUser(user: User): User {
    this.state.users.push(user);
    this.persist();
    return user;
  }

  listTripsByUser(userId: string): Trip[] {
    return this.state.trips
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  findTripById(tripId: string): Trip | undefined {
    return this.state.trips.find((t) => t.id === tripId);
  }

  saveTrip(trip: Trip): Trip {
    const idx = this.state.trips.findIndex((t) => t.id === trip.id);
    if (idx >= 0) {
      this.state.trips[idx] = trip;
    } else {
      this.state.trips.push(trip);
    }
    this.persist();
    return trip;
  }

  deleteTrip(tripId: string, userId: string): boolean {
    const before = this.state.trips.length;
    this.state.trips = this.state.trips.filter((t) => !(t.id === tripId && t.userId === userId));
    if (this.state.trips.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  listExpensesByUser(userId: string, tripId?: string): Expense[] {
    return this.state.expenses
      .filter((e) => e.userId === userId && (!tripId || e.tripId === tripId))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  createExpense(expense: Expense): Expense {
    this.state.expenses.push(expense);
    this.persist();
    return expense;
  }

  deleteExpense(expenseId: string, userId: string): boolean {
    const before = this.state.expenses.length;
    this.state.expenses = this.state.expenses.filter(
      (e) => !(e.id === expenseId && e.userId === userId)
    );
    if (this.state.expenses.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  listJournalByUser(userId: string): JournalEntry[] {
    return this.state.journalEntries
      .filter((j) => j.userId === userId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  createJournalEntry(entry: JournalEntry): JournalEntry {
    this.state.journalEntries.push(entry);
    this.persist();
    return entry;
  }

  deleteJournalEntry(entryId: string, userId: string): boolean {
    const before = this.state.journalEntries.length;
    this.state.journalEntries = this.state.journalEntries.filter(
      (j) => !(j.id === entryId && j.userId === userId)
    );
    if (this.state.journalEntries.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  listStampsByUser(userId: string): EarnedStamp[] {
    return this.state.stamps
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  }

  grantStampIfMissing(stamp: EarnedStamp): { stamp: EarnedStamp; newlyEarned: boolean } {
    const existing = this.state.stamps.find(
      (s) => s.userId === stamp.userId && s.code === stamp.code
    );
    if (existing) {
      return { stamp: existing, newlyEarned: false };
    }
    this.state.stamps.push(stamp);
    this.persist();
    return { stamp, newlyEarned: true };
  }
}
