import crypto from 'node:crypto';
import { CITIES, PLACES } from '../data/catalog.js';
import {
  ItineraryItem,
  Place,
  TripDay,
  TripPace,
  TripPreferences,
} from '../types/domain.js';

export function buildDateRange(startDate: string, endDate: string): string[] {
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    const today = new Date().toISOString().slice(0, 10);
    return [today];
  }

  const dates: string[] = [];
  const current = new Date(start);
  const maxDays = 14;

  while (current <= end && dates.length < maxDays) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  if (dates.length === 0) {
    dates.push(startDate);
  }
  return dates;
}

export function buildEmptyDays(startDate: string, endDate: string): TripDay[] {
  return buildDateRange(startDate, endDate).map((date, idx) => ({
    dayNumber: idx + 1,
    date,
    items: [],
  }));
}

function getSlotsForPace(pace: TripPace): { time: string; preferRestaurant: boolean }[] {
  if (pace === 'tranquilo') {
    return [
      { time: '10:00', preferRestaurant: false },
      { time: '13:30', preferRestaurant: true },
    ];
  }
  if (pace === 'intenso') {
    return [
      { time: '09:00', preferRestaurant: false },
      { time: '12:30', preferRestaurant: true },
      { time: '15:30', preferRestaurant: false },
      { time: '19:30', preferRestaurant: true },
    ];
  }
  return [
    { time: '09:30', preferRestaurant: false },
    { time: '13:00', preferRestaurant: true },
    { time: '16:00', preferRestaurant: false },
  ];
}

function scorePlace(
  place: Place,
  preferences: TripPreferences,
  perSlotBudget: number,
  preferRestaurant: boolean
): number {
  let score = 10;

  if (preferRestaurant) {
    if (place.category === 'gastronomia') score += 35;
    if (place.restaurantType && preferences.restaurantTypes.includes(place.restaurantType)) {
      score += 45;
    }
  } else {
    if (place.category !== 'gastronomia') score += 20;
    if (preferences.activityTypes.includes(place.activityType)) {
      score += 40;
    }
  }

  // Reward places that fit comfortably within daily activity budget
  if (place.avgCost <= perSlotBudget) {
    score += 25;
  } else if (place.avgCost <= perSlotBudget * 1.4) {
    score += 8;
  } else {
    score -= 18;
  }

  if (place.avgCost === 0 && perSlotBudget < 80) {
    score += 15;
  }

  return score;
}

export interface GenerateItineraryInput {
  cityId: string;
  startDate: string;
  endDate: string;
  budget: number;
  preferences: TripPreferences;
  rainMode?: boolean;
}

export function generateAutomaticItinerary(input: GenerateItineraryInput): {
  cityName: string;
  days: TripDay[];
  estimatedTotalCost: number;
  budgetNote: string;
} {
  const city = CITIES.find((c) => c.id === input.cityId) ?? CITIES[0];
  const dates = buildDateRange(input.startDate, input.endDate);
  const slots = getSlotsForPace(input.preferences.pace);

  let cityPlaces = PLACES.filter((p) => p.cityId === city.id);
  if (input.rainMode) {
    const indoorOnly = cityPlaces.filter((p) => p.isIndoor);
    if (indoorOnly.length > 0) {
      cityPlaces = indoorOnly;
    }
  }

  // Reserve ~55% of trip budget for flights/lodging if user enters full trip budget,
  // or distribute cleanly across daily activities & meals.
  const activityBudgetPool = Math.max(input.budget * 0.65, 100);
  const perSlotBudget = activityBudgetPool / Math.max(dates.length * slots.length, 1);

  const usedIds = new Set<string>();
  let runningCost = 0;

  const days: TripDay[] = dates.map((date, dayIndex) => {
    const items: ItineraryItem[] = [];

    for (const slot of slots) {
      const available = cityPlaces.filter((p) => !usedIds.has(p.id));
      const pool = available.length > 0 ? available : cityPlaces;

      const ranked = [...pool].sort(
        (a, b) =>
          scorePlace(b, input.preferences, perSlotBudget, slot.preferRestaurant) -
          scorePlace(a, input.preferences, perSlotBudget, slot.preferRestaurant)
      );

      const chosen = ranked[0];
      if (!chosen) continue;

      usedIds.add(chosen.id);
      runningCost += chosen.avgCost;

      items.push({
        id: `itm_${crypto.randomUUID().slice(0, 8)}`,
        placeId: chosen.id,
        title: chosen.name,
        time: slot.time,
        category: chosen.category,
        isIndoor: chosen.isIndoor,
        estimatedCost: chosen.avgCost,
        notes: chosen.isIndoor && chosen.rainFriendlyReason
          ? `${chosen.neighborhood} • Local coberto (${chosen.rainFriendlyReason})`
          : `${chosen.neighborhood} • ${chosen.description}`,
        completed: false,
      });
    }

    return {
      dayNumber: dayIndex + 1,
      date,
      items,
    };
  });

  const budgetNote =
    runningCost <= input.budget
      ? `Passeios e refeições estimados em R$ ${runningCost.toFixed(0)}, deixando R$ ${(input.budget - runningCost).toFixed(0)} de margem no orçamento.`
      : `Estimativa de R$ ${runningCost.toFixed(0)} ficou acima do orçamento informado. Você pode trocar passeios pagos por opções gratuitas.`;

  return {
    cityName: city.name,
    days,
    estimatedTotalCost: runningCost,
    budgetNote,
  };
}
