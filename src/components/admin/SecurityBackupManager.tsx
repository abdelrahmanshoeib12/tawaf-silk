import React, { useState } from 'react';
import { Download, KeyRound, ShieldCheck, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface Props {
  token: string;
  mfaEnabled: boolean;
  onRefresh: () => Promise<void>;
}

export const SecurityBackupManager: React.FC<Props> = ({ token, mfaEnabled, onRefresh }) => {
  const { t } = useApp();
  const [setupData, setSetupData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [restoring, setRestoring] = useState(false);

  const startMfaSetup = async () => {
    setMsg(null);
    const res = await fetch('/api/admin/auth/mfa/setup', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) setSetupData({ secret: data.secret, qrDataUrl: data.qrDataUrl });
  };

  const confirmMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch('/api/admin/auth/mfa/confirm', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: totpCode })
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: 'err', text: data.error });
      return;
    }
    setRecoveryCodes(data.recoveryCodes);
    setSetupData(null);
    setTotpCode('');
    setMsg({ type: 'ok', text: t('تم تفعيل المصادقة الثنائية (2FA) بنجاح! احفظ رموز الاسترداد في مكان آمن.', 'Two-Factor Authentication (2FA) enabled! Save your recovery codes securely.') });
    await onRefresh();
  };

  const disableMfa = async () => {
    await fetch('/api/admin/auth/mfa/disable', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    setRecoveryCodes(null);
    setMsg({ type: 'ok', text: t('تم إيقاف المصادقة الثنائية.', 'Two-Factor Authentication disabled.') });
    await onRefresh();
  };

  const downloadExport = async (format: 'json' | 'csv') => {
    const res = await fetch(`/api/admin/backup/export?format=${format}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'csv' ? `tawaf-destinations-${new Date().toISOString().slice(0, 10)}.csv` : `tawaf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    setMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Restore failed');
      setMsg({ type: 'ok', text: t(`تمت استعادة ${data.restoredDestinations} وجهة والإعدادات بنجاح.`, `Successfully restored ${data.restoredDestinations} destinations and site settings.`) });
      await onRefresh();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-8 text-xs">
      {msg && (
        <div className={`rounded-lg px-4 py-3 font-medium ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200'}`}>
          {msg.text}
        </div>
      )}

      {/* Two-Factor Authentication (TOTP) */}
      <section className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#183D35] dark:text-[#F7F4EC] flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#C18A45]" />
              <span>{t('المصادقة الثنائية (2FA — تطبيق المصادقة TOTP)', 'Two-Factor Authentication (TOTP Authenticator App)')}</span>
            </h3>
            <p className="opacity-75">
              {mfaEnabled
                ? t('المصادقة الثنائية مفعّلة وتحمي حساب المدير الوحيد.', '2FA is currently active and protecting the administrator account.')
                : t('المصادقة الثنائية غير مفعّلة بعد. ننصح بتفعيلها عبر Google Authenticator أو Authy.', '2FA is not yet enabled. Enroll using Google Authenticator, Authy, or 1Password.')}
            </p>
          </div>

          {!mfaEnabled && !setupData && (
            <button type="button" onClick={startMfaSetup} className="rounded-lg bg-[#183D35] px-4 py-2.5 font-semibold text-white hover:bg-[#C18A45]">
              {t('إعداد المصادقة الثنائية', 'Set Up 2FA')}
            </button>
          )}
          {mfaEnabled && (
            <button type="button" onClick={disableMfa} className="rounded-lg border border-red-600/40 px-4 py-2 font-semibold text-red-600 hover:bg-red-50">
              {t('إيقاف 2FA', 'Disable 2FA')}
            </button>
          )}
        </div>

        {setupData && (
          <form onSubmit={confirmMfa} className="pt-4 border-t border-[#183D35]/10 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="flex flex-col items-center gap-3 p-4 rounded-lg bg-white dark:bg-[#0E1A17]">
              <img src={setupData.qrDataUrl} alt="2FA QR Code" className="w-44 h-44" />
              <p className="font-tabular text-[11px] select-all opacity-80">{setupData.secret}</p>
            </div>
            <div className="space-y-3">
              <p className="leading-relaxed">
                {t('١. امسح رمز QR باستخدام تطبيق المصادقة على هاتفك.\n٢. أدخل الرمز المكوّن من ٦ أرقام لتأكيد التفعيل:', '1. Scan the QR code with your authenticator app.\n2. Enter the 6-digit verification code to activate:')}
              </p>
              <input
                required
                maxLength={6}
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-44 rounded-lg border border-[#183D35]/20 dark:border-white/20 bg-white dark:bg-[#0E1A17] px-4 py-2.5 text-center font-tabular text-base tracking-widest"
              />
              <div>
                <button type="submit" className="rounded-lg bg-[#C18A45] px-5 py-2.5 font-semibold text-white">
                  {t('تأكيد وتفعيل 2FA', 'Verify & Activate 2FA')}
                </button>
              </div>
            </div>
          </form>
        )}

        {recoveryCodes && (
          <div className="rounded-lg border border-[#C18A45]/50 bg-[#C18A45]/10 p-4 space-y-2">
            <p className="font-bold text-[#183D35] dark:text-[#F7F4EC]">
              {t('رموز الاسترداد الاحتياطية (تُستخدم لمرة واحدة عند فقدان الهاتف):', 'Single-Use Recovery Codes (save offline in case you lose your authenticator):')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-tabular text-xs">
              {recoveryCodes.map((c) => <div key={c} className="rounded bg-white/80 dark:bg-[#0E1A17] px-3 py-1.5 text-center select-all">{c}</div>)}
            </div>
          </div>
        )}
      </section>

      {/* Backup & Restore */}
      <section className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#183D35] dark:text-[#F7F4EC] flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#C18A45]" />
          <span>{t('النسخ الاحتياطي والاستعادة (Backup & Restore)', 'Backup & Restore')}</span>
        </h3>
        <p className="leading-relaxed opacity-80">
          {t(
            'يشمل ملف النسخ الاحتياطي JSON جميع الوجهات، الترجمات العربية والإنجليزية، المقالات، التصنيفات، الإعدادات، والمصادر مع بيان روابط الصور. بالنسبة لملفات الصور المرفوعة (/public/uploads) أو الموثّقة (/public/images)، يتم حفظها ضمن مستودع Git أو حزمة التخزين في Supabase.',
            'JSON backups include all destinations, bilingual translations, articles, categories, settings, and image manifest metadata. Binary image files in /public/uploads and /public/images are archived separately via Git or Supabase Storage.'
          )}
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button type="button" onClick={() => downloadExport('json')} className="inline-flex items-center gap-2 rounded-lg bg-[#183D35] px-4 py-2.5 font-semibold text-white hover:bg-[#C18A45]">
            <Download className="h-4 w-4" />
            <span>{t('تصدير نسخة كاملة (JSON)', 'Export Full Backup (JSON)')}</span>
          </button>

          <button type="button" onClick={() => downloadExport('csv')} className="inline-flex items-center gap-2 rounded-lg border border-[#183D35]/20 dark:border-white/20 px-4 py-2.5 font-semibold hover:border-[#C18A45]">
            <Download className="h-4 w-4" />
            <span>{t('تصدير الوجهات (CSV)', 'Export Destinations (CSV)')}</span>
          </button>

          <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#C18A45] px-4 py-2.5 font-semibold text-[#C18A45] cursor-pointer hover:bg-[#C18A45]/10">
            <Upload className="h-4 w-4" />
            <span>{restoring ? t('جاري الاستعادة...', 'Restoring...') : t('استعادة من ملف JSON', 'Restore from JSON')}</span>
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleRestoreFile} disabled={restoring} />
          </label>
        </div>
      </section>
    </div>
  );
};
