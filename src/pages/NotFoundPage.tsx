import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

export const NotFoundPage: React.FC = () => {
  const { t } = useApp();
  return (
    <>
      <SeoHead
        title={t('الصفحة غير موجودة | طوف', 'Page Not Found | TAWAF')}
        description={t('الصفحة المطلوبة غير متاحة على منصة طوف.', 'The requested page could not be found on TAWAF.')}
      />
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-5">
        <p className="font-tabular text-5xl font-bold text-[#C18A45]">404</p>
        <h1 className="text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
          {t('لم نعثر على هذه الصفحة', 'Page Not Found')}
        </h1>
        <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
          {t('ربما تغيّر الرابط أو لم تعد الصفحة متاحة. يمكنك العودة إلى الرئيسية أو استكشاف الوجهات.', 'The link may have changed or been removed. Return home or explore our rural destinations.')}
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/" className="rounded-lg bg-[#183D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC] hover:bg-[#C18A45] transition-colors">
            {t('الرئيسية', 'Home')}
          </Link>
          <Link to="/destinations" className="rounded-lg border border-[#183D35]/20 dark:border-white/20 px-5 py-2.5 text-sm font-semibold">
            {t('استكشف الوجهات', 'Explore Destinations')}
          </Link>
        </div>
      </div>
    </>
  );
};
