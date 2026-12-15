import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { TawafEmblem } from './Logo';

export const Footer: React.FC = () => {
  const { lang, bootstrap, t } = useApp();
  const brand = bootstrap?.settings?.brand;
  const releaseMode = bootstrap?.settings?.release_mode || 'beta';

  const brandName = lang === 'ar' ? (brand?.name_ar || 'طوف') : (brand?.name_en || 'TAWAF');
  const tagline = lang === 'ar' ? (brand?.tagline_ar || 'اكتشف سحر الريف المصري') : (brand?.tagline_en || 'Discover Rural Egypt');
  const developerCredit = brand?.developer_credit || 'Designed & Developed by Abdelrahman Shoaib';

  return (
    <footer className="mt-20 border-t border-[#183D35]/12 dark:border-white/10 bg-[#EFECE2] dark:bg-[#0B1412] text-[#182924] dark:text-[#EDF2EF]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <TawafEmblem size={34} />
              <div>
                <p className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">{brandName}</p>
                <p className="text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70">{tagline}</p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
              {t(
                'منصة معرفية مستقلة للتعريف بالسياحة الريفية والبيئية والتراثية في مصر عبر توثيق القرى والمزارع والواحات والمحميات الطبيعية بمصادر منشورة.',
                'An independent bilingual discovery guide showcasing Egypt’s rural villages, working farms, oases, and nature reserves with transparent source citations.'
              )}
            </p>
            <p className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">
              {releaseMode === 'beta'
                ? t('الإصدار الحالي: نسخة تجريبية عامة (Public Beta) — تخضع البيانات للمراجعة المستمرة.', 'Current release: Public Beta — destination details are continuously verified.')
                : t('الإصدار الرسمي المعتمد — دليل السياحة الريفية في مصر.', 'Official Public Release — Rural Tourism Discovery Guide for Egypt.')}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#183D35] dark:text-[#F7F4EC]">
              {t('الاستكشاف', 'Explore')}
            </h3>
            <ul className="space-y-2 text-sm text-[#182924]/75 dark:text-[#EDF2EF]/75">
              <li><Link to="/destinations" className="hover:text-[#C18A45] transition-colors">{t('استكشف الوجهات', 'Explore Destinations')}</Link></li>
              <li><Link to="/experiences" className="hover:text-[#C18A45] transition-colors">{t('التجارب الريفية', 'Rural Experiences')}</Link></li>
              <li><Link to="/blog" className="hover:text-[#C18A45] transition-colors">{t('المدونة ودليل السفر', 'Blog & Travel Guide')}</Link></li>
              <li><Link to="/favorites" className="hover:text-[#C18A45] transition-colors">{t('المفضلة المحفوظة', 'Saved Favorites')}</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#183D35] dark:text-[#F7F4EC]">
              {t('عن المنصة', 'Information')}
            </h3>
            <ul className="space-y-2 text-sm text-[#182924]/75 dark:text-[#EDF2EF]/75">
              <li><Link to="/about" className="hover:text-[#C18A45] transition-colors">{t('عن طوف', 'About TAWAF')}</Link></li>
              <li><Link to="/contact" className="hover:text-[#C18A45] transition-colors">{t('تواصل معنا', 'Contact Us')}</Link></li>
              <li><Link to="/privacy" className="hover:text-[#C18A45] transition-colors">{t('سياسة الخصوصية', 'Privacy Policy')}</Link></li>
              <li><Link to="/terms" className="hover:text-[#C18A45] transition-colors">{t('شروط الاستخدام', 'Terms of Use')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#183D35]/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#182924]/65 dark:text-[#EDF2EF]/65">
          <p>
            © {new Date().getFullYear()} {brandName} — {t('جميع الحقوق محفوظة للمحتوى التعريفي مع حفظ حقوق المصادر الأصلية.', 'Informational guide preserving original source copyrights.')}
          </p>
          {/* Mandatory English-only developer credit regardless of active language */}
          <p dir="ltr" lang="en" className="font-display-editorial text-sm tracking-wide text-[#183D35]/80 dark:text-[#EDF2EF]/80">
            {developerCredit}
          </p>
        </div>
      </div>
    </footer>
  );
};
