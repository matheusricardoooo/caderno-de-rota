import {
  ActivityType,
  City,
  DashboardData,
  EarnedStamp,
  Expense,
  FlightQuote,
  HotelQuote,
  JournalEntry,
  JournalPhoto,
  OptionItem,
  OriginHub,
  Place,
  RestaurantType,
  StampCatalogItem,
  Trip,
  TripDay,
  TripPreferences,
  User,
} from '../types';

const TOKEN_KEY = 'caderno_rota_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly requiresAuth = false
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...init, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      data.error || 'Não foi possível concluir a solicitação.',
      res.status,
      Boolean(data.requiresAuth)
    );
  }
  return data as T;
}

export const api = {
  // Catalog (Public)
  getCatalog(params?: Record<string, string | boolean | undefined>) {
    const query = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== '' && v !== 'all') {
          query.set(k, String(v));
        }
      }
    }
    const qs = query.toString();
    return request<{
      cities: City[];
      places: Place[];
      restaurantOptions: OptionItem<RestaurantType>[];
      activityOptions: OptionItem<ActivityType>[];
      originHubs: OriginHub[];
    }>(`/api/catalog${qs ? `?${qs}` : ''}`);
  },

  getRainMode(cityId: string) {
    return request<{ city: City; rainTip: string; indoorPlaces: Place[] }>(
      `/api/catalog/rain-mode/${encodeURIComponent(cityId)}`
    );
  },

  previewItinerary(payload: {
    cityId: string;
    startDate: string;
    endDate: string;
    budget: number;
    preferences: TripPreferences;
    rainMode?: boolean;
  }) {
    return request<{
      cityName: string;
      days: TripDay[];
      estimatedTotalCost: number;
      budgetNote: string;
    }>('/api/itinerary/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  searchFlights(params: {
    origin: string;
    destinationCityId: string;
    departDate: string;
    returnDate?: string;
    passengers: number;
    cabin: 'economica' | 'executiva';
  }) {
    const q = new URLSearchParams({
      origin: params.origin,
      destinationCityId: params.destinationCityId,
      departDate: params.departDate,
      passengers: String(params.passengers),
      cabin: params.cabin,
    });
    if (params.returnDate) q.set('returnDate', params.returnDate);
    return request<{ quotes: FlightQuote[]; note: string }>(`/api/travel/flights?${q.toString()}`);
  },

  searchHotels(params: {
    cityId: string;
    checkIn: string;
    checkOut: string;
    maxPricePerNight?: number;
    tier?: string;
  }) {
    const q = new URLSearchParams({
      cityId: params.cityId,
      checkIn: params.checkIn,
      checkOut: params.checkOut,
    });
    if (params.maxPricePerNight) q.set('maxPricePerNight', String(params.maxPricePerNight));
    if (params.tier && params.tier !== 'todos') q.set('tier', params.tier);
    return request<{ quotes: HotelQuote[]; nights: number; note: string }>(
      `/api/travel/hotels?${q.toString()}`
    );
  },

  getStampsCatalog() {
    return request<{ catalog: StampCatalogItem[] }>('/api/stamps/catalog');
  },

  // Auth
  me() {
    return request<{ user: User | null }>('/api/auth/me');
  },

  register(name: string, email: string, password: string) {
    return request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  login(email: string, password: string) {
    return request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  // Trips
  listTrips() {
    return request<{ trips: Trip[] }>('/api/trips');
  },

  createTrip(payload: {
    title: string;
    cityId: string;
    startDate: string;
    endDate: string;
    budget: number;
    mode: 'manual' | 'automatico';
    preferences: TripPreferences;
    rainMode?: boolean;
    initialPlaceId?: string;
    initialItems?: { dayNumber: number; placeId: string; time?: string }[];
  }) {
    return request<{ trip: Trip; earnedStamp: EarnedStamp | null }>('/api/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteTrip(tripId: string) {
    return request<{ deleted: boolean }>(`/api/trips/${encodeURIComponent(tripId)}`, {
      method: 'DELETE',
    });
  },

  addTripItem(
    tripId: string,
    payload: {
      dayNumber: number;
      placeId?: string;
      title?: string;
      time?: string;
      category?: string;
      isIndoor?: boolean;
      estimatedCost?: number;
      notes?: string;
      addedViaRainMode?: boolean;
    }
  ) {
    return request<{ trip: Trip; earnedStamp: EarnedStamp | null }>(
      `/api/trips/${encodeURIComponent(tripId)}/items`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  swapTripItem(tripId: string, itemId: string, replacementPlaceId: string) {
    return request<{ trip: Trip; earnedStamp: EarnedStamp | null }>(
      `/api/trips/${encodeURIComponent(tripId)}/items/${encodeURIComponent(itemId)}/swap`,
      { method: 'PATCH', body: JSON.stringify({ replacementPlaceId }) }
    );
  },

  toggleTripItem(tripId: string, itemId: string) {
    return request<{ trip: Trip; earnedStamp: EarnedStamp | null }>(
      `/api/trips/${encodeURIComponent(tripId)}/items/${encodeURIComponent(itemId)}/toggle`,
      { method: 'PATCH' }
    );
  },

  deleteTripItem(tripId: string, itemId: string) {
    return request<{ trip: Trip }>(
      `/api/trips/${encodeURIComponent(tripId)}/items/${encodeURIComponent(itemId)}`,
      { method: 'DELETE' }
    );
  },

  // Expenses
  listExpenses(tripId?: string) {
    const qs = tripId ? `?tripId=${encodeURIComponent(tripId)}` : '';
    return request<{ expenses: Expense[] }>(`/api/expenses${qs}`);
  },

  createExpense(payload: {
    tripId?: string;
    category: string;
    description: string;
    amount: number;
    date: string;
    paymentMethod: string;
  }) {
    return request<{ expense: Expense; earnedStamp: EarnedStamp | null }>('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteExpense(expenseId: string) {
    return request<{ deleted: boolean }>(`/api/expenses/${encodeURIComponent(expenseId)}`, {
      method: 'DELETE',
    });
  },

  // Journal
  listJournal() {
    return request<{ entries: JournalEntry[] }>('/api/journal');
  },

  createJournal(payload: {
    tripId?: string;
    cityName: string;
    title: string;
    date: string;
    mood: string;
    notes: string;
    photos: JournalPhoto[];
  }) {
    return request<{ entry: JournalEntry; earnedStamp: EarnedStamp | null }>('/api/journal', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteJournal(entryId: string) {
    return request<{ deleted: boolean }>(`/api/journal/${encodeURIComponent(entryId)}`, {
      method: 'DELETE',
    });
  },

  // Stamps & Dashboard
  listStamps() {
    return request<{
      earned: EarnedStamp[];
      catalog: StampCatalogItem[];
      rank: { label: string; nextGoal: number };
    }>('/api/stamps');
  },

  claimPlaceStamp(placeId: string) {
    return request<{ stamp: EarnedStamp; newlyEarned: boolean }>('/api/stamps/claim', {
      method: 'POST',
      body: JSON.stringify({ placeId }),
    });
  },

  getDashboard() {
    return request<DashboardData>('/api/dashboard');
  },
};
