import React, { useState } from 'react';
import { Globe, Rocket } from 'lucide-react';
import type { SiteSettings } from '../../types';
import { useApp } from '../../context/AppContext';

interface Props {
  token: string;
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

export const SettingsManager: React.FC<Props> = ({ token, settings, onRefresh }) => {
  const { t, refreshBootstrap } = useApp();
  const [form, setForm] = useState<SiteSettings>(() => JSON.parse(JSON.stringify(settings)));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const saveAll = async (nextSettings: SiteSettings) => {
    setSaving(true);
    setMsg(null);
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(nextSettings)
    });
    setSaving(false);
    if (res.ok) {
      setMsg(t('تم حفظ الإعدادات وتحديث المنصة فوراً.', 'Settings saved and applied immediately.'));
      await onRefresh();
      await refreshBootstrap();
    }
  };

  const toggleReleaseMode = async () => {
    const nextMode = form.release_mode === 'beta' ? 'official' : 'beta';
    const next = { ...form, release_mode: nextMode as 'beta' | 'official' };
    setForm(next);
    await saveAll(next);
  };

  return (
    <div className="space-y-8 text-xs">
      {/* Public Beta <-> Official Launch Control */}
      <section className="rounded-xl border border-[#C18A45]/45 bg-[#FDFBF7] dark:bg-[#142521] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-base font-bold text-[#183D35] dark:text-[#F7F4EC]">
            <Rocket className="h-5 w-5 text-[#C18A45]" />
            <span>{t('وضع إطلاق الموقع (Public Beta / Official Launch)', 'Website Release Mode (Public Beta / Official Launch)')}</span>
          </div>
          <p className="opacity-80">
            {form.release_mode === 'beta'
              ? t('الوضع الحالي: النسخة التجريبية العامة (Public Beta). عند التبديل للإطلاق الرسمي سيختفي شريط Beta وتُحدّث تهيئة الفهرسة تلقائياً دون إعادة نشر.', 'Current Mode: Public Beta. Switching to Official Launch removes Beta indicators and updates indexing rules immediately without redeploying.')
              : t('الوضع الحالي: الإطلاق الرسمي (Official Launch). يمكنك العودة إلى النسخة التجريبية في أي وقت.', 'Current Mode: Official Launch. You can switch back to Public Beta anytime without affecting data.')}
          </p>
        </div>

        <button
          type="button"
          onClick={toggleReleaseMode}
          disabled={saving}
          className={`rounded-xl px-5 py-3 font-bold text-white whitespace-nowrap transition-colors ${
            form.release_mode === 'beta' ? 'bg-[#183D35] hover:bg-[#C18A45]' : 'bg-[#C18A45] hover:bg-[#183D35]'
          }`}
        >
          {form.release_mode === 'beta' ? t('تفعيل الإطلاق الرسمي الآن', 'Switch to Official Launch') : t('العودة إلى النسخة التجريبية (Beta)', 'Switch Back to Public Beta')}
        </button>
      </section>

      {msg && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 px-4 py-3 font-medium">
          {msg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveAll(form);
        }}
        className="space-y-6"
      >
        {/* Brand & Developer Credit */}
        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
          <h4 className="font-bold text-sm text-[#183D35] dark:text-[#F7F4EC] flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#C18A45]" />
            <span>{t('الهوية المركزية والعلامة التجارية', 'Centralized Brand Identity')}</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t('اسم المنصة (عربي)', 'Brand Name (AR)')}</label>
              <input value={form.brand.name_ar} onChange={(e) => setForm({ ...form, brand: { ...form.brand, name_ar: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t('اسم المنصة (إنجليزي)', 'Brand Name (EN)')}</label>
              <input value={form.brand.name_en} onChange={(e) => setForm({ ...form, brand: { ...form.brand, name_en: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t('توقيع المطور في التذييل (إنجليزي فقط)', 'Footer Developer Credit (English Only)')}</label>
              <input dir="ltr" value={form.brand.developer_credit} onChange={(e) => setForm({ ...form, brand: { ...form.brand, developer_credit: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t('الشعار اللفظي (عربي)', 'Tagline (AR)')}</label>
              <input value={form.brand.tagline_ar} onChange={(e) => setForm({ ...form, brand: { ...form.brand, tagline_ar: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t('الشعار اللفظي (إنجليزي)', 'Tagline (EN)')}</label>
              <input value={form.brand.tagline_en} onChange={(e) => setForm({ ...form, brand: { ...form.brand, tagline_en: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
          </div>
        </div>

        {/* Hero Section */}
        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
          <h4 className="font-bold text-sm text-[#183D35] dark:text-[#F7F4EC]">{t('القسم الرئيسي بالصفحة الأولى (Hero)', 'Homepage Hero Content')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input placeholder="Headline AR" value={form.hero.headline_ar} onChange={(e) => setForm({ ...form, hero: { ...form.hero, headline_ar: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <input placeholder="Headline EN" value={form.hero.headline_en} onChange={(e) => setForm({ ...form, hero: { ...form.hero, headline_en: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <textarea rows={2} placeholder="Description AR" value={form.hero.description_ar} onChange={(e) => setForm({ ...form, hero: { ...form.hero, description_ar: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <textarea rows={2} placeholder="Description EN" value={form.hero.description_en} onChange={(e) => setForm({ ...form, hero: { ...form.hero, description_en: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
          </div>
        </div>

        {/* Contact & Admin Notification Email */}
        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
          <h4 className="font-bold text-sm text-[#183D35] dark:text-[#F7F4EC]">{t('معلومات التواصل وتنبيهات البريد', 'Contact Page & Admin Email Settings')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t('بريد صفحة التواصل العام', 'Public Contact Email')}</label>
              <input type="email" placeholder="contact@..." value={form.contact.email} onChange={(e) => setForm({ ...form, contact: { ...form.contact, email: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Facebook URL</label>
              <input type="url" value={form.contact.facebook_url} onChange={(e) => setForm({ ...form, contact: { ...form.contact, facebook_url: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Instagram URL</label>
              <input type="url" value={form.contact.instagram_url} onChange={(e) => setForm({ ...form, contact: { ...form.contact, instagram_url: e.target.value } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t('بريد استقبال تنبيهات المراقبة للمدير', 'Admin Notification Email')}</label>
              <input
                type="email"
                value={form.notifications_config?.admin_notification_email || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    notifications_config: {
                      admin_notification_email: e.target.value,
                      email_enabled: Boolean(form.notifications_config?.email_enabled)
                    }
                  })
                }
                className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(form.notifications_config?.email_enabled)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      notifications_config: {
                        admin_notification_email: form.notifications_config?.admin_notification_email || '',
                        email_enabled: e.target.checked
                      }
                    })
                  }
                />
                <span>{t('تفعيل إرسال التنبيهات البريدية (يتطلب RESEND_API_KEY)', 'Enable email alerts (requires RESEND_API_KEY)')}</span>
              </label>
            </div>
          </div>
        </div>

        {/* About Page Fields */}
        <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
          <h4 className="font-bold text-sm text-[#183D35] dark:text-[#F7F4EC]">{t('محتوى صفحة عن طوف', 'About Page Content')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <textarea rows={3} placeholder="Concept AR" value={form.about.concept_ar} onChange={(e) => setForm({ ...form, about: { ...form.about, concept_ar: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <textarea rows={3} placeholder="Concept EN" value={form.about.concept_en} onChange={(e) => setForm({ ...form, about: { ...form.about, concept_en: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <textarea rows={2} placeholder="Mission AR" value={form.about.mission_ar} onChange={(e) => setForm({ ...form, about: { ...form.about, mission_ar: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <textarea rows={2} placeholder="Mission EN" value={form.about.mission_en} onChange={(e) => setForm({ ...form, about: { ...form.about, mission_en: e.target.value } })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="rounded-xl bg-[#183D35] px-6 py-3 font-semibold text-[#F7F4EC] hover:bg-[#C18A45] disabled:opacity-50">
            {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ جميع إعدادات المنصة', 'Save All Site Settings')}
          </button>
        </div>
      </form>
    </div>
  );
};
