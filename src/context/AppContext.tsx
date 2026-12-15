import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  Article,
  Category,
  Destination,
  ExperienceItem,
  Governorate,
  Lang,
  SiteSettings,
  Theme,
  TripRecommendation
} from '../types';

interface BootstrapData {
  settings: SiteSettings;
  governorates: Governorate[];
  categories: Category[];
  articleCategories: Category[];
  experiences: ExperienceItem[];
  tripRecommendations: TripRecommendation[];
  featuredDestinations: Destination[];
  latestArticles: Article[];
  verifiedPriceCount: number;
  newestReleaseItem: { slug: string; name_ar: string; name_en: string; last_verified_at?: string } | null;
}

interface FavoritesState {
  destinations: string[];
  articles: string[];
}

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  bootstrap: BootstrapData | null;
  loadingBootstrap: boolean;
  refreshBootstrap: () => Promise<void>;
  favorites: FavoritesState;
  toggleFavoriteDestination: (slug: string) => void;
  toggleFavoriteArticle: (slug: string) => void;
  isFavoriteDestination: (slug: string) => boolean;
  isFavoriteArticle: (slug: string) => boolean;
  dismissedNoticeSlug: string | null;
  dismissNotice: (slug: string) => void;
  t: (ar: string, en: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'tawaf_lang';
const THEME_KEY = 'tawaf_theme';
const FAV_KEY = 'tawaf_favorites';
const NOTICE_KEY = 'tawaf_dismissed_notice';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [favorites, setFavorites] = useState<FavoritesState>(() => {
    try {
      const saved = localStorage.getItem(FAV_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          destinations: Array.isArray(parsed.destinations) ? parsed.destinations : [],
          articles: Array.isArray(parsed.articles) ? parsed.articles : []
        };
      }
    } catch {}
    return { destinations: [], articles: [] };
  });

  const [dismissedNoticeSlug, setDismissedNoticeSlug] = useState<string | null>(() => {
    try {
      return localStorage.getItem(NOTICE_KEY);
    } catch {
      return null;
    }
  });

  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  }, [lang, setLang]);

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th);
    try { localStorage.setItem(THEME_KEY, th); } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  // Apply RTL/LTR and Dark class on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
  }, [theme]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const data = await res.json();
        setBootstrap(data);
      }
    } catch (err) {
      console.error('Failed to load bootstrap data', err);
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const toggleFavoriteDestination = useCallback((slug: string) => {
    setFavorites((prev) => {
      const exists = prev.destinations.includes(slug);
      const next: FavoritesState = {
        ...prev,
        destinations: exists ? prev.destinations.filter((s) => s !== slug) : [...prev.destinations, slug]
      };
      try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const toggleFavoriteArticle = useCallback((slug: string) => {
    setFavorites((prev) => {
      const exists = prev.articles.includes(slug);
      const next: FavoritesState = {
        ...prev,
        articles: exists ? prev.articles.filter((s) => s !== slug) : [...prev.articles, slug]
      };
      try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const isFavoriteDestination = useCallback((slug: string) => favorites.destinations.includes(slug), [favorites.destinations]);
  const isFavoriteArticle = useCallback((slug: string) => favorites.articles.includes(slug), [favorites.articles]);

  const dismissNotice = useCallback((slug: string) => {
    setDismissedNoticeSlug(slug);
    try { localStorage.setItem(NOTICE_KEY, slug); } catch {}
  }, []);

  const t = useCallback((ar: string, en: string) => (lang === 'ar' ? ar : en), [lang]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        theme,
        setTheme,
        toggleTheme,
        bootstrap,
        loadingBootstrap,
        refreshBootstrap,
        favorites,
        toggleFavoriteDestination,
        toggleFavoriteArticle,
        isFavoriteDestination,
        isFavoriteArticle,
        dismissedNoticeSlug,
        dismissNotice,
        t
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
