import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ExperienceItem } from '../types';
import { SeoHead } from '../components/SeoHead';

export const ExperiencesPage: React.FC = () => {
  const { lang, t } = useApp();
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/public/experiences')
      .then((r) => r.json())
      .then((data) => {
        setExperiences(data.experiences || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <>
      <SeoHead
        title={t('التجارب الريفية في مصر | طوف', 'Rural Tourism Experiences in Egypt | TAWAF')}
        description={t(
          'اكتشف حياة المزارع، قطف المحاصيل، الفخار والكليم اليدوي، التخييم في الواحات، والطعام الريفي المصري.',
          'Explore authentic farm life, seasonal harvests, traditional handicrafts, oasis springs, and rural Egyptian culinary traditions.'
        )}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <p className="text-xs font-semibold text-[#C18A45]">{t('أنشطة موثّقة في وجهاتها', 'Verified On-Site Activities')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('التجارب الريفية في مصر', 'Rural Tourism Experiences')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#182924]/75 dark:text-[#EDF2EF]/75">
            {t(
              'كل تجربة هنا مرتبطة فقط بالوجهات التي تم التحقق من توفر النشاط بها فعلياً من المصادر المعلنة.',
              'Each experience is linked solely to verified destinations where the activity is documented.'
            )}
          </p>
        </header>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {experiences.map((exp, idx) => (
              <section
                key={exp.id}
                className="flex flex-col justify-between rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#C18A45] font-semibold">
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <span>{lang === 'ar' ? exp.season_ar : exp.season_en}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                    {lang === 'ar' ? exp.name_ar : exp.name_en}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
                    {lang === 'ar' ? exp.description_ar : exp.description_en}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#183D35]/10 dark:border-white/10">
                  <p className="text-xs font-semibold text-[#182924]/60 dark:text-[#EDF2EF]/60 mb-2.5">
                    {t('وجهات موثّقة توفر هذه التجربة:', 'Verified destinations offering this experience:')}
                  </p>
                  {exp.destinations && exp.destinations.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {exp.destinations.slice(0, 6).map((d) => {
                        const tr = d.translations[lang] || d.translations.ar;
                        return (
                          <Link
                            key={d.id}
                            to={`/destinations/${d.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-[#183D35] dark:text-[#EDF2EF] hover:border-[#C18A45] transition-colors"
                          >
                            <MapPin className="h-3 w-3 text-[#C18A45]" />
                            <span>{tr?.name}</span>
                          </Link>
                        );
                      })}
                      {exp.destinations.length > 6 && (
                        <Link
                          to={`/destinations?experience=${exp.slug}`}
                          className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-[#C18A45] hover:underline"
                        >
                          {t(`+ ${exp.destinations.length - 6} أخرى`, `+ ${exp.destinations.length - 6} more`)}
                        </Link>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">
                      {t('جاري توثيق الوجهات المرتبطة.', 'Destinations under verification.')}
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
