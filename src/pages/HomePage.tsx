import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, MapPin, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DestinationCard } from '../components/DestinationCard';
import { SeoHead } from '../components/SeoHead';
import { TawafEmblem } from '../components/Logo';

export const HomePage: React.FC = () => {
  const { lang, bootstrap, loadingBootstrap, dismissedNoticeSlug, dismissNotice, t } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const settings = bootstrap?.settings;
  const hero = settings?.hero;
  const brand = settings?.brand;
  const homeSec = settings?.homepage_sections;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !bootstrap) return [];
    const results: Array<{ type: 'dest' | 'gov' | 'cat' | 'exp'; label: string; sub: string; to: string }> = [];

    for (const d of bootstrap.featuredDestinations) {
      const tr = d.translations[lang] || d.translations.ar;
      if (tr?.name.toLowerCase().includes(q)) {
        results.push({
          type: 'dest',
          label: tr.name,
          sub: lang === 'ar' ? d.gov_name_ar : d.gov_name_en,
          to: `/destinations/${d.slug}`
        });
      }
    }
    for (const g of bootstrap.governorates) {
      const name = lang === 'ar' ? g.name_ar : g.name_en;
      if (name.toLowerCase().includes(q)) {
        results.push({
          type: 'gov',
          label: name,
          sub: t('محافظة', 'Governorate'),
          to: `/destinations?gov=${g.slug}`
        });
      }
    }
    for (const c of bootstrap.categories) {
      const name = lang === 'ar' ? c.name_ar : c.name_en;
      if (name.toLowerCase().includes(q)) {
        results.push({
          type: 'cat',
          label: name,
          sub: t('فئة', 'Category'),
          to: `/destinations?category=${c.slug}`
        });
      }
    }
    for (const e of bootstrap.experiences) {
      const name = lang === 'ar' ? e.name_ar : e.name_en;
      if (name.toLowerCase().includes(q)) {
        results.push({
          type: 'exp',
          label: name,
          sub: t('تجربة ريفية', 'Experience'),
          to: `/destinations?experience=${e.slug}`
        });
      }
    }
    return results.slice(0, 6);
  }, [query, bootstrap, lang, t]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      navigate('/destinations');
      return;
    }
    navigate(`/destinations?q=${encodeURIComponent(query.trim())}`);
  };

  const newest = bootstrap?.newestReleaseItem;
  const showNewBanner = Boolean(newest && newest.slug !== dismissedNoticeSlug);

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <>
      <SeoHead
        title={t(`${brand?.name_ar || 'طوف'} | ${hero?.headline_ar || 'اكتشف سحر الريف المصري'}`, `${brand?.name_en || 'TAWAF'} | ${brand?.tagline_en || 'Discover Rural Egypt'}`)}
        description={t(
          hero?.description_ar || 'دليل السياحة الريفية والبيئية والتراثية في مصر.',
          hero?.description_en || 'Discover rural villages, working farms, oases, and nature reserves across Egypt.'
        )}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: lang === 'ar' ? 'طوف' : 'TAWAF',
          description: t(hero?.description_ar || '', hero?.description_en || ''),
          inLanguage: lang
        }}
      />

      {/* Dismissible In-App New Content Banner */}
      {showNewBanner && newest && (
        <div className="border-b border-[#C18A45]/25 bg-[#183D35] text-[#F7F4EC] px-4 py-2.5 text-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#C18A45]">{t('جديد الدليل:', 'New in Guide:')}</span>
              <Link to={`/destinations/${newest.slug}`} className="underline underline-offset-4 hover:text-[#C18A45]">
                {lang === 'ar' ? newest.name_ar : newest.name_en}
              </Link>
              {newest.last_verified_at && (
                <span className="text-[#F7F4EC]/70 tabular-nums">· {newest.last_verified_at}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissNotice(newest.slug)}
              aria-label={t('إغلاق الإشعار', 'Dismiss notice')}
              className="p-1 text-[#F7F4EC]/75 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#183D35] text-[#F7F4EC]">
        <img
          src={hero?.image_url || '/images/destinations/hero-countryside-1.jpg'}
          alt={t('الريف المصري وبحيرة قارون', 'Egyptian countryside and Lake Qarun')}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E1A17]/90 via-[#183D35]/70 to-[#0E1A17]/55" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-3">
              <TawafEmblem size={44} light />
              <span className="text-sm font-semibold tracking-wide text-[#C18A45]">
                {lang === 'ar' ? (brand?.name_ar || 'طوف') : (brand?.name_en || 'TAWAF')}
                <span className="mx-2 text-[#F7F4EC]/40">·</span>
                <span className="text-[#F7F4EC]/85 font-normal">
                  {lang === 'ar' ? (brand?.tagline_ar || 'السياحة الريفية في مصر') : (brand?.tagline_en || 'Rural Tourism in Egypt')}
                </span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.18] text-balance text-[#F7F4EC]">
              {lang === 'ar' ? (hero?.headline_ar || 'اكتشف سحر الريف المصري') : (hero?.headline_en || 'Discover the Soul of Rural Egypt')}
            </h1>

            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[#F7F4EC]/85">
              {lang === 'ar' ? hero?.description_ar : hero?.description_en}
            </p>

            {/* Functional Search + Primary CTA */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-xl">
                <form onSubmit={handleSearchSubmit} className="flex items-center rounded-xl bg-[#F7F4EC] text-[#182924] p-1.5 shadow-lg">
                  <Search className="h-5 w-5 mx-2.5 text-[#183D35]/60 shrink-0" />
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setTimeout(() => setFocused(false), 180)}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('ابحث باسم القرية، المحافظة، أو التجربة...', 'Search village, governorate, or experience...')}
                    aria-label={t('ابحث في الوجهات الريفية', 'Search rural destinations')}
                    className="w-full bg-transparent px-2 py-2 text-sm text-[#182924] placeholder:text-[#182924]/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#183D35] px-4 py-2 text-xs font-semibold text-[#F7F4EC] hover:bg-[#C18A45] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t('بحث', 'Search')}
                  </button>
                </form>

                {focused && suggestions.length > 0 && (
                  <div className="absolute top-full mt-2 w-full rounded-xl border border-[#183D35]/15 bg-[#FDFBF7] dark:bg-[#142521] text-[#182924] dark:text-[#EDF2EF] shadow-xl overflow-hidden z-30">
                    {suggestions.map((s, i) => (
                      <Link
                        key={i}
                        to={s.to}
                        className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-[#183D35]/8 dark:hover:bg-white/10 transition-colors"
                      >
                        <span className="font-medium">{s.label}</span>
                        <span className="text-xs text-[#C18A45]">{s.sub}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/destinations"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C18A45] px-6 py-3.5 text-sm font-semibold text-[#0E1A17] hover:bg-[#d19a55] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{lang === 'ar' ? (hero?.cta_ar || 'استكشف الوجهات') : (hero?.cta_en || 'Explore Destinations')}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
            </div>

            {hero?.image_credit_ar && (
              <p className="text-[11px] text-[#F7F4EC]/60 pt-2">
                {lang === 'ar' ? hero.image_credit_ar : hero.image_credit_en}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#183D35]/12 dark:border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#C18A45]">{t('مختارات موثّقة', 'Verified Selection')}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('وجهات ريفية مميزة', 'Featured Rural Destinations')}
            </h2>
          </div>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#183D35] dark:text-[#C18A45] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t('عرض كل الوجهات والخريطة', 'View all destinations & map')}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>

        {loadingBootstrap ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-80 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(bootstrap?.featuredDestinations || []).slice(0, 8).map((dest) => (
              <DestinationCard key={dest.id} destination={dest} />
            ))}
          </div>
        )}
      </section>

      {/* Curated Trip Recommendations (Informational Only) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="border-b border-[#183D35]/12 dark:border-white/10 pb-5">
          <p className="text-xs font-semibold text-[#C18A45]">{t('مقترحات استكشافية غير تجارية', 'Informational Itineraries')}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('مسارات ورحلات مقترحة', 'Curated Trip Recommendations')}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
            {t(
              'أفكار ومسارات إرشادية للتخطيط الشخصي بين القرى والمزارع والواحات، دون أي نظام حجز أو وساطة.',
              'Curated informational ideas to help you plan independent countryside routes—not bookable commercial packages.'
            )}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(bootstrap?.tripRecommendations || []).map((trip) => (
            <div
              key={trip.id}
              className="flex flex-col justify-between rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#C18A45] font-semibold">
                  <span>{lang === 'ar' ? trip.duration_ar : trip.duration_en}</span>
                  <span>{t('دليل إرشادي', 'Guide Route')}</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                  {lang === 'ar' ? trip.title_ar : trip.title_en}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                  {lang === 'ar' ? trip.summary_ar : trip.summary_en}
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-[#182924]/80 dark:text-[#EDF2EF]/80 list-disc list-inside">
                  {(lang === 'ar' ? trip.highlights_ar : trip.highlights_en).map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[#183D35]/10 dark:border-white/10 flex flex-wrap gap-2">
                {trip.destination_slugs.map((slug) => (
                  <Link
                    key={slug}
                    to={`/destinations/${slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D35] dark:text-[#C18A45] hover:underline"
                  >
                    <MapPin className="h-3 w-3" />
                    <span>{slug}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Rural Egypt & Heritage Section (Editorial Asymmetric Grid) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="flex flex-col justify-between rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-8 sm:p-10">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[#C18A45]">{t('رؤية توعوية', 'Discovery Purpose')}</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {lang === 'ar' ? homeSec?.why_rural_title_ar : homeSec?.why_rural_title_en}
              </h2>
              <p className="text-base leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
                {lang === 'ar' ? homeSec?.why_rural_body_ar : homeSec?.why_rural_body_en}
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-[#183D35]/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">{t('الشفافية والمصادر', 'Transparent Sources')}</p>
                <p className="mt-1 text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70">
                  {t('كل وجهة توثّق روابط مصادرها وتاريخ آخر تحقق من المعلومة.', 'Every listing links to published sources and records its last verification date.')}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">{t('الأسعار الحقيقية فقط', 'Verified Pricing Only')}</p>
                <p className="mt-1 text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70">
                  {t('لا نخمّن الأسعار؛ إن لم يُعلن السعر نوضّح ذلك صراحة.', 'Unannounced prices are clearly marked rather than estimated.')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#183D35] text-[#F7F4EC]">
            <div className="relative h-56 sm:h-64 overflow-hidden">
              <img
                src="/images/destinations/tunis-1.jpg"
                alt={t('ورشة خزف في قرية تونس بالفيوم', 'Pottery workshop in Tunis Village, Fayoum')}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#183D35] via-transparent to-transparent" />
            </div>
            <div className="p-8 sm:p-10 space-y-4">
              <p className="text-xs font-semibold text-[#C18A45]">{t('التراث الحي', 'Living Heritage')}</p>
              <h2 className="text-2xl sm:text-3xl font-bold">
                {lang === 'ar' ? homeSec?.heritage_title_ar : homeSec?.heritage_title_en}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F7F4EC]/85">
                {lang === 'ar' ? homeSec?.heritage_body_ar : homeSec?.heritage_body_en}
              </p>
              <div className="pt-2">
                <Link
                  to="/experiences"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#C18A45] hover:underline"
                >
                  <Compass className="h-4 w-4" />
                  <span>{t('استكشف التجارب والحرف اليدوية', 'Explore Experiences & Handicrafts')}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visitor Guide */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#EFECE2]/70 dark:bg-[#142521] p-8 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#C18A45]">{t('دليل الزائر', 'Visitor Guide')}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('إرشادات عملية قبل زيارتك للريف المصري', 'Practical Guidance Before Visiting Rural Egypt')}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <p className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('01. راجع المصادر الرسمية قبل التحرك', '01. Confirm Official Channels Ahead')}
              </p>
              <p className="text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                {t(
                  'تتغير مواعيد العمل وأسعار التذاكر أو برامج الزراعة الموسمية؛ تأكد دائماً عبر الروابط الموثّقة داخل صفحة كل وجهة.',
                  'Opening hours, reserve fees, and seasonal farm schedules change—check the verified official links on each destination page.'
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('02. التوقيت والمناخ المناسبان', '02. Match Your Trip to the Season')}
              </p>
              <p className="text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                {t(
                  'تمتد الفترة المثالية للواحات والصعيد من أكتوبر إلى مارس، بينما تناسب قرى البحيرات الشمالية وسانت كاترين فصولاً أطول.',
                  'Oases and Upper Egypt shine from October to March, while northern delta lakes and Sinai mountain valleys span broader seasons.'
                )}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('03. احترام المجتمعات والبيئة', '03. Respect Local Communities & Nature')}
              </p>
              <p className="text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                {t(
                  'استأذن السكان قبل التصوير الشخصي، والتزم بمسارات المحميات الطبيعية ولا تترك أي مخلفات في الوديان أو المزارع.',
                  'Ask permission before photographing residents, stay on marked reserve trails, and leave natural valleys spotless.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Articles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#183D35]/12 dark:border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#C18A45]">{t('المعرفة والوعي السياحي', 'Travel Knowledge')}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('أحدث المقالات ودليل السفر', 'Latest Articles & Travel Guides')}
            </h2>
          </div>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#183D35] dark:text-[#C18A45] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t('كل المقالات', 'All articles')}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(bootstrap?.latestArticles || []).map((art) => {
            const tr = art.translations[lang] || art.translations.ar;
            return (
              <article
                key={art.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521]"
              >
                <Link to={`/blog/${art.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-[#E8E3D5] dark:bg-[#1B302B]">
                  {art.cover_image_url ? (
                    <img
                      src={art.cover_image_url}
                      alt={tr?.title || ''}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-4 text-center">
                      <TawafEmblem size={36} className="opacity-65" />
                    </div>
                  )}
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">
                    <span className="font-medium text-[#C18A45]">
                      {lang === 'ar' ? art.cat_name_ar : art.cat_name_en}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{art.published_at}</span>
                  </div>
                  <h3 className="mt-2 text-base font-bold leading-snug text-[#183D35] dark:text-[#F7F4EC]">
                    <Link to={`/blog/${art.slug}`} className="hover:text-[#C18A45] transition-colors">
                      {tr?.title}
                    </Link>
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                    {tr?.intro}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
};
