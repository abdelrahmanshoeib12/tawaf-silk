import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article } from '../types';
import { SeoHead } from '../components/SeoHead';
import { TawafEmblem } from '../components/Logo';

export const BlogPage: React.FC = () => {
  const { lang, bootstrap, isFavoriteArticle, toggleFavoriteArticle, t } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = selectedCat ? `?category=${encodeURIComponent(selectedCat)}` : '';
    fetch(`/api/public/articles${qs}`)
      .then((r) => r.json())
      .then((data) => {
        setArticles(data.articles || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedCat]);

  return (
    <>
      <SeoHead
        title={t('المدونة ودليل السفر الريفي | طوف', 'Blog & Rural Travel Guide | TAWAF')}
        description={t(
          'مقالات وأدلة موثّقة عن السياحة الريفية في مصر، الواحات، المزارع، التراث والحرف اليدوية، والأكل الريفي.',
          'Bilingual articles and curated travel guides on Egyptian rural tourism, desert oases, farms, crafts, and culinary heritage.'
        )}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <p className="text-xs font-semibold text-[#C18A45]">{t('مكتبة المعرفة الريفية', 'Editorial Library')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('المدونة ودليل السفر', 'Blog & Travel Guide')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#182924]/75 dark:text-[#EDF2EF]/75">
            {t(
              'أدلة عملية ومقالات بحثية مكتوبة بالعربية والإنجليزية ومدعومة بمصادر ومراجع منشورة.',
              'Practical guides and cultural essays published in Arabic and English with verified references.'
            )}
          </p>

          {/* Interactive Category Segmented Filter */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat('')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                selectedCat === ''
                  ? 'bg-[#183D35] text-[#F7F4EC]'
                  : 'border border-[#183D35]/15 dark:border-white/15 text-[#182924] dark:text-[#EDF2EF] hover:border-[#C18A45]'
              }`}
            >
              {t('جميع الأقسام', 'All Categories')}
            </button>
            {(bootstrap?.articleCategories || []).map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSelectedCat(c.slug)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  selectedCat === c.slug
                    ? 'bg-[#183D35] text-[#F7F4EC]'
                    : 'border border-[#183D35]/15 dark:border-white/15 text-[#182924] dark:text-[#EDF2EF] hover:border-[#C18A45]'
                }`}
              >
                {lang === 'ar' ? c.name_ar : c.name_en}
              </button>
            ))}
          </div>
        </header>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[#183D35]/12 dark:border-white/10 p-12 text-center">
            <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
              {t('لا توجد مقالات منشورة في هذا القسم حالياً.', 'No published articles in this category yet.')}
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((art) => {
              const tr = art.translations[lang] || art.translations.ar;
              const fav = isFavoriteArticle(art.slug);
              return (
                <article
                  key={art.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E8E3D5] dark:bg-[#1B302B]">
                    <Link to={`/blog/${art.slug}`} className="block h-full w-full">
                      {art.cover_image_url ? (
                        <img
                          src={art.cover_image_url}
                          alt={tr?.title || ''}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <TawafEmblem size={40} className="opacity-65" />
                        </div>
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteArticle(art.slug)}
                      aria-label={fav ? t('إزالة من المفضلة', 'Remove from favorites') : t('حفظ المقال', 'Save article')}
                      className={`absolute top-3 ${lang === 'ar' ? 'left-3' : 'right-3'} inline-flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-sm ${
                        fav ? 'bg-[#C18A45] border-[#C18A45] text-white' : 'bg-[#0E1A17]/55 border-white/25 text-white hover:bg-[#183D35]'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-1.5 text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">
                      <span className="font-semibold text-[#C18A45]">{lang === 'ar' ? art.cat_name_ar : art.cat_name_en}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{art.published_at}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold leading-snug text-[#183D35] dark:text-[#F7F4EC] group-hover:text-[#C18A45] transition-colors">
                      <Link to={`/blog/${art.slug}`}>{tr?.title}</Link>
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                      {tr?.intro}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
