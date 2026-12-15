import React, { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import type { Article, Category } from '../../types';
import { useApp } from '../../context/AppContext';

interface Props {
  token: string;
  articles: Article[];
  categories: Category[];
  onRefresh: () => Promise<void>;
}

export const ArticlesManager: React.FC<Props> = ({ token, articles, categories, onRefresh }) => {
  const { lang, t } = useApp();
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState<any>(null);
  const [newCat, setNewCat] = useState({ slug: '', name_ar: '', name_en: '' });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({
      slug: '',
      category_id: categories[0]?.id || 1,
      cover_image_url: '',
      cover_image_source: '',
      cover_image_license: '',
      status: 'draft',
      translations: {
        ar: { title: '', intro: '', body_markdown: '' },
        en: { title: '', intro: '', body_markdown: '' }
      },
      sources: [{ source_name: '', source_url: '', verified_at: new Date().toISOString().slice(0, 10) }]
    });
  };

  const openEdit = (a: Article) => {
    setEditing(a);
    setForm({
      ...a,
      cover_image_url: a.cover_image_url || '',
      cover_image_source: a.cover_image_source || '',
      cover_image_license: a.cover_image_license || '',
      translations: {
        ar: { ...(a.translations.ar || { title: '', intro: '', body_markdown: '' }) },
        en: { ...(a.translations.en || { title: '', intro: '', body_markdown: '' }) }
      },
      sources: a.sources.length ? a.sources : [{ source_name: '', source_url: '', verified_at: new Date().toISOString().slice(0, 10) }]
    });
  };

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `/api/admin/articles/${editing.id}` : '/api/admin/articles';
    const method = editing ? 'PUT' : 'POST';
    await fetch(url, {
      method,
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    setSaving(false);
    setForm(null);
    setEditing(null);
    await onRefresh();
  };

  const deleteArticle = async (id: string) => {
    await fetch(`/api/admin/articles/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    await onRefresh();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.slug || !newCat.name_ar || !newCat.name_en) return;
    await fetch('/api/admin/article-categories', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(newCat)
    });
    setNewCat({ slug: '', name_ar: '', name_en: '' });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('إدارة المقالات ودليل السفر', 'Articles & Travel Guide CMS')}</h3>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#183D35] px-4 py-2 text-xs font-semibold text-[#F7F4EC] hover:bg-[#C18A45]"
        >
          <Plus className="h-4 w-4" />
          <span>{t('مقال جديد', 'New Article')}</span>
        </button>
      </div>

      {form && (
        <form onSubmit={saveArticle} className="rounded-xl border border-[#C18A45]/40 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm">{editing ? t('تعديل المقال', 'Edit Article') : t('إنشاء مقال جديد', 'Create Article')}</h4>
            <button type="button" onClick={() => setForm(null)}><X className="h-5 w-5" /></button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required disabled={Boolean(editing)} placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 disabled:opacity-60" />
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2">
              {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>)}
            </select>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2">
              <option value="draft">{t('مسودة', 'Draft')}</option>
              <option value="review">{t('قيد المراجعة', 'Review')}</option>
              <option value="published">{t('منشور', 'Published')}</option>
              <option value="hidden">{t('مخفي', 'Hidden')}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input placeholder={t('رابط صورة الغلاف الموثّقة', 'Verified Cover Image URL')} value={form.cover_image_url} onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <input placeholder={t('رابط مصدر الصورة', 'Image Source URL')} value={form.cover_image_source} onChange={(e) => setForm({ ...form, cover_image_source: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            <input placeholder={t('رخصة الصورة', 'Image License')} value={form.cover_image_license} onChange={(e) => setForm({ ...form, cover_image_license: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5 border border-[#183D35]/10 dark:border-white/10 rounded-lg p-3">
              <p className="font-bold text-[#C18A45]">النسخة العربية</p>
              <input required placeholder="عنوان المقال" value={form.translations.ar.title} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, title: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <textarea rows={2} placeholder="مقدمة المقال" value={form.translations.ar.intro} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, intro: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <textarea rows={6} placeholder="المحتوى (يدعم ## للعناوين و - للقوائم)" value={form.translations.ar.body_markdown} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, body_markdown: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>

            <div className="space-y-2.5 border border-[#183D35]/10 dark:border-white/10 rounded-lg p-3" dir="ltr">
              <p className="font-bold text-[#C18A45]">English Version</p>
              <input placeholder="Article Title" value={form.translations.en.title} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, title: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <textarea rows={2} placeholder="Intro" value={form.translations.en.intro} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, intro: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <textarea rows={6} placeholder="Body Markdown" value={form.translations.en.body_markdown} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, body_markdown: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setForm(null)} className="rounded-lg border px-4 py-2">{t('إلغاء', 'Cancel')}</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#183D35] px-5 py-2 font-semibold text-white">{t('حفظ المقال', 'Save Article')}</button>
          </div>
        </form>
      )}

      {/* Articles Table */}
      <div className="overflow-x-auto rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#183D35]/10 dark:border-white/10 bg-[#EFECE2]/60 dark:bg-[#0E1A17]/60">
            <tr>
              <th className="p-3 text-start">{t('العنوان', 'Title')}</th>
              <th className="p-3 text-start">{t('القسم', 'Category')}</th>
              <th className="p-3 text-start">{t('الحالة', 'Status')}</th>
              <th className="p-3 text-start">{t('تاريخ النشر', 'Published')}</th>
              <th className="p-3 text-end">{t('إجراءات', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#183D35]/8 dark:divide-white/8">
            {articles.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-semibold">{lang === 'ar' ? a.translations.ar?.title : a.translations.en?.title}</td>
                <td className="p-3">{lang === 'ar' ? a.cat_name_ar : a.cat_name_en}</td>
                <td className="p-3">{a.status}</td>
                <td className="p-3 tabular-nums">{a.published_at || '—'}</td>
                <td className="p-3 text-end">
                  <div className="inline-flex gap-2">
                    <button type="button" onClick={() => openEdit(a)} className="text-[#183D35] dark:text-[#C18A45]"><Edit3 className="h-4 w-4" /></button>
                    <button type="button" onClick={() => deleteArticle(a.id)} className="text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Category Quick Form */}
      <form onSubmit={addCategory} className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-semibold">{t('إضافة تصنيف مقالات:', 'Add Article Category:')}</span>
        <input placeholder="slug" value={newCat.slug} onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-1.5" />
        <input placeholder="الاسم بالعربية" value={newCat.name_ar} onChange={(e) => setNewCat({ ...newCat, name_ar: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-1.5" />
        <input placeholder="English Name" value={newCat.name_en} onChange={(e) => setNewCat({ ...newCat, name_en: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-1.5" />
        <button type="submit" className="rounded-lg bg-[#183D35] px-3.5 py-1.5 font-semibold text-white">{t('إضافة', 'Add')}</button>
      </form>
    </div>
  );
};
