import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

export const AboutPage: React.FC = () => {
  const { lang, bootstrap, t } = useApp();
  const about = bootstrap?.settings?.about;

  return (
    <>
      <SeoHead
        title={t('عن منصة طوف | دليل السياحة الريفية في مصر', 'About TAWAF | Rural Tourism in Egypt')}
        description={lang === 'ar' ? (about?.concept_ar || '') : (about?.concept_en || '')}
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-10">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <p className="text-xs font-semibold text-[#C18A45]">{t('هوية المنصة ورسالتها', 'Platform Identity')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {lang === 'ar' ? (about?.title_ar || 'عن منصة طوف') : (about?.title_en || 'About TAWAF')}
          </h1>
        </header>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('فكرة المنصة', 'The Concept')}</h2>
          <p className="text-base leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85">
            {lang === 'ar' ? about?.concept_ar : about?.concept_en}
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('الرسالة', 'Mission')}</h2>
            <p className="text-sm leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
              {lang === 'ar' ? about?.mission_ar : about?.mission_en}
            </p>
          </section>

          <section className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('الرؤية', 'Vision')}</h2>
            <p className="text-sm leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
              {lang === 'ar' ? about?.vision_ar : about?.vision_en}
            </p>
          </section>
        </div>

        <section className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#EFECE2]/65 dark:bg-[#142521] p-6 sm:p-8 space-y-3">
          <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('مبادئ التحقق والشفافية في طوف', 'TAWAF Verification Standards')}
          </h2>
          <ul className="space-y-2 text-sm text-[#182924]/80 dark:text-[#EDF2EF]/80 list-disc list-inside">
            <li>{t('عدم اختلاق أي وجهة أو سعر أو رقم هاتف غير منشور في مصدر رسمي.', 'Zero fabricated destinations, estimated prices, or unverified phone numbers.')}</li>
            <li>{t('الاعتماد على الصور الحرة الموثّقة فقط مع ذكر المصور والرخصة.', 'Only verified open-license photographs with explicit author and license attribution.')}</li>
            <li>{t('إتاحة المعلومات مجاناً للجميع دون تسجيل زوار أو أنظمة حجز تجارية.', 'Free public discovery without visitor accounts or commercial booking.')}</li>
          </ul>
          <div className="pt-3">
            <Link to="/destinations" className="text-sm font-semibold text-[#C18A45] hover:underline">
              {t('ابدأ استكشاف الوجهات', 'Start exploring destinations')}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
};
