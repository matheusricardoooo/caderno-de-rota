import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createApp } from '../app.js';
import { JsonFileRepository } from '../repositories/store.js';

async function startTestServer() {
  const tempDb = path.join(os.tmpdir(), `caderno-rota-test-${Date.now()}.json`);
  const repo = new JsonFileRepository(tempDb);
  const app = createApp(repo);
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    cleanup: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          if (fs.existsSync(tempDb)) fs.unlinkSync(tempDb);
          resolve();
        });
      }),
  };
}

test('Caderno de Rota API - fluxo completo de turismo (público + autenticado)', async () => {
  const { baseUrl, cleanup } = await startTestServer();
  try {
    // 1. Navegação livre sem cadastro: catálogo, Modo Chuva, voos, hotéis e prévia de cronograma
    const catalogRes = await fetch(`${baseUrl}/api/catalog?cityId=rio-de-janeiro`);
    assert.equal(catalogRes.status, 200);
    const catalog = (await catalogRes.json()) as { cities: unknown[]; places: { isIndoor: boolean }[] };
    assert.ok(catalog.cities.length >= 5);
    assert.ok(catalog.places.length >= 5);

    const rainRes = await fetch(`${baseUrl}/api/catalog/rain-mode/rio-de-janeiro`);
    assert.equal(rainRes.status, 200);
    const rainData = (await rainRes.json()) as { indoorPlaces: { isIndoor: boolean }[] };
    assert.ok(rainData.indoorPlaces.length >= 3);
    assert.ok(rainData.indoorPlaces.every((p) => p.isIndoor));

    const flightsRes = await fetch(
      `${baseUrl}/api/travel/flights?origin=GRU&destinationCityId=salvador&departDate=2027-03-10&returnDate=2027-03-14&passengers=2`
    );
    assert.equal(flightsRes.status, 200);
    const flights = (await flightsRes.json()) as { quotes: unknown[] };
    assert.ok(flights.quotes.length >= 3);

    const hotelsRes = await fetch(
      `${baseUrl}/api/travel/hotels?cityId=salvador&checkIn=2027-03-10&checkOut=2027-03-14`
    );
    assert.equal(hotelsRes.status, 200);
    const hotels = (await hotelsRes.json()) as { quotes: unknown[]; nights: number };
    assert.equal(hotels.nights, 4);
    assert.ok(hotels.quotes.length >= 3);

    // 2. Ações pessoais bloqueadas sem cadastro (retorna 401 requiresAuth)
    const unauthTrip = await fetch(`${baseUrl}/api/trips`, { method: 'POST' });
    assert.equal(unauthTrip.status, 401);

    // 3. Cadastro sob demanda
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Marina Teste',
        email: 'marina@teste.com',
        password: 'senha123',
      }),
    });
    assert.equal(regRes.status, 201);
    const { token } = (await regRes.json()) as { token: string };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 4. Criar cronograma automático com orçamento e preferências -> ganha selo Primeira Rota
    const tripRes = await fetch(`${baseUrl}/api/trips`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Viagem a São Paulo',
        cityId: 'sao-paulo',
        startDate: '2027-05-01',
        endDate: '2027-05-03',
        budget: 1500,
        mode: 'automatico',
        preferences: {
          restaurantTypes: ['cafeteria', 'vegetariano'],
          activityTypes: ['cultura_museus', 'gastronomia'],
          pace: 'equilibrado',
        },
      }),
    });
    assert.equal(tripRes.status, 201);
    const tripPayload = (await tripRes.json()) as {
      trip: { id: string; days: { items: { id: string }[] }[] };
      earnedStamp: { code: string } | null;
    };
    assert.equal(tripPayload.trip.days.length, 3);
    assert.equal(tripPayload.earnedStamp?.code, 'PRIMEIRA_ROTA');

    // 4b. Criar cronograma manual já com sugestões selecionadas de Recife
    const manualRecifeRes = await fetch(`${baseUrl}/api/trips`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Roteiro Manual em Recife',
        cityId: 'recife',
        startDate: '2027-06-10',
        endDate: '2027-06-11',
        budget: 1100,
        mode: 'manual',
        initialItems: [
          { dayNumber: 1, placeId: 'rec-cais-sertao', time: '09:30' },
          { dayNumber: 2, placeId: 'rec-instituto-brennand', time: '14:00' },
        ],
      }),
    });
    assert.equal(manualRecifeRes.status, 201);
    const manualRecife = (await manualRecifeRes.json()) as {
      trip: { cityName: string; days: { items: { title: string }[] }[] };
    };
    assert.equal(manualRecife.trip.cityName, 'Recife');
    assert.equal(manualRecife.trip.days[0].items[0].title, 'Museu Cais do Sertão');
    assert.equal(manualRecife.trip.days[1].items[0].title, 'Instituto Ricardo Brennand');

    // 5. Marcar atividade como visitada -> ganha selo do lugar
    const firstItemId = tripPayload.trip.days[0].items[0].id;
    const toggleRes = await fetch(
      `${baseUrl}/api/trips/${tripPayload.trip.id}/items/${firstItemId}/toggle`,
      { method: 'PATCH', headers: authHeaders }
    );
    assert.equal(toggleRes.status, 200);

    // 6. Registrar gasto
    const expRes = await fetch(`${baseUrl}/api/expenses`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        tripId: tripPayload.trip.id,
        category: 'alimentacao',
        description: 'Café especial na Vila Madalena',
        amount: 54.5,
        date: '2027-05-01',
      }),
    });
    assert.equal(expRes.status, 201);

    // 7. Registrar diário com foto comprimida
    const journalRes = await fetch(`${baseUrl}/api/journal`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        tripId: tripPayload.trip.id,
        cityName: 'São Paulo',
        title: 'Dia cultural na Paulista',
        date: '2027-05-01',
        mood: 'Inspirada',
        notes: 'Adorei o MASP e o café da tarde.',
        photos: [
          {
            dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
            caption: 'Fachada do museu',
            originalBytes: 2400000,
            compressedBytes: 145000,
            width: 1200,
            height: 900,
          },
        ],
      }),
    });
    assert.equal(journalRes.status, 201);

    // 8. Conferir dashboard consolidado
    const dashRes = await fetch(`${baseUrl}/api/dashboard`, { headers: authHeaders });
    assert.equal(dashRes.status, 200);
    const dash = (await dashRes.json()) as {
      summary: {
        totalTrips: number;
        totalStamps: number;
        totalSpent: number;
        totalJournalEntries: number;
        bytesSavedByCompression: number;
      };
    };
    assert.equal(dash.summary.totalTrips, 2);
    assert.ok(dash.summary.totalStamps >= 4);
    assert.equal(dash.summary.totalSpent, 54.5);
    assert.equal(dash.summary.totalJournalEntries, 1);
    assert.equal(dash.summary.bytesSavedByCompression, 2400000 - 145000);
  } finally {
    await cleanup();
  }
});
