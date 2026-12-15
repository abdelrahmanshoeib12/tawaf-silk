import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import type { Category, Destination, ExperienceItem, Governorate } from '../../types';
import { useApp } from '../../context/AppContext';

interface Props {
  token: string;
  destinations: Destination[];
  governorates: Governorate[];
  categories: Category[];
  experiences: ExperienceItem[];
  onRefresh: () => Promise<void>;
}

export const DestinationsManager: React.FC<Props> = ({
  token,
  destinations,
  governorates,
  categories,
  experiences,
  onRefresh
}) => {
  const { lang, t } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<Destination | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [imgMeta, setImgMeta] = useState({ alt_ar: '', alt_en: '', author: '', license: '', source_url: '', is_cover: false });

  // Form state for create/edit
  const [form, setForm] = useState<any>(null);

  const openCreate = () => {
    setIsCreating(true);
    setEditing(null);
    setForm({
      slug: '',
      governorate_id: governorates[0]?.id || 1,
      category_id: categories[0]?.id || 1,
      environment_type: 'nature',
      cost_tier: 'unannounced',
      price_verified: false,
      latitude: '',
      longitude: '',
      coordinates_verified: false,
      status: 'draft',
      is_featured: false,
      featured_order: 999,
      display_order: destinations.length + 1,
      official_website: '',
      facebook_url: '',
      instagram_url: '',
      phone: '',
      last_verified_at: new Date().toISOString().slice(0, 10),
      experience_ids: [] as number[],
      sources: [{ source_name: '', source_url: '', verified_at: new Date().toISOString().slice(0, 10) }],
      translations: {
        ar: { name: '', location_label: '', short_intro: '', history_culture: '', facilities: '', best_season: '', price_display: 'السعر غير معلن — يتأكد من المكان', visitor_advice: '', directions: '', opening_hours: '' },
        en: { name: '', location_label: '', short_intro: '', history_culture: '', facilities: '', best_season: '', price_display: 'Price Not Announced', visitor_advice: '', directions: '', opening_hours: '' }
      }
    });
  };

  const openEdit = (d: Destination) => {
    setIsCreating(false);
    setEditing(d);
    setForm({
      ...d,
      latitude: d.latitude ?? '',
      longitude: d.longitude ?? '',
      official_website: d.official_website || '',
      facebook_url: d.facebook_url || '',
      instagram_url: d.instagram_url || '',
      phone: d.phone || '',
      experience_ids: d.experiences.map((e) => e.id),
      sources: d.sources.length ? d.sources : [{ source_name: '', source_url: '', verified_at: new Date().toISOString().slice(0, 10) }],
      translations: {
        ar: { ...(d.translations.ar || {}) },
        en: { ...(d.translations.en || {}) }
      }
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const url = isCreating ? '/api/admin/destinations' : `/api/admin/destinations/${editing!.id}`;
      const method = isCreating ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setMsg({ type: 'ok', text: t('تم حفظ الوجهة بنجاح', 'Destination saved successfully') });
      setEditing(null);
      setIsCreating(false);
      setForm(null);
      await onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/destinations/${deleteTarget.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    setDeleteTarget(null);
    await onRefresh();
  };

  const toggleFeatured = async (d: Destination) => {
    const updated = destinations.map((item) =>
      item.id === d.id
        ? { id: item.id, is_featured: !d.is_featured, featured_order: !d.is_featured ? 1 : 999, display_order: item.display_order }
        : { id: item.id, is_featured: item.is_featured, featured_order: item.featured_order, display_order: item.display_order }
    );
    await fetch('/api/admin/destinations/reorder', {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: updated })
    });
    await onRefresh();
  };

  const moveOrder = async (idx: number, delta: -1 | 1) => {
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= destinations.length) return;
    const copy = [...destinations];
    const [moved] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, moved);
    const items = copy.map((item, i) => ({
      id: item.id,
      is_featured: item.is_featured,
      featured_order: item.is_featured ? i + 1 : 999,
      display_order: i + 1
    }));
    await fetch('/api/admin/destinations/reorder', {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    await onRefresh();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingImg(true);
    const fd = new FormData();
    fd.append('image', file);
    fd.append('alt_ar', imgMeta.alt_ar || editing.translations.ar?.name || '');
    fd.append('alt_en', imgMeta.alt_en || editing.translations.en?.name || '');
    fd.append('author', imgMeta.author);
    fd.append('license', imgMeta.license);
    fd.append('source_url', imgMeta.source_url);
    fd.append('is_cover', imgMeta.is_cover ? '1' : '0');

    try {
      const res = await fetch(`/api/admin/destinations/${editing.id}/images`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setEditing(data.destination);
      setImgMeta({ alt_ar: '', alt_en: '', author: '', license: '', source_url: '', is_cover: false });
      await onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setUploadingImg(false);
    }
  };

  const setCoverImage = async (imgId: string) => {
    if (!editing) return;
    const res = await fetch(`/api/admin/destinations/${editing.id}/images/reorder`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ coverId: imgId })
    });
    const data = await res.json();
    if (res.ok) {
      setEditing(data.destination);
      await onRefresh();
    }
  };

  const deleteImage = async (imgId: string) => {
    if (!editing) return;
    const res = await fetch(`/api/admin/destinations/${editing.id}/images/${imgId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) {
      setEditing(data.destination);
      await onRefresh();
    }
  };

  const filtered = destinations.filter((d) => {
    if (statusFilter && d.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      d.slug.toLowerCase().includes(q) ||
      (d.translations.ar?.name || '').toLowerCase().includes(q) ||
      (d.translations.en?.name || '').toLowerCase().includes(q) ||
      d.gov_name_ar.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 opacity-50" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('بحث في الوجهات...', 'Search destinations...')}
              className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] ps-9 pe-3 py-2 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 text-xs"
          >
            <option value="">{t('كل الحالات', 'All Statuses')}</option>
            <option value="published">{t('منشور', 'Published')}</option>
            <option value="review">{t('قيد المراجعة', 'Review')}</option>
            <option value="draft">{t('مسودة', 'Draft')}</option>
            <option value="hidden">{t('مخفي', 'Hidden')}</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#183D35] px-4 py-2.5 text-xs font-semibold text-[#F7F4EC] hover:bg-[#C18A45] transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{t('إضافة وجهة جديدة', 'Add Destination')}</span>
        </button>
      </div>

      {msg && (
        <div className={`rounded-lg px-4 py-3 text-xs font-medium ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200'}`}>
          {msg.text}
        </div>
      )}

      {/* Editor Modal / Panel */}
      {form && (
        <div className="rounded-xl border border-[#C18A45]/40 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#183D35]/10 dark:border-white/10 pb-4">
            <h3 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {isCreating ? t('إضافة وجهة جديدة', 'Create Destination') : `${t('تعديل:', 'Edit:')} ${editing?.translations.ar?.name}`}
            </h3>
            <button type="button" onClick={() => { setForm(null); setEditing(null); setIsCreating(false); }} className="p-1.5 rounded-lg hover:bg-black/5">
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold mb-1">Slug (URL)</label>
                <input
                  required
                  disabled={!isCreating}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="e.g. tunis-village"
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('المحافظة', 'Governorate')}</label>
                <select
                  value={form.governorate_id}
                  onChange={(e) => setForm({ ...form, governorate_id: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2"
                >
                  {governorates.map((g) => (
                    <option key={g.id} value={g.id}>{lang === 'ar' ? g.name_ar : g.name_en}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('الفئة', 'Category')}</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('حالة النشر', 'Status')}</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2"
                >
                  <option value="draft">{t('مسودة', 'Draft')}</option>
                  <option value="review">{t('قيد المراجعة', 'Review')}</option>
                  <option value="published">{t('منشور', 'Published')}</option>
                  <option value="hidden">{t('مخفي', 'Hidden')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold mb-1">{t('خط العرض (Lat)', 'Latitude')}</label>
                <input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 font-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('خط الطول (Lng)', 'Longitude')}</label>
                <input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2 font-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('تاريخ التحقق', 'Verification Date')}</label>
                <input
                  type="date"
                  value={form.last_verified_at || ''}
                  onChange={(e) => setForm({ ...form, last_verified_at: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2"
                />
              </div>
              <div className="flex flex-col justify-end gap-2">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(form.coordinates_verified)} onChange={(e) => setForm({ ...form, coordinates_verified: e.target.checked })} />
                  <span>{t('إحداثيات موثّقة', 'Verified Coordinates')}</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(form.price_verified)} onChange={(e) => setForm({ ...form, price_verified: e.target.checked })} />
                  <span>{t('سعر معلن وموثّق', 'Verified Price')}</span>
                </label>
              </div>
            </div>

            {/* Bilingual AR / EN Fields */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="space-y-3 rounded-lg border border-[#183D35]/10 dark:border-white/10 p-4">
                <h4 className="font-bold text-[#C18A45]">البيانات بالعربية</h4>
                <input required placeholder="اسم الوجهة" value={form.translations.ar.name || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, name: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="الموقع المختصر" value={form.translations.ar.location_label || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, location_label: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <textarea rows={2} placeholder="نبذة تعريفية" value={form.translations.ar.short_intro || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, short_intro: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <textarea rows={3} placeholder="التاريخ والثقافة" value={form.translations.ar.history_culture || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, history_culture: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="السعر المعلن (أو السعر غير معلن)" value={form.translations.ar.price_display || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, price_display: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="طريقة الوصول" value={form.translations.ar.directions || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, ar: { ...form.translations.ar, directions: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              </div>

              <div className="space-y-3 rounded-lg border border-[#183D35]/10 dark:border-white/10 p-4" dir="ltr">
                <h4 className="font-bold text-[#C18A45]">English Content</h4>
                <input placeholder="Destination Name" value={form.translations.en.name || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, name: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="Location Label" value={form.translations.en.location_label || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, location_label: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <textarea rows={2} placeholder="Short Introduction" value={form.translations.en.short_intro || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, short_intro: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <textarea rows={3} placeholder="History & Culture" value={form.translations.en.history_culture || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, history_culture: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="Verified Price or Price Not Announced" value={form.translations.en.price_display || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, price_display: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder="Directions" value={form.translations.en.directions || ''} onChange={(e) => setForm({ ...form, translations: { ...form.translations, en: { ...form.translations.en, directions: e.target.value } } })} className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              </div>
            </div>

            {/* Official Links & Experiences */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input placeholder="Official Website URL" value={form.official_website} onChange={(e) => setForm({ ...form, official_website: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <input placeholder="Facebook URL" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              <input placeholder="Instagram URL" value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
            </div>

            <div>
              <p className="font-semibold mb-2">{t('التجارب المتوفرة', 'Verified Experiences')}</p>
              <div className="flex flex-wrap gap-2">
                {experiences.map((ex) => {
                  const checked = form.experience_ids.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          experience_ids: checked
                            ? form.experience_ids.filter((id: number) => id !== ex.id)
                            : [...form.experience_ids, ex.id]
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs ${checked ? 'bg-[#183D35] text-white border-[#183D35]' : 'border-[#183D35]/15 dark:border-white/15'}`}
                    >
                      {lang === 'ar' ? ex.name_ar : ex.name_en}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setForm(null); setEditing(null); setIsCreating(false); }} className="rounded-lg border border-[#183D35]/20 px-4 py-2 font-semibold">
                {t('إلغاء', 'Cancel')}
              </button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#183D35] px-5 py-2 font-semibold text-[#F7F4EC] hover:bg-[#C18A45] disabled:opacity-50">
                {saving ? t('جاري الحفظ...', 'Saving...') : t('حفظ التغييرات', 'Save Destination')}
              </button>
            </div>
          </form>

          {/* Gallery Image Uploader when editing existing destination */}
          {editing && (
            <div className="pt-6 border-t border-[#183D35]/10 dark:border-white/10 space-y-4">
              <h4 className="font-bold text-sm text-[#183D35] dark:text-[#F7F4EC]">{t('إدارة معرض الصور الموثّقة', 'Verified Photo Gallery Manager')}</h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input placeholder={t('وصف الصورة بالعربية (Alt)', 'Alt text (Arabic)')} value={imgMeta.alt_ar} onChange={(e) => setImgMeta({ ...imgMeta, alt_ar: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder={t('المصور / المصدر', 'Author / Source')} value={imgMeta.author} onChange={(e) => setImgMeta({ ...imgMeta, author: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
                <input placeholder={t('الرخصة (مثل CC BY-SA 4.0)', 'License')} value={imgMeta.license} onChange={(e) => setImgMeta({ ...imgMeta, license: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
              </div>

              <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#C18A45] px-4 py-2.5 text-xs font-semibold text-[#C18A45] cursor-pointer hover:bg-[#C18A45]/10">
                <Upload className="h-4 w-4" />
                <span>{uploadingImg ? t('جاري الرفع...', 'Uploading...') : t('رفع صورة جديدة (JPEG / PNG / WebP، حد أقصى 5MB)', 'Upload Image (JPEG/PNG/WebP, max 5MB)')}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageUpload} disabled={uploadingImg} />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {editing.images.map((im) => (
                  <div key={im.id} className="rounded-lg border border-[#183D35]/12 dark:border-white/12 p-2.5 space-y-2 bg-white dark:bg-[#0E1A17]">
                    <img src={im.url} alt={im.alt_ar} className="h-32 w-full object-cover rounded" />
                    <p className="text-[11px] truncate">{im.author} {im.license ? `· ${im.license}` : ''}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCoverImage(im.id)}
                        className={`px-2 py-1 rounded ${im.is_cover ? 'bg-[#183D35] text-white' : 'border border-[#183D35]/20'}`}
                      >
                        {im.is_cover ? t('صورة الغلاف', 'Cover') : t('تعيين كغلاف', 'Set Cover')}
                      </button>
                      <button type="button" onClick={() => deleteImage(im.id)} className="text-red-600 hover:underline">
                        {t('حذف', 'Remove')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Destinations Table */}
      <div className="overflow-x-auto rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-[#183D35]/10 dark:border-white/10 bg-[#EFECE2]/60 dark:bg-[#0E1A17]/60 text-[#183D35] dark:text-[#F7F4EC]">
            <tr>
              <th className="p-3 font-semibold text-start">{t('الوجهة', 'Destination')}</th>
              <th className="p-3 font-semibold text-start">{t('المحافظة', 'Governorate')}</th>
              <th className="p-3 font-semibold text-start">{t('الحالة', 'Status')}</th>
              <th className="p-3 font-semibold text-start">{t('مميز', 'Featured')}</th>
              <th className="p-3 font-semibold text-start">{t('الصور', 'Photos')}</th>
              <th className="p-3 font-semibold text-end">{t('إجراءات', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#183D35]/8 dark:divide-white/8">
            {filtered.map((d, idx) => (
              <tr key={d.id} className="hover:bg-[#183D35]/4 dark:hover:bg-white/4">
                <td className="p-3 font-semibold text-[#183D35] dark:text-[#F7F4EC]">
                  <div>{lang === 'ar' ? d.translations.ar?.name : d.translations.en?.name}</div>
                  <div className="text-[11px] font-normal opacity-60 font-tabular">{d.slug}</div>
                </td>
                <td className="p-3">{lang === 'ar' ? d.gov_name_ar : d.gov_name_en}</td>
                <td className="p-3">{d.status}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(d)}
                    aria-label={t('تبديل التمييز', 'Toggle featured')}
                    className={`p-1.5 rounded ${d.is_featured ? 'text-[#C18A45]' : 'opacity-35 hover:opacity-80'}`}
                  >
                    <Star className="h-4 w-4" fill={d.is_featured ? 'currentColor' : 'none'} />
                  </button>
                </td>
                <td className="p-3 tabular-nums">{d.images.length}</td>
                <td className="p-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <button type="button" onClick={() => moveOrder(idx, -1)} className="p-1.5 rounded hover:bg-black/5" title={t('تحريك لأعلى', 'Move up')}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => moveOrder(idx, 1)} className="p-1.5 rounded hover:bg-black/5" title={t('تحريك لأسفل', 'Move down')}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => openEdit(d)} className="p-1.5 rounded text-[#183D35] dark:text-[#C18A45] hover:bg-black/5" title={t('تعديل', 'Edit')}>
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(d)} className="p-1.5 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" title={t('حذف', 'Delete')}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Explicit Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-sm w-full rounded-xl bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4 border border-[#183D35]/15">
            <h4 className="font-bold text-base text-[#183D35] dark:text-[#F7F4EC]">{t('تأكيد الحذف النهائي', 'Confirm Permanent Deletion')}</h4>
            <p className="text-xs leading-relaxed opacity-80">
              {t(`هل أنت متأكد من حذف "${deleteTarget.translations.ar?.name}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`, `Permanently delete "${deleteTarget.translations.en?.name}"? This action cannot be undone.`)}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-lg border px-4 py-2 text-xs">{t('إلغاء', 'Cancel')}</button>
              <button type="button" onClick={handleDelete} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white">{t('حذف نهائياً', 'Delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
