import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import {
  ActivityType,
  City,
  EarnedStamp,
  OptionItem,
  OriginHub,
  Place,
  RestaurantType,
  Trip,
  User,
} from '../types';

export type NavTab =
  | 'explorar'
  | 'roteiros'
  | 'planejar'
  | 'diario'
  | 'painel'
  | 'configuracoes';
export type ThemeMode = 'light' | 'dark';
export type ContrastMode = 'normal' | 'high';
export type FontScale = 'normal' | 'large' | 'xlarge';

interface ToastMessage {
  id: string;
  text: string;
}

interface AuthModalState {
  open: boolean;
  reason: string;
  onSuccess?: () => void;
}

interface AppContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;

  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;

  requireAuthAction: (reason: string, action: () => void) => void;
  authModal: AuthModalState;
  closeAuthModal: () => void;

  // Theme & Accessibility
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  contrast: ContrastMode;
  setContrast: (mode: ContrastMode) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  accessibilityOpen: boolean;
  setAccessibilityOpen: (open: boolean) => void;

  // Global Rain Mode & Selected City
  rainMode: boolean;
  toggleRainMode: () => void;
  setRainMode: (active: boolean) => void;
  selectedCityId: string;
  setSelectedCityId: (cityId: string) => void;

  // Shared Catalog & Trips
  cities: City[];
  places: Place[];
  restaurantOptions: OptionItem<RestaurantType>[];
  activityOptions: OptionItem<ActivityType>[];
  originHubs: OriginHub[];
  catalogLoading: boolean;

  trips: Trip[];
  refreshTrips: () => Promise<void>;

  // Add place to trip modal
  placeToSchedule: Place | null;
  openAddToTrip: (place: Place) => void;
  closeAddToTrip: () => void;

  // Quick trigger to open New Trip Builder from sidebar CTA
  newTripTrigger: number;
  openNewTripBuilder: () => void;

  // Toast notifications
  toasts: ToastMessage[];
  notify: (text: string) => void;
  notifyStamp: (stamp: EarnedStamp | null | undefined) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<NavTab>('explorar');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [authModal, setAuthModal] = useState<AuthModalState>({ open: false, reason: '' });
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    return localStorage.getItem('cr_theme') === 'dark' ? 'dark' : 'light';
  });
  const [contrast, setContrastState] = useState<ContrastMode>(() => {
    return (localStorage.getItem('cr_contrast') as ContrastMode) === 'high' ? 'high' : 'normal';
  });
  const [fontScale, setFontScaleState] = useState<FontScale>(() => {
    const saved = localStorage.getItem('cr_font_scale');
    if (saved === 'large' || saved === 'xlarge') return saved;
    return 'normal';
  });

  const [rainMode, setRainModeState] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState('rio-de-janeiro');

  const [cities, setCities] = useState<City[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [restaurantOptions, setRestaurantOptions] = useState<OptionItem<RestaurantType>[]>([]);
  const [activityOptions, setActivityOptions] = useState<OptionItem<ActivityType>[]>([]);
  const [originHubs, setOriginHubs] = useState<OriginHub[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [placeToSchedule, setPlaceToSchedule] = useState<Place | null>(null);
  const [newTripTrigger, setNewTripTrigger] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const notifyStamp = useCallback(
    (stamp: EarnedStamp | null | undefined) => {
      if (stamp) {
        notify(`Novo selo conquistado: ${stamp.title}!`);
      }
    },
    [notify]
  );

  // Sync theme & accessibility attributes on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    localStorage.setItem('cr_theme', themeMode);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.dataset.contrast = contrast;
    localStorage.setItem('cr_contrast', contrast);
  }, [contrast]);

  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    localStorage.setItem('cr_font_scale', fontScale);
  }, [fontScale]);

  // Load public catalog on mount
  useEffect(() => {
    api
      .getCatalog()
      .then((data) => {
        setCities(data.cities);
        setPlaces(data.places);
        setRestaurantOptions(data.restaurantOptions);
        setActivityOptions(data.activityOptions);
        setOriginHubs(data.originHubs);
      })
      .catch(() => {
        notify('Não foi possível carregar o catálogo inicial.');
      })
      .finally(() => setCatalogLoading(false));
  }, [notify]);

  const refreshTrips = useCallback(async () => {
    if (!getStoredToken()) {
      setTrips([]);
      return;
    }
    try {
      const data = await api.listTrips();
      setTrips(data.trips);
    } catch {
      setTrips([]);
    }
  }, []);

  // Check existing session if token exists
  useEffect(() => {
    if (!getStoredToken()) {
      setAuthLoading(false);
      return;
    }
    api
      .me()
      .then((data) => {
        setUser(data.user);
        if (data.user) {
          refreshTrips();
        } else {
          setStoredToken(null);
        }
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setAuthLoading(false));
  }, [refreshTrips]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshTrips();
      const pendingCallback = authModal.onSuccess;
      setAuthModal({ open: false, reason: '' });
      notify(`Bem-vindo(a), ${res.user.name}!`);
      if (pendingCallback) {
        pendingCallback();
      }
    },
    [authModal.onSuccess, notify, refreshTrips]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api.register(name, email, password);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshTrips();
      const pendingCallback = authModal.onSuccess;
      setAuthModal({ open: false, reason: '' });
      notify(`Conta criada! Bem-vindo(a), ${res.user.name}.`);
      if (pendingCallback) {
        pendingCallback();
      }
    },
    [authModal.onSuccess, notify, refreshTrips]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setTrips([]);
    notify('Você saiu da sua conta. Continue explorando livremente.');
  }, [notify]);

  const requireAuthAction = useCallback(
    (reason: string, action: () => void) => {
      if (user) {
        action();
      } else {
        setAuthModal({ open: true, reason, onSuccess: action });
      }
    },
    [user]
  );

  const closeAuthModal = useCallback(() => {
    setAuthModal({ open: false, reason: '' });
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    setContrastState('normal');
  }, []);

  const toggleThemeMode = useCallback(() => {
    setContrastState('normal');
    setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleRainMode = useCallback(() => {
    setRainModeState((prev) => !prev);
  }, []);

  const setRainMode = useCallback((active: boolean) => {
    setRainModeState(active);
  }, []);

  const openAddToTrip = useCallback(
    (place: Place) => {
      requireAuthAction(
        `Crie uma conta gratuita para adicionar "${place.name}" a um cronograma ou criar um novo roteiro.`,
        () => setPlaceToSchedule(place)
      );
    },
    [requireAuthAction]
  );

  const closeAddToTrip = useCallback(() => setPlaceToSchedule(null), []);

  const openNewTripBuilder = useCallback(() => {
    setActiveTab('roteiros');
    setNewTripTrigger((c) => c + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        user,
        authLoading,
        login,
        register,
        logout,
        requireAuthAction,
        authModal,
        closeAuthModal,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        contrast,
        setContrast: setContrastState,
        fontScale,
        setFontScale: setFontScaleState,
        accessibilityOpen,
        setAccessibilityOpen,
        rainMode,
        toggleRainMode,
        setRainMode,
        selectedCityId,
        setSelectedCityId,
        cities,
        places,
        restaurantOptions,
        activityOptions,
        originHubs,
        catalogLoading,
        trips,
        refreshTrips,
        placeToSchedule,
        openAddToTrip,
        closeAddToTrip,
        newTripTrigger,
        openNewTripBuilder,
        toasts,
        notify,
        notifyStamp,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
