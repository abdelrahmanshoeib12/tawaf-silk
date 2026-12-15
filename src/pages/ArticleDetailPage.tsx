import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article } from '../types';
import { ShareButtons } from '../components/ShareButtons';
import { SeoHead } from '../components/SeoHead';

// Safe markdown block renderer (no raw dangerouslySetInnerHTML)
function renderArticleBlocks(markdown: string) {
  const lines = (markdown || '').split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={i} className="mt-8 mb-3 text-2xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
          {trimmed.slice(3)}
        </h2>
      );
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={i} className="mt-6 mb-2 text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
          {trimmed.slice(4)}
        </h3>
      );
    }
    if (trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
      const content = trimmed.replace(/^-\s+/, '').replace(/^\d+\.\s+/, '');
      const parts = content.split(/\*\*(.*?)\*\*/g);
      return (
        <li key={i} className="ms-5 list-disc text-base leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85 my-1.5">
          {parts.map((part, idx) => (idx % 2 === 1 ? <strong key={idx} className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">{part}</strong> : part))}
        </li>
      );
    }
    const parts = trimmed.split(/\*\*(.*?)\*\*/g);
    return (
      <p key={i} className="text-base leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85 my-3">
        {parts.map((part, idx) => (idx % 2 === 1 ? <strong key={idx} className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">{part}</strong> : part))}
      </p>
    );
  });
}

export const ArticleDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { lang, isFavoriteArticle, toggleFavoriteArticle, t } = useApp();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/articles/${encodeURIComponent(slug || '')}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setArticle(data.article);
          setRelated(data.related || []);
        } else {
          setArticle(null);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 space-y-6">
        <div className="h-10 w-3/4 rounded bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
        <div className="h-72 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
        <h1 className="text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('المقال غير موجود', 'Article Not Found')}</h1>
        <Link to="/blog" className="inline-block rounded-lg bg-[#183D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC]">
          {t('العودة إلى المدونة', 'Back to Blog')}
        </Link>
      </div>
    );
  }

  const tr = article.translations[lang] || article.translations.ar;
  const fav = isFavoriteArticle(article.slug);

  return (
    <>
      <SeoHead
        title={`${tr?.title || article.slug} | ${t('طوف', 'TAWAF')}`}
        description={tr?.intro || ''}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: tr?.title,
          description: tr?.intro,
          datePublished: article.published_at,
          dateModified: article.updated_at
        }}
      />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <nav className="flex items-center gap-2 text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60 mb-6">
          <Link to="/" className="hover:text-[#C18A45]">{t('الرئيسية', 'Home')}</Link>
          <span>/</span>
          <Link to="/blog" className="hover:text-[#C18A45]">{t('المدونة', 'Blog')}</Link>
          <span>/</span>
          <span className="text-[#C18A45]">{lang === 'ar' ? article.cat_name_ar : article.cat_name_en}</span>
        </nav>

        <header className="space-y-4 border-b border-[#183D35]/12 dark:border-white/10 pb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#182924]/65 dark:text-[#EDF2EF]/65">
            <span className="font-semibold text-[#C18A45]">{lang === 'ar' ? article.cat_name_ar : article.cat_name_en}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{t(`نُشر في ${article.published_at}`, `Published ${article.published_at}`)}</span>
            {article.updated_at && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{t(`آخر تحديث ${article.updated_at}`, `Updated ${article.updated_at}`)}</span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold leading-snug text-[#183D35] dark:text-[#F7F4EC]">
            {tr?.title}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
            {tr?.intro}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <ShareButtons title={tr?.title || ''} />
            <button
              type="button"
              onClick={() => toggleFavoriteArticle(article.slug)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                fav ? 'bg-[#C18A45] border-[#C18A45] text-white' : 'border-[#183D35]/20 dark:border-white/20 text-[#183D35] dark:text-[#F7F4EC]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={fav ? 'currentColor' : 'none'} />
              <span>{fav ? t('محفوظ', 'Saved') : t('حفظ المقال', 'Save')}</span>
            </button>
          </div>
        </header>

        {article.cover_image_url && (
          <figure className="mt-8">
            <img
              src={article.cover_image_url}
              alt={tr?.title || ''}
              className="w-full rounded-xl border border-[#183D35]/12 dark:border-white/10 object-cover max-h-[440px]"
            />
            {(article.cover_image_source || article.cover_image_license) && (
              <figcaption className="mt-2 text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">
                {article.cover_image_license ? `${article.cover_image_license} · ` : ''}
                {article.cover_image_source && (
                  <a href={article.cover_image_source} target="_blank" rel="noopener noreferrer" className="underline">
                    {t('مصدر الصورة', 'Image Source')}
                  </a>
                )}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-8 max-w-prose">
          {renderArticleBlocks(tr?.body_markdown || '')}
        </div>

        {/* Sources */}
        {article.sources.length > 0 && (
          <section className="mt-12 pt-6 border-t border-[#183D35]/12 dark:border-white/10">
            <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC] mb-3">
              {t('المصادر والمراجع', 'Sources & References')}
            </h2>
            <ul className="space-y-2 text-sm">
              {article.sources.map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-xs">
                  <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#183D35] dark:text-[#C18A45] hover:underline">
                    <span>{s.source_name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <span className="text-[#182924]/55 dark:text-[#EDF2EF]/55 tabular-nums">{s.verified_at}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="mt-14 pt-8 border-t border-[#183D35]/12 dark:border-white/10">
            <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC] mb-5">
              {t('مقالات ذات صلة', 'Related Articles')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {related.map((r) => {
                const rtr = r.translations[lang] || r.translations.ar;
                return (
                  <Link
                    key={r.id}
                    to={`/blog/${r.slug}`}
                    className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-4 hover:border-[#C18A45] transition-colors"
                  >
                    <p className="text-[11px] font-semibold text-[#C18A45]">{lang === 'ar' ? r.cat_name_ar : r.cat_name_en}</p>
                    <h3 className="mt-1 text-sm font-bold text-[#183D35] dark:text-[#F7F4EC] line-clamp-2">{rtr?.title}</h3>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </article>
    </>
  );
};
