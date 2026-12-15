import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, LayoutGrid, Map as MapIcon, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Destination } from '../types';
import { DestinationCard } from '../components/DestinationCard';
import { EgyptMap } from '../components/EgyptMap';
import { SeoHead } from '../components/SeoHead';

export const DestinationsPage: React.FC = () => {
  const { lang, bootstrap, t } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [gov, setGov] = useState(searchParams.get('gov') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [experience, setExperience] = useState(searchParams.get('experience') || '');
  const [env, setEnv] = useState(searchParams.get('env') || '');
  const [cost, setCost] = useState(searchParams.get('cost') || '');
  const [viewMode, setViewMode] = useState<'grid' | 'map' | 'split'>('split');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (gov) params.set('gov', gov);
    if (category) params.set('category', category);
    if (experience) params.set('experience', experience);
    if (env) params.set('env', env);
    if (cost) params.set('cost', cost);

    setSearchParams(params, { replace: true });
    setLoading(true);

    fetch(`/api/public/destinations?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        setDestinations(data.destinations || []);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });

    return () => controller.abort();
  }, [q, gov, category, experience, env, cost, setSearchParams]);

  const clearFilters = () => {
    setQ('');
    setGov('');
    setCategory('');
    setExperience('');
    setEnv('');
    setCost('');
  };

  const selectedGovObj = useMemo(
    () => bootstrap?.governorates.find((g) => g.slug === gov) || null,
    [bootstrap, gov]
  );

  // Only show cost filter when sufficient verified pricing exists (>= 2 destinations)
  const showCostFilter = (bootstrap?.verifiedPriceCount || 0) >= 2;
  const hasActiveFilters = Boolean(q || gov || category || experience || env || cost);

  const envOptions = [
    { value: 'nature', label: t('طبيعة ومحميات', 'Nature') },
    { value: 'heritage', label: t('تراث وثقافة', 'Heritage') },
    { value: 'adventure', label: t('مغامرة وصحراء', 'Adventure') },
    { value: 'relaxation', label: t('استجمام وهدوء', 'Relaxation') }
  ];

  const costOptions = [
    { value: 'free', label: t('مجاني / بدون رسوم', 'Free') },
    { value: 'low', label: t('منخفض التكلفة', 'Low') },
    { value: 'medium', label: t('متوسط التكلفة', 'Medium') },
    { value: 'high', label: t('مرتفع', 'High') }
  ];

  return (
    <>
      <SeoHead
        title={t('استكشف الوجهات الريفية في مصر | طوف', 'Explore Rural Destinations in Egypt | TAWAF')}
        description={t(
          'تصفح وابحث في القرى الريفية والمزارع والواحات والمحميات الطبيعية عبر جميع محافظات مصر الـ 27 مع خريطة تفاعلية.',
          'Search and filter verified Egyptian villages, working farms, desert oases, and nature reserves across all 27 governorates.'
        )}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        {/* Page Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#C18A45]">{t('دليل الـ 27 محافظة', '27 Governorates Directory')}</p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('استكشف الوجهات الريفية', 'Explore Rural Destinations')}
            </h1>
            <p className="mt-2 text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
              {t(
                'استخدم البحث والفلاتر أو الخريطة التفاعلية للوصول إلى الوجهات الموثّقة في الريف المصري.',
                'Filter by governorate, category, experience, environment, or explore directly on the interactive OpenStreetMap.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className="inline-flex rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-[#EFECE2] dark:bg-[#142521] p-1">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'split'
                    ? 'bg-[#183D35] text-[#F7F4EC]'
                    : 'text-[#182924]/75 dark:text-[#EDF2EF]/75 hover:text-[#183D35]'
                }`}
              >
                {t('عرض مشترك', 'Split')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-[#183D35] text-[#F7F4EC]'
                    : 'text-[#182924]/75 dark:text-[#EDF2EF]/75 hover:text-[#183D35]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{t('قائمة', 'Grid')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-[#183D35] text-[#F7F4EC]'
                    : 'text-[#182924]/75 dark:text-[#EDF2EF]/75 hover:text-[#183D35]'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>{t('الخريطة', 'Map')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <div className="mt-6 rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className={`absolute top-1/2 -translate-y-1/2 ${lang === 'ar' ? 'right-3.5' : 'left-3.5'} h-4 w-4 text-[#183D35]/50 dark:text-white/40`} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('ابحث بالاسم، المحافظة، النشاط...', 'Search by name, governorate, activity...')}
                className={`w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] ${
                  lang === 'ar' ? 'pr-10 pl-3' : 'pl-10 pr-3'
                } py-2.5 text-sm focus:outline-none focus:border-[#C18A45]`}
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="sm:hidden inline-flex items-center justify-center gap-2 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-4 py-2.5 text-sm font-medium"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>{t('الفلاتر', 'Filters')}</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C18A45]/40 px-3.5 py-2.5 text-xs font-semibold text-[#C18A45] hover:bg-[#C18A45]/10 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t('مسح الفلاتر', 'Clear Filters')}</span>
              </button>
            )}
          </div>

          <div className={`${mobileFiltersOpen ? 'grid' : 'hidden'} sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4`}>
            {/* 27 Governorates Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-1">
                {t('المحافظة (27 محافظة)', 'Governorate (All 27)')}
              </label>
              <select
                value={gov}
                onChange={(e) => setGov(e.target.value)}
                className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs focus:outline-none focus:border-[#C18A45]"
              >
                <option value="">{t('كل المحافظات', 'All Governorates')}</option>
                {(bootstrap?.governorates || []).map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {lang === 'ar' ? g.name_ar : g.name_en} ({g.destination_count || 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Destination Category */}
            <div>
              <label className="block text-[11px] font-semibold text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-1">
                {t('فئة الوجهة', 'Category')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs focus:outline-none focus:border-[#C18A45]"
              >
                <option value="">{t('كل الفئات', 'All Categories')}</option>
                {(bootstrap?.categories || []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {lang === 'ar' ? c.name_ar : c.name_en}
                  </option>
                ))}
              </select>
            </div>

            {/* Experience Type */}
            <div>
              <label className="block text-[11px] font-semibold text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-1">
                {t('نوع التجربة', 'Experience')}
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs focus:outline-none focus:border-[#C18A45]"
              >
                <option value="">{t('كل التجارب', 'All Experiences')}</option>
                {(bootstrap?.experiences || []).map((ex) => (
                  <option key={ex.slug} value={ex.slug}>
                    {lang === 'ar' ? ex.name_ar : ex.name_en}
                  </option>
                ))}
              </select>
            </div>

            {/* Environment Type */}
            <div>
              <label className="block text-[11px] font-semibold text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-1">
                {t('نوع البيئة', 'Environment')}
              </label>
              <select
                value={env}
                onChange={(e) => setEnv(e.target.value)}
                className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs focus:outline-none focus:border-[#C18A45]"
              >
                <option value="">{t('كل البيئات', 'All Environments')}</option>
                {envOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Cost Filter (only displayed when sufficient verified pricing exists) */}
            {showCostFilter && (
              <div>
                <label className="block text-[11px] font-semibold text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-1">
                  {t('التكلفة (للمعلن فقط)', 'Cost (Verified Only)')}
                </label>
                <select
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs focus:outline-none focus:border-[#C18A45]"
                >
                  <option value="">{t('الكل', 'Any Cost')}</option>
                  {costOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Result Count Line */}
        <div className="mt-6 flex items-center justify-between text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70">
          <p className="tabular-nums font-medium">
            {loading
              ? t('جاري تحميل الوجهات...', 'Loading destinations...')
              : t(`تم العثور على ${destinations.length} وجهة موثّقة`, `Showing ${destinations.length} verified destinations`)}
          </p>
          {selectedGovObj && (
            <p>
              {lang === 'ar' ? `${selectedGovObj.name_ar} · ${selectedGovObj.region_ar}` : `${selectedGovObj.name_en} · ${selectedGovObj.region_en}`}
            </p>
          )}
        </div>

        {/* Interactive Map Section (Split or Map Only) */}
        {(viewMode === 'map' || viewMode === 'split') && (
          <div className="mt-5">
            <EgyptMap
              destinations={destinations}
              selectedGov={selectedGovObj}
              heightClass={viewMode === 'map' ? 'h-[580px]' : 'h-[400px]'}
            />
          </div>
        )}

        {/* Destinations Grid */}
        {viewMode !== 'map' && (
          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-80 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
                ))}
              </div>
            ) : destinations.length === 0 ? (
              <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-12 text-center space-y-4">
                <Filter className="h-8 w-8 mx-auto text-[#C18A45]" />
                <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
                  {selectedGovObj && (selectedGovObj.destination_count || 0) === 0
                    ? t(`لم تُضف وجهات موثّقة في محافظة ${selectedGovObj.name_ar} بعد`, `No verified destinations published in ${selectedGovObj.name_en} yet`)
                    : t('لا توجد وجهات مطابقة لمعايير البحث الحالية', 'No destinations match the selected filters')}
                </h2>
                <p className="max-w-md mx-auto text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
                  {t(
                    'تنشر منصة طوف الأماكن التي تم التحقق من بياناتها ومصادرها فقط. يمكنك مسح الفلاتر لاستعراض جميع المحافظات.',
                    'TAWAF only publishes verified destinations with reliable sources. Clear filters to explore other governorates.'
                  )}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#183D35] px-5 py-2.5 text-xs font-semibold text-[#F7F4EC] hover:bg-[#C18A45] transition-colors"
                  >
                    {t('عرض جميع الوجهات', 'Show All Destinations')}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {destinations.map((dest) => (
                  <DestinationCard key={dest.id} destination={dest} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
