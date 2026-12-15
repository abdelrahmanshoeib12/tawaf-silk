import React from 'react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

export const PrivacyPage: React.FC = () => {
  const { t } = useApp();
  return (
    <>
      <SeoHead
        title={t('سياسة الخصوصية | طوف', 'Privacy Policy | TAWAF')}
        description={t('سياسة الخصوصية والتخزين المحلي لبيانات التصفح والمفضلة في منصة طوف.', 'Privacy policy covering local browser storage and favorites in TAWAF.')}
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-5">
          <h1 className="text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('سياسة الخصوصية', 'Privacy Policy')}</h1>
        </header>
        <div className="space-y-4 text-sm leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85">
          <p>{t('لا تطلب منصة طوف من الزوار إنشاء حسابات شخصية، ولا تجمع بيانات دفع أو حجوزات أو نماذج تواصل.', 'TAWAF does not require visitor registration and does not collect payment details, bookings, or contact form submissions.')}</p>
          <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC] pt-2">{t('التخزين المحلي والمفضلة', 'Local Storage & Favorites')}</h2>
          <p>{t('يستخدم الموقع التخزين المحلي للمتصفح (localStorage) فقط لحفظ تفضيلات اللغة (العربية/الإنجليزية)، والمظهر (فاتح/داكن)، وقائمة الوجهات والمقالات المفضلة، وإخفاء إشعار المحتوى الجديد.', 'The site uses browser localStorage solely to remember your language preference, light/dark theme, locally saved favorites, and dismissed new-content banner state.')}</p>
          <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC] pt-2">{t('روابط المصادر الخارجية', 'External Links')}</h2>
          <p>{t('تحتوي صفحات الوجهات والمقالات على روابط لمواقع رسمية ومصادر خارجية تخضع لسياسات الخصوصية الخاصة بتلك الجهات.', 'Destination and article pages link to third-party official websites and source publications governed by their own privacy policies.')}</p>
        </div>
      </div>
    </>
  );
};
