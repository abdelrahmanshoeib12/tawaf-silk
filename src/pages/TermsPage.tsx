import React from 'react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

export const TermsPage: React.FC = () => {
  const { t } = useApp();
  return (
    <>
      <SeoHead
        title={t('شروط الاستخدام | طوف', 'Terms of Use | TAWAF')}
        description={t('شروط استخدام منصة طوف وإخلاء المسؤولية حول الأسعار وساعات العمل المتغيرة.', 'Terms of use and verification disclaimer for TAWAF.')}
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-5">
          <h1 className="text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('شروط الاستخدام', 'Terms of Use')}</h1>
        </header>
        <div className="space-y-4 text-sm leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85">
          <p>{t('طوف منصة إرشادية معرفية هدفها التعريف بالسياحة الريفية في مصر، وليست وسيط حجز أو وكالة سياحية.', 'TAWAF is an informational discovery platform for Egyptian rural tourism and is not a booking agent or tour operator.')}</p>
          <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC] pt-2">{t('إخلاء المسؤولية عن الأسعار والمواعيد', 'Prices & Opening Hours Disclaimer')}</h2>
          <p>{t('تُعرض الأسعار وساعات العمل وفق ما ورد في المصادر الرسمية بتاريخ التحقق المدوّن، وقد تتغير من قِبل الجهات المالكة في أي وقت. تقع مسؤولية التأكد النهائي قبل السفر على عاتق الزائر.', 'Prices and opening hours reflect published sources at the recorded verification date and may change without notice. Visitors are responsible for confirming current details before travel.')}</p>
          <h2 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC] pt-2">{t('حقوق الصور والمصادر', 'Image & Source Attribution')}</h2>
          <p>{t('تخضع الصور المنشورة لرخص المشاع الإبداعي أو الملكية العامة كما هو موثّق أسفل كل صورة مع الإشارة إلى المصور والمصدر الأصلي.', 'Published photographs carry open licenses or public domain attributions documented alongside their author and original source URL.')}</p>
        </div>
      </div>
    </>
  );
};
