import React, { useState } from 'react';
import { Bell, CheckCircle2, Play, RefreshCw, XCircle } from 'lucide-react';
import type { Destination } from '../../types';
import { useApp } from '../../context/AppContext';

interface Props {
  token: string;
  destinations: Destination[];
  notifications: any[];
  suggestedUpdates: any[];
  monitoringResults: any[];
  priceHistory: any[];
  emailProviderConfigured: boolean;
  onRefresh: () => Promise<void>;
}

export const MonitoringManager: React.FC<Props> = ({
  token,
  destinations,
  notifications,
  suggestedUpdates,
  monitoringResults,
  priceHistory,
  emailProviderConfigured,
  onRefresh
}) => {
  const { lang, t } = useApp();
  const [running, setRunning] = useState(false);
  const [runReport, setRunReport] = useState<string | null>(null);
  const [manualForm, setManualForm] = useState({
    destination_id: destinations[0]?.id || '',
    field_name: 'price_display',
    suggested_value: '',
    source_url: ''
  });

  const triggerCheck = async () => {
    setRunning(true);
    setRunReport(null);
    try {
      const res = await fetch('/api/admin/monitoring/run', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 12 })
      });
      const data = await res.json();
      setRunReport(
        t(
          `تم فحص ${data.checkedCount} وجهة، ورُصدت ${data.suggestionsCreated} تحديثات مقترحة بانتظار اعتمادك.`,
          `Checked ${data.checkedCount} destination URLs; ${data.suggestionsCreated} suggested updates created for review.`
        )
      );
      await onRefresh();
    } finally {
      setRunning(false);
    }
  };

  const submitManualSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = destinations.find((d) => d.id === manualForm.destination_id);
    const oldVal = manualForm.field_name === 'price_display' ? target?.translations.ar?.price_display || '' : (target as any)?.[manualForm.field_name] || '';
    await fetch('/api/admin/suggested-updates', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...manualForm, old_value: oldVal })
    });
    setManualForm({ ...manualForm, suggested_value: '', source_url: '' });
    await onRefresh();
  };

  const approveSuggestion = async (id: string) => {
    await fetch(`/api/admin/suggested-updates/${id}/approve`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    await onRefresh();
  };

  const dismissSuggestion = async (id: string) => {
    await fetch(`/api/admin/suggested-updates/${id}/dismiss`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    await onRefresh();
  };

  const dismissNotif = async (id: string) => {
    await fetch(`/api/admin/notifications/${id}/dismiss`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    await onRefresh();
  };

  return (
    <div className="space-y-8 text-xs">
      {/* Header & Email Provider Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('المراقبة الشهرية للأسعار والمعلومات والتنبيهات', 'Monthly Price & Info Monitoring & Notifications')}
          </h3>
          <p className="opacity-75">
            {emailProviderConfigured
              ? t('تنبيهات البريد الإلكتروني (Resend) مفعّلة وتعمل مع إشعارات لوحة التحكم.', 'Resend email notifications configured alongside dashboard alerts.')
              : t('مزود البريد الإلكتروني (Resend) غير مُعد حالياً — تظهر جميع التنبيهات داخل لوحة التحكم دون إرسال بريد.', 'Email provider (Resend) not yet configured — dashboard notifications remain active.')}
          </p>
        </div>

        <button
          type="button"
          onClick={triggerCheck}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-lg bg-[#183D35] px-4 py-2.5 font-semibold text-[#F7F4EC] hover:bg-[#C18A45] disabled:opacity-50 whitespace-nowrap"
        >
          {running ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          <span>{running ? t('جاري الفحص...', 'Checking...') : t('تشغيل فحص الروابط الموثّقة الآن', 'Run Official URL Check Now')}</span>
        </button>
      </div>

      {runReport && (
        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 px-4 py-3 font-medium">
          {runReport}
        </div>
      )}

      {/* Dashboard Notifications */}
      <section className="space-y-3">
        <h4 className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC] flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#C18A45]" />
          <span>{t('إشعارات لوحة التحكم', 'Dashboard Notifications')}</span>
        </h4>
        {notifications.filter((n) => !n.is_dismissed).length === 0 ? (
          <p className="opacity-65">{t('لا توجد إشعارات نشطة حالياً.', 'No active notifications.')}</p>
        ) : (
          <div className="space-y-2">
            {notifications.filter((n) => !n.is_dismissed).map((n) => (
              <div key={n.id} className="flex items-center justify-between gap-4 rounded-lg border border-[#C18A45]/30 bg-[#FDFBF7] dark:bg-[#142521] p-3.5">
                <div>
                  <p className="font-bold">{lang === 'ar' ? n.title_ar : n.title_en}</p>
                  <p className="opacity-75 mt-0.5">{lang === 'ar' ? n.message_ar : n.message_en}</p>
                </div>
                <button type="button" onClick={() => dismissNotif(n.id)} className="px-3 py-1 rounded border border-[#183D35]/20 hover:bg-black/5 whitespace-nowrap">
                  {t('تجاهل', 'Dismiss')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Suggested Updates Approval Queue */}
      <section className="space-y-3">
        <h4 className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">
          {t('التحديثات المقترحة (تتطلب اعتماد المدير قبل النشر)', 'Suggested Updates (Admin Approval Required Before Publishing)')}
        </h4>

        {/* Manual Review Entry Form */}
        <form onSubmit={submitManualSuggestion} className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <select value={manualForm.destination_id} onChange={(e) => setManualForm({ ...manualForm, destination_id: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2">
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.translations.ar?.name}</option>)}
          </select>
          <select value={manualForm.field_name} onChange={(e) => setManualForm({ ...manualForm, field_name: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2">
            <option value="price_display">{t('السعر المعلن', 'Price')}</option>
            <option value="opening_hours">{t('ساعات العمل', 'Opening Hours')}</option>
            <option value="official_website">{t('الموقع الرسمي', 'Official Website')}</option>
            <option value="facebook_url">Facebook</option>
            <option value="phone">{t('رقم الهاتف', 'Phone')}</option>
          </select>
          <input required placeholder={t('القيمة المقترحة الجديدة', 'Suggested New Value')} value={manualForm.suggested_value} onChange={(e) => setManualForm({ ...manualForm, suggested_value: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
          <input required type="url" placeholder={t('رابط المصدر للتحقق', 'Verification Source URL')} value={manualForm.source_url} onChange={(e) => setManualForm({ ...manualForm, source_url: e.target.value })} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2" />
          <button type="submit" className="rounded-lg bg-[#C18A45] px-4 py-2 font-semibold text-white hover:opacity-90">
            {t('تسجيل للمراجعة', 'Queue Update')}
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521]">
          <table className="w-full text-start">
            <thead className="border-b border-[#183D35]/10 dark:border-white/10 bg-[#EFECE2]/60 dark:bg-[#0E1A17]/60">
              <tr>
                <th className="p-3 text-start">{t('الوجهة', 'Destination')}</th>
                <th className="p-3 text-start">{t('الحقل', 'Field')}</th>
                <th className="p-3 text-start">{t('القديم -> المقترح', 'Old -> Suggested')}</th>
                <th className="p-3 text-start">{t('المصدر والتاريخ', 'Source & Date')}</th>
                <th className="p-3 text-end">{t('الحالة / القرار', 'Decision')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#183D35]/8 dark:divide-white/8">
              {suggestedUpdates.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center opacity-60">{t('لا توجد تحديثات مقترحة مسجلة.', 'No suggested updates recorded.')}</td></tr>
              ) : (
                suggestedUpdates.map((su) => (
                  <tr key={su.id}>
                    <td className="p-3 font-semibold">{su.destination_name_ar}</td>
                    <td className="p-3">{su.field_name}</td>
                    <td className="p-3">
                      <span className="line-through opacity-55">{su.old_value || '—'}</span>
                      <span className="mx-1.5">→</span>
                      <span className="font-semibold text-[#C18A45]">{su.suggested_value}</span>
                    </td>
                    <td className="p-3">
                      <a href={su.source_url} target="_blank" rel="noopener noreferrer" className="underline text-[#183D35] dark:text-[#C18A45]">Source</a>
                      <span className="ms-2 opacity-60 tabular-nums">{su.verified_date}</span>
                    </td>
                    <td className="p-3 text-end">
                      {su.status === 'pending' ? (
                        <div className="inline-flex gap-2">
                          <button type="button" onClick={() => approveSuggestion(su.id)} className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{t('اعتماد ونشر', 'Approve')}</span>
                          </button>
                          <button type="button" onClick={() => dismissSuggestion(su.id)} className="inline-flex items-center gap-1 rounded border px-2.5 py-1">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>{t('رفض', 'Dismiss')}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="opacity-70">{su.status}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Monitoring History & Price History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('سجل الفحوصات الأخيرة', 'Recent Monitoring Checks')}</h4>
          <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] divide-y divide-[#183D35]/8 dark:divide-white/8 max-h-64 overflow-y-auto">
            {monitoringResults.length === 0 ? (
              <p className="p-4 opacity-60">{t('لم يتم تشغيل فحص بعد.', 'No checks run yet.')}</p>
            ) : (
              monitoringResults.map((mr) => (
                <div key={mr.id} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{mr.destination_name_ar || mr.destination_id}</span>
                    <p className="opacity-65 text-[11px]">{mr.notes}</p>
                  </div>
                  <span className="font-tabular text-[11px] shrink-0">{mr.http_status || mr.outcome}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-2">
          <h4 className="text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">{t('سجل تغييرات الأسعار المعتمدة', 'Approved Price History')}</h4>
          <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] divide-y divide-[#183D35]/8 dark:divide-white/8 max-h-64 overflow-y-auto">
            {priceHistory.length === 0 ? (
              <p className="p-4 opacity-60">{t('لا توجد تغييرات أسعار مسجلة بعد.', 'No price changes recorded yet.')}</p>
            ) : (
              priceHistory.map((ph) => (
                <div key={ph.id} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{ph.destination_name_ar}</span>
                    <p className="opacity-70">{ph.old_price} → {ph.new_price}</p>
                  </div>
                  <span className="font-tabular text-[11px] opacity-60">{ph.recorded_at}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
