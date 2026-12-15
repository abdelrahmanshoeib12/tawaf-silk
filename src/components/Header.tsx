import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TawafEmblem } from './Logo';

export const Header: React.FC = () => {
  const { lang, toggleLang, theme, toggleTheme, bootstrap, favorites, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandName = lang === 'ar'
    ? (bootstrap?.settings?.brand?.name_ar || 'طوف')
    : (bootstrap?.settings?.brand?.name_en || 'TAWAF');

  const releaseMode = bootstrap?.settings?.release_mode || 'beta';
  const totalFavorites = favorites.destinations.length + favorites.articles.length;

  const navItems = [
    { to: '/', label: t('الرئيسية', 'Home') },
    { to: '/destinations', label: t('الوجهات', 'Destinations') },
    { to: '/experiences', label: t('التجارب', 'Experiences') },
    { to: '/blog', label: t('المدونة', 'Blog') },
    { to: '/about', label: t('عن طوف', 'About') }
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#183D35]/12 dark:border-white/10 bg-[#F7F4EC]/95 dark:bg-[#0E1A17]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#183D35] dark:text-[#F7F4EC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C18A45] rounded-md"
        >
          <TawafEmblem size={32} />
          <span className="text-xl font-bold tracking-tight">{brandName}</span>
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#182924]/80 dark:text-[#EDF2EF]/80" aria-label={t('التنقل الرئيسي', 'Main navigation')}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#C18A45] text-[#183D35] dark:text-[#F7F4EC] font-semibold'
                    : 'border-transparent hover:text-[#183D35] dark:hover:text-white hover:border-[#183D35]/25'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Compact utility controls */}
        <div className="flex items-center gap-2 shrink-0">
          {releaseMode === 'beta' && (
            <span className="hidden sm:inline text-[11px] font-medium text-[#C18A45] whitespace-nowrap shrink-0 px-1.5">
              {t('نسخة تجريبية', 'Public Beta')}
            </span>
          )}

          <Link
            to="/favorites"
            aria-label={t('المفضلة', 'Favorites')}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#183D35] dark:text-[#EDF2EF] hover:bg-[#183D35]/8 dark:hover:bg-white/10 transition-colors"
          >
            <Bookmark className="h-4.5 w-4.5" />
            {totalFavorites > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C18A45] text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                {totalFavorites}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('تفعيل الوضع الفاتح', 'Switch to light mode') : t('تفعيل الوضع الداكن', 'Switch to dark mode')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#183D35] dark:text-[#EDF2EF] hover:bg-[#183D35]/8 dark:hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('Switch to English', 'التبديل إلى العربية')}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#183D35]/18 dark:border-white/15 px-3 text-xs font-semibold text-[#183D35] dark:text-[#F7F4EC] hover:bg-[#183D35]/8 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={t('فتح القائمة', 'Toggle menu')}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg text-[#183D35] dark:text-[#EDF2EF] hover:bg-[#183D35]/8 dark:hover:bg-white/10"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#183D35]/10 dark:border-white/10 bg-[#F7F4EC] dark:bg-[#0E1A17] px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-[#183D35] text-[#F7F4EC] dark:bg-[#C18A45] dark:text-[#0E1A17]'
                    : 'text-[#182924] dark:text-[#EDF2EF] hover:bg-[#183D35]/8 dark:hover:bg-white/8'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-[#183D35]/10 dark:border-white/10 flex items-center justify-between text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70 px-3 pt-3">
            <Link to="/contact" onClick={() => setMobileOpen(false)}>{t('تواصل معنا', 'Contact')}</Link>
            <Link to="/favorites" onClick={() => setMobileOpen(false)}>{t('المفضلة', 'Favorites')}</Link>
          </div>
        </div>
      )}
    </header>
  );
};
