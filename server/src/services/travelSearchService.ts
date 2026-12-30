import { CITIES } from '../data/catalog.js';
import { FlightQuote, HotelQuote } from '../types/domain.js';

const AIRLINES = ['Azul Linhas Aéreas', 'GOL Linhas Aéreas', 'LATAM Brasil'];

const ORIGIN_HUBS: Record<string, { code: string; name: string; baseFactor: number }> = {
  GRU: { code: 'GRU', name: 'São Paulo (GRU)', baseFactor: 1.0 },
  GIG: { code: 'GIG', name: 'Rio de Janeiro (GIG)', baseFactor: 1.02 },
  BSB: { code: 'BSB', name: 'Brasília (BSB)', baseFactor: 1.08 },
  CNF: { code: 'CNF', name: 'Belo Horizonte (CNF)', baseFactor: 1.05 },
  REC: { code: 'REC', name: 'Recife (REC)', baseFactor: 1.15 },
  POA: { code: 'POA', name: 'Porto Alegre (POA)', baseFactor: 1.12 },
  CWB: { code: 'CWB', name: 'Curitiba (CWB)', baseFactor: 1.06 },
};

const CITY_FLIGHT_BASE: Record<string, number> = {
  'rio-de-janeiro': 390,
  'sao-paulo': 350,
  florianopolis: 470,
  salvador: 560,
  gramado: 520,
  recife: 540,
};

const HOTEL_CATALOG: Record<
  string,
  Omit<HotelQuote, 'id' | 'cityId' | 'cityName' | 'nights' | 'totalPrice'>[]
> = {
  'rio-de-janeiro': [
    {
      name: 'Pousada Brisa da Glória',
      neighborhood: 'Glória (perto do metrô)',
      rating: 4.5,
      reviewCount: 312,
      pricePerNight: 215,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Elevador e quartos adaptados no 1º andar',
      tier: 'economico',
    },
    {
      name: 'Hotel Atlântico Botafogo',
      neighborhood: 'Botafogo',
      rating: 4.7,
      reviewCount: 640,
      pricePerNight: 360,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Piso tátil, sinalização em Braille e rampas',
      tier: 'conforto',
    },
    {
      name: 'Mirante Ipanema Suítes',
      neighborhood: 'Ipanema',
      rating: 4.9,
      reviewCount: 418,
      pricePerNight: 620,
      breakfastIncluded: true,
      freeCancellation: false,
      accessibilityFeature: 'Acessibilidade integral e atendimento assistido 24h',
      tier: 'premium',
    },
  ],
  'sao-paulo': [
    {
      name: 'Estadia Consolação Express',
      neighborhood: 'Consolação',
      rating: 4.4,
      reviewCount: 510,
      pricePerNight: 195,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Acesso plano da rua ao elevador',
      tier: 'economico',
    },
    {
      name: 'Paulista Cultura Hotel',
      neighborhood: 'Avenida Paulista',
      rating: 4.8,
      reviewCount: 890,
      pricePerNight: 345,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Elevador com aviso sonoro e quartos acessíveis',
      tier: 'conforto',
    },
    {
      name: 'Jardins Boutique Residence',
      neighborhood: 'Jardins',
      rating: 4.9,
      reviewCount: 280,
      pricePerNight: 590,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Iluminação ajustável e banheiro adaptado',
      tier: 'premium',
    },
  ],
  florianopolis: [
    {
      name: 'Hostel & Suítes Centro Ilha',
      neighborhood: 'Centro',
      rating: 4.5,
      reviewCount: 220,
      pricePerNight: 185,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Suítes térreas sem degraus',
      tier: 'economico',
    },
    {
      name: 'Pousada Lagoa Serena',
      neighborhood: 'Lagoa da Conceição',
      rating: 4.7,
      reviewCount: 430,
      pricePerNight: 330,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Rampas amplas e café da manhã com atendimento na mesa',
      tier: 'conforto',
    },
    {
      name: 'Beira-Mar Norte Resort Urbano',
      neighborhood: 'Beira-Mar Norte',
      rating: 4.8,
      reviewCount: 350,
      pricePerNight: 560,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Acessibilidade completa em quartos e áreas de lazer',
      tier: 'premium',
    },
  ],
  salvador: [
    {
      name: 'Pousada Solar da Barra',
      neighborhood: 'Barra',
      rating: 4.6,
      reviewCount: 390,
      pricePerNight: 190,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Entrada nivelada e quartos amplos',
      tier: 'economico',
    },
    {
      name: 'Hotel Baía de Todos os Santos',
      neighborhood: 'Rio Vermelho',
      rating: 4.7,
      reviewCount: 520,
      pricePerNight: 315,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Elevadores com comandos em Braille e piso tátil',
      tier: 'conforto',
    },
    {
      name: 'Casarão Carmo Heritage',
      neighborhood: 'Santo Antônio Além do Carmo',
      rating: 4.9,
      reviewCount: 195,
      pricePerNight: 510,
      breakfastIncluded: true,
      freeCancellation: false,
      accessibilityFeature: 'Atendimento personalizado e suíte adaptada no térreo',
      tier: 'premium',
    },
  ],
  gramado: [
    {
      name: 'Pousada Araucária Aconchego',
      neighborhood: 'Planalto',
      rating: 4.6,
      reviewCount: 410,
      pricePerNight: 245,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Aquecimento central e acesso plano no térreo',
      tier: 'economico',
    },
    {
      name: 'Hotel Hortênsias Centro',
      neighborhood: 'Centro (perto da Rua Coberta)',
      rating: 4.8,
      reviewCount: 740,
      pricePerNight: 395,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Elevador, rampas e sinalização em alto contraste',
      tier: 'conforto',
    },
    {
      name: 'Chalet Serra Vista Premium',
      neighborhood: 'Vale do Quilombo',
      rating: 4.9,
      reviewCount: 305,
      pricePerNight: 680,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Suítes acessíveis com lareira e traslado local',
      tier: 'premium',
    },
  ],
  recife: [
    {
      name: 'Pousada Brisa dos Arrecifes',
      neighborhood: 'Boa Viagem',
      rating: 4.5,
      reviewCount: 340,
      pricePerNight: 195,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Entrada nivelada, elevador e quartos adaptados',
      tier: 'economico',
    },
    {
      name: 'Hotel Pontes do Capibaribe',
      neighborhood: 'Recife Antigo',
      rating: 4.8,
      reviewCount: 515,
      pricePerNight: 335,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Piso tátil, sinalização em Braille e rampas amplas',
      tier: 'conforto',
    },
    {
      name: 'Atlântico Boa Viagem Suítes',
      neighborhood: 'Orla de Boa Viagem',
      rating: 4.9,
      reviewCount: 410,
      pricePerNight: 550,
      breakfastIncluded: true,
      freeCancellation: true,
      accessibilityFeature: 'Acessibilidade integral em suítes, piscina e restaurante',
      tier: 'premium',
    },
  ],
};

export function getOriginHubs() {
  return Object.values(ORIGIN_HUBS);
}

export function searchFlights(params: {
  origin: string;
  destinationCityId: string;
  departDate: string;
  returnDate?: string;
  passengers: number;
  cabin: 'economica' | 'executiva';
}): { quotes: FlightQuote[]; note: string } {
  const city = CITIES.find((c) => c.id === params.destinationCityId) ?? CITIES[0];
  const originHub = ORIGIN_HUBS[params.origin] ?? ORIGIN_HUBS.GRU;
  const passengers = Math.max(1, Math.min(8, params.passengers || 1));
  const cabinMultiplier = params.cabin === 'executiva' ? 2.15 : 1;
  const roundTripMultiplier = params.returnDate ? 1.85 : 1;
  const base = (CITY_FLIGHT_BASE[city.id] ?? 420) * originHub.baseFactor;

  // Deterministic seasonal variation based on date string
  const dateHash = params.departDate
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const seasonFactor = 0.92 + ((dateHash % 20) / 100);

  const slots = [
    { dep: '07:15', arr: '09:05', dur: '1h 50min', stops: 0, factor: 1.08, bag: true },
    { dep: '11:40', arr: '14:35', dur: '2h 55min', stops: 1, factor: 0.86, bag: false },
    { dep: '16:20', arr: '18:05', dur: '1h 45min', stops: 0, factor: 1.02, bag: true },
    { dep: '21:10', arr: '22:55', dur: '1h 45min', stops: 0, factor: 0.91, bag: false },
  ];

  const quotes: FlightQuote[] = slots.map((slot, idx) => {
    const pricePerPerson = Math.round(
      base * seasonFactor * slot.factor * cabinMultiplier * roundTripMultiplier
    );
    return {
      id: `flt_${originHub.code}_${city.airportCode}_${idx + 1}`,
      airline: AIRLINES[idx % AIRLINES.length],
      origin: originHub.code,
      destination: city.airportCode,
      departureTime: slot.dep,
      arrivalTime: slot.arr,
      duration: slot.dur,
      stops: slot.stops,
      cabin: params.cabin,
      pricePerPerson,
      totalPrice: pricePerPerson * passengers,
      baggageIncluded: slot.bag || params.cabin === 'executiva',
    };
  });

  quotes.sort((a, b) => a.totalPrice - b.totalPrice);

  return {
    quotes,
    note: 'Valores estimados de referência do MVP para planejamento financeiro pré-viagem.',
  };
}

export function searchHotels(params: {
  cityId: string;
  checkIn: string;
  checkOut: string;
  maxPricePerNight?: number;
  tier?: 'todos' | 'economico' | 'conforto' | 'premium';
}): { quotes: HotelQuote[]; nights: number; note: string } {
  const city = CITIES.find((c) => c.id === params.cityId) ?? CITIES[0];
  const d1 = new Date(`${params.checkIn}T12:00:00Z`);
  const d2 = new Date(`${params.checkOut}T12:00:00Z`);
  const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  const nights = Number.isNaN(diffDays) || diffDays < 1 ? 2 : Math.min(30, diffDays);

  const list = HOTEL_CATALOG[city.id] ?? HOTEL_CATALOG['rio-de-janeiro'];

  const quotes: HotelQuote[] = list
    .filter((h) => !params.tier || params.tier === 'todos' || h.tier === params.tier)
    .filter((h) => !params.maxPricePerNight || h.pricePerNight <= params.maxPricePerNight)
    .map((h, idx) => ({
      ...h,
      id: `htl_${city.id}_${idx + 1}`,
      cityId: city.id,
      cityName: city.name,
      nights,
      totalPrice: h.pricePerNight * nights,
    }))
    .sort((a, b) => a.pricePerNight - b.pricePerNight);

  return {
    quotes,
    nights,
    note: 'Tarifas indicativas por diária para auxiliar no planejamento do orçamento.',
  };
}
