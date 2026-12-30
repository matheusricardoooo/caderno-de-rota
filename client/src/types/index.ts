export type PlaceCategory =
  | 'cultura'
  | 'natureza'
  | 'gastronomia'
  | 'aventura'
  | 'compras'
  | 'vida_noturna'
  | 'familia';

export type RestaurantType =
  | 'regional'
  | 'cafeteria'
  | 'vegetariano'
  | 'frutos_do_mar'
  | 'alta_gastronomia'
  | 'economico';

export type ActivityType =
  | 'cultura_museus'
  | 'natureza_praias'
  | 'aventura_trilhas'
  | 'gastronomia'
  | 'compras_feiras'
  | 'vida_noturna'
  | 'familia_relax';

export type TripPace = 'tranquilo' | 'equilibrado' | 'intenso';

export type ExpenseCategory =
  | 'passagens'
  | 'hospedagem'
  | 'alimentacao'
  | 'passeios'
  | 'transporte'
  | 'compras'
  | 'outros';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface City {
  id: string;
  name: string;
  stateOrCountry: string;
  region: string;
  description: string;
  avgDailyBudget: number;
  bestSeason: string;
  rainTip: string;
  airportCode: string;
}

export interface Place {
  id: string;
  cityId: string;
  name: string;
  category: PlaceCategory;
  activityType: ActivityType;
  restaurantType?: RestaurantType;
  isIndoor: boolean;
  rainFriendlyReason?: string;
  avgCost: number;
  durationMinutes: number;
  neighborhood: string;
  description: string;
  accessibilityNotes: string;
  stampCode: string;
  stampTitle: string;
}

export interface OptionItem<T extends string = string> {
  id: T;
  label: string;
  description: string;
}

export interface OriginHub {
  code: string;
  name: string;
}

export interface ItineraryItem {
  id: string;
  placeId?: string;
  title: string;
  time: string;
  category: PlaceCategory;
  isIndoor: boolean;
  estimatedCost: number;
  notes: string;
  completed: boolean;
  visitedAt?: string;
}

export interface TripDay {
  dayNumber: number;
  date: string;
  items: ItineraryItem[];
}

export interface TripPreferences {
  restaurantTypes: RestaurantType[];
  activityTypes: ActivityType[];
  pace: TripPace;
}

export interface Trip {
  id: string;
  userId: string;
  title: string;
  cityId: string;
  cityName: string;
  startDate: string;
  endDate: string;
  budget: number;
  mode: 'manual' | 'automatico';
  preferences: TripPreferences;
  days: TripDay[];
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  tripId?: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  createdAt: string;
}

export interface JournalPhoto {
  id?: string;
  dataUrl: string;
  caption: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export interface JournalEntry {
  id: string;
  userId: string;
  tripId?: string;
  cityName: string;
  title: string;
  date: string;
  mood: string;
  notes: string;
  photos: JournalPhoto[];
  createdAt: string;
}

export interface EarnedStamp {
  id: string;
  userId: string;
  code: string;
  title: string;
  description: string;
  cityName: string;
  category: 'lugar' | 'cidade' | 'chuva' | 'diario' | 'financeiro' | 'marco';
  earnedAt: string;
  placeId?: string;
}

export interface StampCatalogItem {
  code: string;
  title: string;
  description: string;
  cityName: string;
  category: EarnedStamp['category'];
  placeId?: string;
}

export interface FlightQuote {
  id: string;
  airline: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  cabin: 'economica' | 'executiva';
  pricePerPerson: number;
  totalPrice: number;
  baggageIncluded: boolean;
}

export interface HotelQuote {
  id: string;
  name: string;
  cityId: string;
  cityName: string;
  neighborhood: string;
  rating: number;
  reviewCount: number;
  pricePerNight: number;
  totalPrice: number;
  nights: number;
  breakfastIncluded: boolean;
  freeCancellation: boolean;
  accessibilityFeature: string;
  tier: 'economico' | 'conforto' | 'premium';
}

export interface DashboardData {
  summary: {
    totalTrips: number;
    citiesCount: number;
    cities: string[];
    totalStamps: number;
    totalAvailableStamps: number;
    rank: { label: string; nextGoal: number };
    totalPlannedActivities: number;
    totalCompletedActivities: number;
    totalPlannedBudget: number;
    totalSpent: number;
    spendingByCategory: Record<string, number>;
    totalJournalEntries: number;
    totalPhotos: number;
    bytesSavedByCompression: number;
    totalOriginalBytes: number;
    totalCompressedBytes: number;
  };
  recentStamps: EarnedStamp[];
  upcomingTrips: Trip[];
}
