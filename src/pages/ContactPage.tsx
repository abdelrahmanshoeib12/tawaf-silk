import React from 'react';
import { ExternalLink, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

export const ContactPage: React.FC = () => {
  const { lang, bootstrap, t } = useApp();
  const contact = bootstrap?.settings?.contact;

  const hasAnyChannel = Boolean(contact?.email || contact?.facebook_url || contact?.instagram_url || contact?.youtube_url);

  return (
    <>
      <SeoHead
        title={t('تواصل معنا | طوف', 'Contact Us | TAWAF')}
        description={t('قنوات التواصل الرسمية لمنصة طوف للسياحة الريفية في مصر.', 'Official contact details for TAWAF rural tourism platform.')}
      />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-8">
        <header className="border-b border-[#183D35]/12 dark:border-white/10 pb-6">
          <p className="text-xs font-semibold text-[#C18A45]">{t('معلومات التواصل', 'Contact Information')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('تواصل معنا', 'Contact Us')}
          </h1>
        </header>

        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 sm:p-8 space-y-6">
          <p className="text-sm leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
            {lang === 'ar' ? contact?.note_ar : contact?.note_en}
          </p>

          {hasAnyChannel ? (
            <dl className="divide-y divide-[#183D35]/10 dark:divide-white/10 text-sm">
              {contact?.email && (
                <div className="py-4 flex items-center justify-between gap-4">
                  <dt className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">{t('البريد الإلكتروني', 'Email')}</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1.5 text-[#C18A45] hover:underline">
                      <Mail className="h-4 w-4" />
                      <span dir="ltr">{contact.email}</span>
                    </a>
                  </dd>
                </div>
              )}
              {contact?.facebook_url && (
                <div className="py-4 flex items-center justify-between gap-4">
                  <dt className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">Facebook</dt>
                  <dd>
                    <a href={contact.facebook_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#C18A45] hover:underline">
                      <span>{t('الصفحة الرسمية', 'Official Page')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </dd>
                </div>
              )}
              {contact?.instagram_url && (
                <div className="py-4 flex items-center justify-between gap-4">
                  <dt className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">Instagram</dt>
                  <dd>
                    <a href={contact.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#C18A45] hover:underline">
                      <span>{t('الحساب الرسمي', 'Official Profile')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </dd>
                </div>
              )}
              {contact?.youtube_url && (
                <div className="py-4 flex items-center justify-between gap-4">
                  <dt className="font-semibold text-[#183D35] dark:text-[#F7F4EC]">YouTube</dt>
                  <dd>
                    <a href={contact.youtube_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#C18A45] hover:underline">
                      <span>{t('القناة الرسمية', 'Official Channel')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <div className="rounded-lg border border-[#183D35]/10 dark:border-white/10 bg-[#EFECE2]/60 dark:bg-[#0E1A17] p-5 text-sm text-[#182924]/75 dark:text-[#EDF2EF]/75">
              {t(
                'لم يتم إدراج بريد إلكتروني أو حسابات تواصل للمنصة بعد. يمكن إضافتها مباشرة من إعدادات لوحة التحكم عند اعتمادها رسمياً.',
                'Official platform email and social links have not been published yet and can be configured from Admin Settings when ready.'
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
