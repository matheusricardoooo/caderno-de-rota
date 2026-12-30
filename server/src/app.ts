import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import {
  ACTIVITY_OPTIONS,
  CITIES,
  PLACES,
  RESTAURANT_OPTIONS,
} from './data/catalog.js';
import { createAuthMiddleware, AuthenticatedRequest } from './middleware/auth.js';
import { IDataRepository, JsonFileRepository } from './repositories/store.js';
import { AuthService } from './services/authService.js';
import { buildEmptyDays, generateAutomaticItinerary } from './services/itineraryService.js';
import { getStampCatalog, StampService } from './services/stampService.js';
import { getOriginHubs, searchFlights, searchHotels } from './services/travelSearchService.js';
import {
  Expense,
  ExpenseCategory,
  ItineraryItem,
  JournalEntry,
  JournalPhoto,
  PlaceCategory,
  Trip,
  TripPreferences,
} from './types/domain.js';

export function createApp(customRepo?: IDataRepository) {
  const repo = customRepo ?? new JsonFileRepository();
  const authService = new AuthService(repo);
  const stampService = new StampService(repo);
  const { attachUser, requireAuth } = createAuthMiddleware(repo);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(attachUser);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'Caderno de Rota',
      version: '0.1.0',
      databaseMode: 'repository-json-mvp',
    });
  });

  // =========================================================================
  // PUBLIC CATALOG & FREE BROWSING (No login required!)
  // =========================================================================
  app.get('/api/catalog', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const indoorOnly = req.query.indoorOnly === 'true';
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const activityType =
      typeof req.query.activityType === 'string' ? req.query.activityType : undefined;
    const restaurantType =
      typeof req.query.restaurantType === 'string' ? req.query.restaurantType : undefined;
    const maxCost = req.query.maxCost ? Number(req.query.maxCost) : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const filteredPlaces = PLACES.filter((place) => {
      if (cityId && cityId !== 'all' && place.cityId !== cityId) return false;
      if (indoorOnly && !place.isIndoor) return false;
      if (category && category !== 'all' && place.category !== category) return false;
      if (activityType && activityType !== 'all' && place.activityType !== activityType) return false;
      if (restaurantType && restaurantType !== 'all' && place.restaurantType !== restaurantType) {
        return false;
      }
      if (typeof maxCost === 'number' && !Number.isNaN(maxCost) && place.avgCost > maxCost) {
        return false;
      }
      if (q) {
        const city = CITIES.find((c) => c.id === place.cityId);
        const haystack = `${place.name} ${place.description} ${place.neighborhood} ${city?.name ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    res.json({
      cities: CITIES,
      places: filteredPlaces,
      restaurantOptions: RESTAURANT_OPTIONS,
      activityOptions: ACTIVITY_OPTIONS,
      originHubs: getOriginHubs(),
    });
  });

  // Dedicated Rain Mode endpoint (public)
  app.get('/api/catalog/rain-mode/:cityId', (req, res) => {
    const city = CITIES.find((c) => c.id === req.params.cityId);
    if (!city) {
      res.status(404).json({ error: 'Cidade não encontrada.' });
      return;
    }
    const indoorPlaces = PLACES.filter((p) => p.cityId === city.id && p.isIndoor);
    res.json({
      city,
      rainTip: city.rainTip,
      indoorPlaces,
    });
  });

  // Public itinerary preview so unauthenticated visitors can test the generator freely!
  app.post('/api/itinerary/preview', (req, res) => {
    const { cityId, startDate, endDate, budget, preferences, rainMode } = req.body ?? {};
    const safePrefs: TripPreferences = {
      restaurantTypes: Array.isArray(preferences?.restaurantTypes)
        ? preferences.restaurantTypes
        : ['regional', 'cafeteria'],
      activityTypes: Array.isArray(preferences?.activityTypes)
        ? preferences.activityTypes
        : ['cultura_museus', 'gastronomia'],
      pace:
        preferences?.pace === 'tranquilo' || preferences?.pace === 'intenso'
          ? preferences.pace
          : 'equilibrado',
    };

    const result = generateAutomaticItinerary({
      cityId: typeof cityId === 'string' ? cityId : 'rio-de-janeiro',
      startDate: typeof startDate === 'string' ? startDate : new Date().toISOString().slice(0, 10),
      endDate: typeof endDate === 'string' ? endDate : new Date().toISOString().slice(0, 10),
      budget: Number(budget) > 0 ? Number(budget) : 1000,
      preferences: safePrefs,
      rainMode: Boolean(rainMode),
    });

    res.json(result);
  });

  // Public travel search (Flights & Hotels)
  app.get('/api/travel/flights', (req, res) => {
    const origin = typeof req.query.origin === 'string' ? req.query.origin : 'GRU';
    const destinationCityId =
      typeof req.query.destinationCityId === 'string'
        ? req.query.destinationCityId
        : 'rio-de-janeiro';
    const departDate =
      typeof req.query.departDate === 'string'
        ? req.query.departDate
        : new Date().toISOString().slice(0, 10);
    const returnDate =
      typeof req.query.returnDate === 'string' && req.query.returnDate.length > 0
        ? req.query.returnDate
        : undefined;
    const passengers = Number(req.query.passengers) || 1;
    const cabin = req.query.cabin === 'executiva' ? 'executiva' : 'economica';

    res.json(
      searchFlights({
        origin,
        destinationCityId,
        departDate,
        returnDate,
        passengers,
        cabin,
      })
    );
  });

  app.get('/api/travel/hotels', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : 'rio-de-janeiro';
    const checkIn =
      typeof req.query.checkIn === 'string'
        ? req.query.checkIn
        : new Date().toISOString().slice(0, 10);
    const checkOut =
      typeof req.query.checkOut === 'string'
        ? req.query.checkOut
        : new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const maxPricePerNight = req.query.maxPricePerNight
      ? Number(req.query.maxPricePerNight)
      : undefined;
    const tier =
      req.query.tier === 'economico' ||
      req.query.tier === 'conforto' ||
      req.query.tier === 'premium'
        ? req.query.tier
        : 'todos';

    res.json(searchHotels({ cityId, checkIn, checkOut, maxPricePerNight, tier }));
  });

  // Public stamps catalog (so guests can see what stamps exist)
  app.get('/api/stamps/catalog', (_req, res) => {
    res.json({ catalog: getStampCatalog() });
  });

  // =========================================================================
  // AUTHENTICATION (On-demand registration / login)
  // =========================================================================
  app.post('/api/auth/register', (req, res) => {
    try {
      const { name, email, password } = req.body ?? {};
      const result = authService.register(String(name ?? ''), String(email ?? ''), String(password ?? ''));
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao cadastrar.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const result = authService.login(String(email ?? ''), String(password ?? ''));
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Falha no login.' });
    }
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user ?? null });
  });

  // =========================================================================
  // TRIPS & ITINERARIES (Authenticated)
  // =========================================================================
  app.get('/api/trips', requireAuth, (req: AuthenticatedRequest, res) => {
    const trips = repo.listTripsByUser(req.user!.id);
    res.json({ trips });
  });

  app.post('/api/trips', requireAuth, (req: AuthenticatedRequest, res) => {
    const {
      title,
      cityId,
      startDate,
      endDate,
      budget,
      mode,
      preferences,
      rainMode,
      initialPlaceId,
      initialItems,
    } = req.body ?? {};

    const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
    const safeStart =
      typeof startDate === 'string' && startDate.length >= 10
        ? startDate
        : new Date().toISOString().slice(0, 10);
    const safeEnd =
      typeof endDate === 'string' && endDate.length >= 10 ? endDate : safeStart;
    const safeBudget = Number(budget) > 0 ? Number(budget) : 1200;
    const safeMode: 'manual' | 'automatico' = mode === 'manual' ? 'manual' : 'automatico';
    const safePrefs: TripPreferences = {
      restaurantTypes: Array.isArray(preferences?.restaurantTypes)
        ? preferences.restaurantTypes
        : ['regional'],
      activityTypes: Array.isArray(preferences?.activityTypes)
        ? preferences.activityTypes
        : ['cultura_museus', 'gastronomia'],
      pace:
        preferences?.pace === 'tranquilo' || preferences?.pace === 'intenso'
          ? preferences.pace
          : 'equilibrado',
    };

    const days =
      safeMode === 'automatico'
        ? generateAutomaticItinerary({
            cityId: city.id,
            startDate: safeStart,
            endDate: safeEnd,
            budget: safeBudget,
            preferences: safePrefs,
            rainMode: Boolean(rainMode),
          }).days
        : buildEmptyDays(safeStart, safeEnd);

    if (Array.isArray(initialItems) && days.length > 0) {
      for (const raw of initialItems as { dayNumber?: number; placeId?: string; time?: string }[]) {
        if (!raw || typeof raw.placeId !== 'string') continue;
        const place = PLACES.find((p) => p.id === raw.placeId);
        if (!place) continue;
        const targetDay =
          days.find((d) => d.dayNumber === Number(raw.dayNumber)) ?? days[0];
        targetDay.items.push({
          id: `itm_${crypto.randomUUID().slice(0, 8)}`,
          placeId: place.id,
          title: place.name,
          time: typeof raw.time === 'string' && raw.time ? raw.time : '10:00',
          category: place.category,
          isIndoor: place.isIndoor,
          estimatedCost: place.avgCost,
          notes: `${place.neighborhood} • ${place.description}`,
          completed: false,
        });
      }
      for (const day of days) {
        day.items.sort((a, b) => a.time.localeCompare(b.time));
      }
    }

    if (initialPlaceId && days.length > 0) {
      const place = PLACES.find((p) => p.id === initialPlaceId);
      if (place) {
        const alreadyPresent = days.some((d) =>
          d.items.some((item) => item.placeId === place.id)
        );
        if (!alreadyPresent) {
          days[0].items.unshift({
            id: `itm_${crypto.randomUUID().slice(0, 8)}`,
            placeId: place.id,
            title: place.name,
            time: '10:00',
            category: place.category,
            isIndoor: place.isIndoor,
            estimatedCost: place.avgCost,
            notes: `${place.neighborhood} • ${place.description}`,
            completed: false,
          });
        }
      }
    }

    const now = new Date().toISOString();
    const trip: Trip = {
      id: `trp_${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      title:
        typeof title === 'string' && title.trim().length > 0
          ? title.trim()
          : `Roteiro em ${city.name}`,
      cityId: city.id,
      cityName: city.name,
      startDate: safeStart,
      endDate: safeEnd,
      budget: safeBudget,
      mode: safeMode,
      preferences: safePrefs,
      days,
      createdAt: now,
      updatedAt: now,
    };

    repo.saveTrip(trip);
    const stampResult = stampService.grantMilestone(req.user!.id, 'PRIMEIRA_ROTA', city.name);

    res.status(201).json({
      trip,
      earnedStamp: stampResult?.newlyEarned ? stampResult.stamp : null,
    });
  });

  app.delete('/api/trips/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const deleted = repo.deleteTrip(String(req.params.id), req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Cronograma não encontrado.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Add an item (catalog place or manual custom entry) to a trip day
  app.post('/api/trips/:id/items', requireAuth, (req: AuthenticatedRequest, res) => {
    const trip = repo.findTripById(String(req.params.id));
    if (!trip || trip.userId !== req.user!.id) {
      res.status(404).json({ error: 'Cronograma não encontrado.' });
      return;
    }

    const { dayNumber, placeId, title, time, category, isIndoor, estimatedCost, notes, addedViaRainMode } =
      req.body ?? {};
    const targetDay =
      trip.days.find((d) => d.dayNumber === Number(dayNumber)) ?? trip.days[0];
    if (!targetDay) {
      res.status(400).json({ error: 'Dia inválido no cronograma.' });
      return;
    }

    let newItem: ItineraryItem;
    if (placeId) {
      const place = PLACES.find((p) => p.id === placeId);
      if (!place) {
        res.status(404).json({ error: 'Lugar não encontrado no catálogo.' });
        return;
      }
      newItem = {
        id: `itm_${crypto.randomUUID().slice(0, 8)}`,
        placeId: place.id,
        title: place.name,
        time: typeof time === 'string' && time ? time : '14:00',
        category: place.category,
        isIndoor: place.isIndoor,
        estimatedCost: place.avgCost,
        notes:
          typeof notes === 'string' && notes.trim()
            ? notes.trim()
            : `${place.neighborhood} • ${place.rainFriendlyReason ?? place.description}`,
        completed: false,
      };
    } else {
      if (typeof title !== 'string' || title.trim().length < 2) {
        res.status(400).json({ error: 'Informe o nome da atividade.' });
        return;
      }
      newItem = {
        id: `itm_${crypto.randomUUID().slice(0, 8)}`,
        title: title.trim(),
        time: typeof time === 'string' && time ? time : '10:00',
        category: (category as PlaceCategory) || 'cultura',
        isIndoor: Boolean(isIndoor),
        estimatedCost: Math.max(0, Number(estimatedCost) || 0),
        notes: typeof notes === 'string' ? notes.trim() : '',
        completed: false,
      };
    }

    targetDay.items.push(newItem);
    targetDay.items.sort((a, b) => a.time.localeCompare(b.time));
    trip.updatedAt = new Date().toISOString();
    repo.saveTrip(trip);

    let earnedStamp = null;
    if (addedViaRainMode) {
      const resStamp = stampService.grantMilestone(
        req.user!.id,
        'MODO_CHUVA_ATIVADO',
        trip.cityName
      );
      if (resStamp?.newlyEarned) earnedStamp = resStamp.stamp;
    }

    res.status(201).json({ trip, item: newItem, earnedStamp });
  });

  // Swap an outdoor item with an indoor Rain Mode suggestion
  app.patch('/api/trips/:id/items/:itemId/swap', requireAuth, (req: AuthenticatedRequest, res) => {
    const trip = repo.findTripById(String(req.params.id));
    if (!trip || trip.userId !== req.user!.id) {
      res.status(404).json({ error: 'Cronograma não encontrado.' });
      return;
    }

    const { replacementPlaceId } = req.body ?? {};
    const place = PLACES.find((p) => p.id === replacementPlaceId);
    if (!place) {
      res.status(404).json({ error: 'Atração substituta não encontrada.' });
      return;
    }

    let updated = false;
    for (const day of trip.days) {
      const item = day.items.find((i) => i.id === String(req.params.itemId));
      if (item) {
        item.placeId = place.id;
        item.title = place.name;
        item.category = place.category;
        item.isIndoor = place.isIndoor;
        item.estimatedCost = place.avgCost;
        item.notes = `Modo Chuva: ${place.rainFriendlyReason ?? place.description}`;
        item.completed = false;
        updated = true;
        break;
      }
    }

    if (!updated) {
      res.status(404).json({ error: 'Atividade não encontrada no cronograma.' });
      return;
    }

    trip.updatedAt = new Date().toISOString();
    repo.saveTrip(trip);
    const stampResult = stampService.grantMilestone(
      req.user!.id,
      'MODO_CHUVA_ATIVADO',
      trip.cityName
    );

    res.json({
      trip,
      earnedStamp: stampResult?.newlyEarned ? stampResult.stamp : null,
    });
  });

  // Toggle completed/visited on an itinerary item -> awards place stamp!
  app.patch('/api/trips/:id/items/:itemId/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const trip = repo.findTripById(String(req.params.id));
    if (!trip || trip.userId !== req.user!.id) {
      res.status(404).json({ error: 'Cronograma não encontrado.' });
      return;
    }

    let targetItem: ItineraryItem | undefined;
    for (const day of trip.days) {
      const found = day.items.find((i) => i.id === String(req.params.itemId));
      if (found) {
        targetItem = found;
        break;
      }
    }

    if (!targetItem) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }

    targetItem.completed = !targetItem.completed;
    targetItem.visitedAt = targetItem.completed ? new Date().toISOString() : undefined;
    trip.updatedAt = new Date().toISOString();
    repo.saveTrip(trip);

    let earnedStamp = null;
    if (targetItem.completed && targetItem.placeId) {
      const stampRes = stampService.grantPlaceStamp(req.user!.id, targetItem.placeId);
      if (stampRes?.newlyEarned) earnedStamp = stampRes.stamp;
    }

    res.json({ trip, item: targetItem, earnedStamp });
  });

  // Delete an item from a trip
  app.delete('/api/trips/:id/items/:itemId', requireAuth, (req: AuthenticatedRequest, res) => {
    const trip = repo.findTripById(String(req.params.id));
    if (!trip || trip.userId !== req.user!.id) {
      res.status(404).json({ error: 'Cronograma não encontrado.' });
      return;
    }

    for (const day of trip.days) {
      day.items = day.items.filter((i) => i.id !== String(req.params.itemId));
    }
    trip.updatedAt = new Date().toISOString();
    repo.saveTrip(trip);
    res.json({ trip });
  });

  // =========================================================================
  // EXPENSES / BUDGET MANAGEMENT (Authenticated)
  // =========================================================================
  app.get('/api/expenses', requireAuth, (req: AuthenticatedRequest, res) => {
    const tripId = typeof req.query.tripId === 'string' ? req.query.tripId : undefined;
    const expenses = repo.listExpensesByUser(req.user!.id, tripId);
    res.json({ expenses });
  });

  app.post('/api/expenses', requireAuth, (req: AuthenticatedRequest, res) => {
    const { tripId, category, description, amount, date, paymentMethod } = req.body ?? {};
    const parsedAmount = Number(amount);

    if (typeof description !== 'string' || description.trim().length < 2) {
      res.status(400).json({ error: 'Informe uma descrição para o gasto.' });
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      res.status(400).json({ error: 'Informe um valor maior que zero.' });
      return;
    }

    const expense: Expense = {
      id: `exp_${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      tripId: typeof tripId === 'string' && tripId.length > 0 ? tripId : undefined,
      category: (category as ExpenseCategory) || 'outros',
      description: description.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      date:
        typeof date === 'string' && date.length >= 10
          ? date
          : new Date().toISOString().slice(0, 10),
      paymentMethod:
        typeof paymentMethod === 'string' && paymentMethod.trim()
          ? paymentMethod.trim()
          : 'Pix',
      createdAt: new Date().toISOString(),
    };

    repo.createExpense(expense);
    const stampResult = stampService.grantMilestone(req.user!.id, 'CONTROLE_FINANCEIRO');

    res.status(201).json({
      expense,
      earnedStamp: stampResult?.newlyEarned ? stampResult.stamp : null,
    });
  });

  app.delete('/api/expenses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const deleted = repo.deleteExpense(String(req.params.id), req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Gasto não encontrado.' });
      return;
    }
    res.json({ deleted: true });
  });

  // =========================================================================
  // TRAVEL JOURNAL WITH COMPRESSED PHOTOS (Authenticated)
  // =========================================================================
  app.get('/api/journal', requireAuth, (req: AuthenticatedRequest, res) => {
    const entries = repo.listJournalByUser(req.user!.id);
    res.json({ entries });
  });

  app.post('/api/journal', requireAuth, (req: AuthenticatedRequest, res) => {
    const { tripId, cityName, title, date, mood, notes, photos } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ error: 'Informe um título para o registro do diário.' });
      return;
    }

    const safePhotos: JournalPhoto[] = Array.isArray(photos)
      ? photos.slice(0, 6).map((p: Partial<JournalPhoto>) => ({
          id: `pho_${crypto.randomUUID().slice(0, 8)}`,
          dataUrl: typeof p.dataUrl === 'string' ? p.dataUrl : '',
          caption: typeof p.caption === 'string' ? p.caption.trim() : '',
          originalBytes: Number(p.originalBytes) || 0,
          compressedBytes: Number(p.compressedBytes) || 0,
          width: Number(p.width) || 0,
          height: Number(p.height) || 0,
        }))
      : [];

    const entry: JournalEntry = {
      id: `jrn_${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      tripId: typeof tripId === 'string' && tripId ? tripId : undefined,
      cityName: typeof cityName === 'string' && cityName.trim() ? cityName.trim() : 'Viagem',
      title: title.trim(),
      date:
        typeof date === 'string' && date.length >= 10
          ? date
          : new Date().toISOString().slice(0, 10),
      mood: typeof mood === 'string' && mood.trim() ? mood.trim() : 'Feliz',
      notes: typeof notes === 'string' ? notes.trim() : '',
      photos: safePhotos.filter((p) => p.dataUrl.startsWith('data:image/')),
      createdAt: new Date().toISOString(),
    };

    repo.createJournalEntry(entry);
    const stampResult = stampService.grantMilestone(
      req.user!.id,
      'PRIMEIRO_DIARIO',
      entry.cityName
    );

    res.status(201).json({
      entry,
      earnedStamp: stampResult?.newlyEarned ? stampResult.stamp : null,
    });
  });

  app.delete('/api/journal/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const deleted = repo.deleteJournalEntry(String(req.params.id), req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Registro do diário não encontrado.' });
      return;
    }
    res.json({ deleted: true });
  });

  // =========================================================================
  // STAMPS & TRAVELER DASHBOARD (Authenticated)
  // =========================================================================
  app.get('/api/stamps', requireAuth, (req: AuthenticatedRequest, res) => {
    const earned = repo.listStampsByUser(req.user!.id);
    const catalog = getStampCatalog();
    const rank = stampService.getTravelerRank(earned.length);
    res.json({ earned, catalog, rank });
  });

  app.post('/api/stamps/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    const { placeId } = req.body ?? {};
    if (typeof placeId !== 'string' || !placeId) {
      res.status(400).json({ error: 'Informe o lugar visitado para resgatar o selo.' });
      return;
    }
    const result = stampService.grantPlaceStamp(req.user!.id, placeId);
    if (!result) {
      res.status(404).json({ error: 'Lugar não encontrado.' });
      return;
    }
    res.json(result);
  });

  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const trips = repo.listTripsByUser(userId);
    const expenses = repo.listExpensesByUser(userId);
    const journalEntries = repo.listJournalByUser(userId);
    const stamps = repo.listStampsByUser(userId);

    const citiesVisitedSet = new Set<string>();
    let totalPlannedActivities = 0;
    let totalCompletedActivities = 0;
    let totalPlannedBudget = 0;

    for (const trip of trips) {
      citiesVisitedSet.add(trip.cityName);
      totalPlannedBudget += trip.budget;
      for (const day of trip.days) {
        totalPlannedActivities += day.items.length;
        totalCompletedActivities += day.items.filter((i) => i.completed).length;
      }
    }

    for (const stamp of stamps) {
      if (stamp.cityName && stamp.cityName !== 'Geral') {
        citiesVisitedSet.add(stamp.cityName);
      }
    }

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const spendingByCategory: Record<string, number> = {};
    for (const e of expenses) {
      spendingByCategory[e.category] = (spendingByCategory[e.category] ?? 0) + e.amount;
    }

    let totalPhotos = 0;
    let totalOriginalBytes = 0;
    let totalCompressedBytes = 0;
    for (const entry of journalEntries) {
      for (const photo of entry.photos) {
        totalPhotos += 1;
        totalOriginalBytes += photo.originalBytes;
        totalCompressedBytes += photo.compressedBytes;
      }
    }

    const rank = stampService.getTravelerRank(stamps.length);

    res.json({
      summary: {
        totalTrips: trips.length,
        citiesCount: citiesVisitedSet.size,
        cities: Array.from(citiesVisitedSet),
        totalStamps: stamps.length,
        totalAvailableStamps: getStampCatalog().length,
        rank,
        totalPlannedActivities,
        totalCompletedActivities,
        totalPlannedBudget,
        totalSpent,
        spendingByCategory,
        totalJournalEntries: journalEntries.length,
        totalPhotos,
        bytesSavedByCompression: Math.max(0, totalOriginalBytes - totalCompressedBytes),
        totalOriginalBytes,
        totalCompressedBytes,
      },
      recentStamps: stamps.slice(0, 6),
      upcomingTrips: trips.slice(0, 3),
    });
  });

  // Serve built client in production if present
  const clientDistPath = path.resolve(process.cwd(), '..', 'client', 'dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^\/(?!api).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Erro interno no servidor. Tente novamente.' });
  });

  return app;
}
