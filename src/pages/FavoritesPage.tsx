import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article, Destination } from '../types';
import { DestinationCard } from '../components/DestinationCard';
import { SeoHead } from '../components/SeoHead';

export const FavoritesPage: React.FC = () => {
  const { lang, favorites, toggleFavoriteArticle, t } = useApp();
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/public/destinations').then((r) => r.json()),
      fetch('/api/public/articles').then((r) => r.json())
    ])
      .then(([dData, aData]) => {
        setDestinations((dData.destinations || []).filter((d: Destination) => favorites.destinations.includes(d.slug)));
        setArticles((aData.articles || []).filter((a: Article) => favorites.articles.includes(a.slug)));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [favorites]);

  return (
    <>
      <SeoHead
        title={t('المفضلة المحفوظة | طوف', 'Saved Favorites | TAWAF')}
        description={t('الوجهات والمقالات التي قمت بحفظها محلياً على متصفحك دون الحاجة لتسجيل حساب.', 'Destinations and articles saved locally in your browser without registration.')}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-12">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <p className="text-xs font-semibold text-[#C18A45]">{t('حفظ محلي بدون حساب', 'Saved Locally — No Account Required')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('المفضلة المحفوظة', 'Saved Favorites')}
          </h1>
          <p className="mt-2 text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
            {t(
              'يتم حفظ اختياراتك داخل متصفحك تلقائياً وتظل متاحة عند إعادة فتح الموقع.',
              'Your saved items remain stored locally in your browser across visits.'
            )}
          </p>
        </header>

        {loading ? (
          <div className="h-48 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
        ) : destinations.length === 0 && articles.length === 0 ? (
          <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-12 text-center space-y-4">
            <Bookmark className="h-8 w-8 mx-auto text-[#C18A45]" />
            <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('لا توجد عناصر محفوظة بعد', 'No saved favorites yet')}
            </h2>
            <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
              {t('اضغط على علامة الحفظ في أي وجهة أو مقال لإضافتها هنا.', 'Click the bookmark icon on any destination or article to save it here.')}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/destinations" className="rounded-lg bg-[#183D35] px-4 py-2 text-xs font-semibold text-[#F7F4EC]">
                {t('تصفح الوجهات', 'Browse Destinations')}
              </Link>
              <Link to="/blog" className="rounded-lg border border-[#183D35]/20 dark:border-white/20 px-4 py-2 text-xs font-semibold">
                {t('تصفح المدونة', 'Browse Blog')}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {destinations.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC] mb-5">
                  {t(`الوجهات المحفوظة (${destinations.length})`, `Saved Destinations (${destinations.length})`)}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {destinations.map((d) => (
                    <DestinationCard key={d.id} destination={d} />
                  ))}
                </div>
              </section>
            )}

            {articles.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC] mb-5">
                  {t(`المقالات المحفوظة (${articles.length})`, `Saved Articles (${articles.length})`)}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {articles.map((a) => {
                    const tr = a.translations[lang] || a.translations.ar;
                    return (
                      <div key={a.id} className="flex items-center justify-between gap-4 rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
                        <div>
                          <p className="text-xs font-semibold text-[#C18A45]">{lang === 'ar' ? a.cat_name_ar : a.cat_name_en}</p>
                          <Link to={`/blog/${a.slug}`} className="mt-1 block text-base font-bold text-[#183D35] dark:text-[#F7F4EC] hover:text-[#C18A45]">
                            {tr?.title}
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteArticle(a.slug)}
                          aria-label={t('إزالة المقال', 'Remove article')}
                          className="p-2 rounded-lg text-[#182924]/60 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
};
