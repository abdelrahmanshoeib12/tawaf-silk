import React, { useCallback, useEffect, useState } from 'react';
import { Bell, FileText, Globe, Lock, LogOut, MapPin, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DestinationsManager } from '../components/admin/DestinationsManager';
import { ArticlesManager } from '../components/admin/ArticlesManager';
import { MonitoringManager } from '../components/admin/MonitoringManager';
import { SettingsManager } from '../components/admin/SettingsManager';
import { SecurityBackupManager } from '../components/admin/SecurityBackupManager';
import { TawafEmblem } from '../components/Logo';

type AdminTab = 'overview' | 'destinations' | 'articles' | 'monitoring' | 'settings' | 'security';

export const AdminPage: React.FC = () => {
  const { lang, toggleLang, theme, toggleTheme, t } = useApp();

  // Bearer token held strictly in JS memory (never localStorage / sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{ needsSetup: boolean; envConfigured: boolean } | null>(null);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [loginForm, setLoginForm] = useState({ email: '', password: '', displayName: 'Abdelrahman Shoaib' });
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Prevent search engines from indexing /admin
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    document.title = t('لوحة تحكم طوف | الإدارة', 'TAWAF Admin Dashboard');
    return () => {
      meta.remove();
    };
  }, [t]);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d) => setAuthStatus({ needsSetup: Boolean(d.needsSetup), envConfigured: Boolean(d.envConfigured) }))
      .catch(() => setAuthStatus({ needsSetup: false, envConfigured: false }));
  }, []);

  const fetchOverview = useCallback(async (activeToken?: string) => {
    const tk = activeToken || token;
    if (!tk) return;
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'Authorization': `Bearer ${tk}` }
      });
      if (res.status === 401) {
        setToken(null);
        setOverview(null);
        return;
      }
      const data = await res.json();
      setOverview(data);
    } finally {
      setLoadingOverview(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchOverview(token);
  }, [token, fetchOverview]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Setup failed');
      setToken(data.token);
      setAuthStatus({ needsSetup: false, envConfigured: false });
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginForm.email, password: loginForm.password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      if (data.mfaRequired) {
        setPendingToken(data.pendingToken);
      } else {
        setToken(data.token);
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/verify-mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingToken, code: mfaCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      setPendingToken(null);
      setMfaCode('');
      setToken(data.token);
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setPendingToken(null);
    setOverview(null);
    setLoginForm((prev) => ({ ...prev, password: '' }));
  };

  // --- Unauthenticated Gate (First-Run Claim / Login / MFA Challenge) ---
  if (!token) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-xl border border-[#183D35]/15 dark:border-white/12 bg-[#FDFBF7] dark:bg-[#142521] p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TawafEmblem size={34} />
              <div>
                <h1 className="text-lg font-bold text-[#183D35] dark:text-[#F7F4EC]">
                  {t('إدارة منصة طوف', 'TAWAF Administration')}
                </h1>
                <p className="text-[11px] opacity-65">{t('دخول المدير الوحيد فقط', 'Single Administrator Access Only')}</p>
              </div>
            </div>
            <button type="button" onClick={toggleLang} className="text-xs font-semibold text-[#C18A45] hover:underline">
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
          </div>

          {authError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-xs font-medium">
              {authError}
            </div>
          )}

          {authStatus === null ? (
            <div className="h-32 rounded-lg bg-[#EFECE2] dark:bg-[#0E1A17] animate-pulse" />
          ) : pendingToken ? (
            <form onSubmit={handleMfaVerify} className="space-y-4 text-xs">
              <p className="leading-relaxed opacity-85">
                {t('أدخل رمز المصادقة الثنائية المكوّن من ٦ أرقام من تطبيق المصادقة، أو أحد رموز الاسترداد الاحتياطية.', 'Enter the 6-digit code from your authenticator app or a single-use recovery code.')}
              </p>
              <input
                required
                autoFocus
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="w-full rounded-lg border border-[#183D35]/20 dark:border-white/20 bg-white dark:bg-[#0E1A17] px-4 py-3 text-center font-tabular text-lg tracking-widest"
              />
              <button type="submit" disabled={authBusy} className="w-full rounded-lg bg-[#183D35] py-3 font-semibold text-[#F7F4EC] hover:bg-[#C18A45]">
                {authBusy ? t('جاري التحقق...', 'Verifying...') : t('تأكيد الدخول', 'Verify & Sign In')}
              </button>
            </form>
          ) : authStatus.needsSetup ? (
            <form onSubmit={handleClaim} className="space-y-4 text-xs">
              <div className="rounded-lg bg-[#C18A45]/12 border border-[#C18A45]/30 p-3 leading-relaxed">
                {t(
                  'الإعداد الأولي للمدير: لم يتم تعيين حساب المدير بعد. أنشئ كلمة المرور الخاصة بك الآن لتأمين لوحة التحكم.',
                  'First-run setup: No administrator password has been claimed yet. Create your administrator credentials to lock access.'
                )}
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('البريد الإلكتروني للمدير', 'Administrator Email')}</label>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('كلمة مرور قوية (١٠ أحرف على الأقل)', 'Strong Password (min 10 characters)')}</label>
                <input
                  required
                  type="password"
                  minLength={10}
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2.5"
                />
              </div>
              <button type="submit" disabled={authBusy} className="w-full rounded-lg bg-[#183D35] py-3 font-semibold text-[#F7F4EC] hover:bg-[#C18A45]">
                {authBusy ? t('جاري التفعيل...', 'Creating...') : t('إنشاء وتأمين حساب المدير', 'Claim Administrator Account')}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('البريد الإلكتروني', 'Email')}</label>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('كلمة المرور', 'Password')}</label>
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full rounded-lg border border-[#183D35]/15 dark:border-white/15 bg-white dark:bg-[#0E1A17] px-3 py-2.5"
                />
              </div>
              <button type="submit" disabled={authBusy} className="w-full rounded-lg bg-[#183D35] py-3 font-semibold text-[#F7F4EC] hover:bg-[#C18A45]">
                {authBusy ? t('جاري تسجيل الدخول...', 'Signing In...') : t('تسجيل الدخول', 'Sign In')}
              </button>
              <p className="text-[11px] opacity-60 leading-relaxed">
                {t(
                  'محمي بمعدل محاولات محدود (Rate Limiting). لاستعادة كلمة المرور على الخادم، حدّث متغير ADMIN_PASSWORD في إعدادات البيئة.',
                  'Protected by login rate limiting. Server password recovery is available via ADMIN_PASSWORD environment override.'
                )}
              </p>
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingSuggestions = (overview?.suggestedUpdates || []).filter((s: any) => s.status === 'pending').length;
  const activeNotifs = (overview?.notifications || []).filter((n: any) => !n.is_dismissed).length;
  const uncoveredGovs = (overview?.governorates || []).filter((g: any) => (g.published_count || 0) === 0);

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t('نظرة عامة والفجوات', 'Overview & Gaps'), icon: <Shield className="h-4 w-4" /> },
    { id: 'destinations', label: t('الوجهات والصور', 'Destinations'), icon: <MapPin className="h-4 w-4" /> },
    { id: 'articles', label: t('المقالات', 'Articles'), icon: <FileText className="h-4 w-4" /> },
    { id: 'monitoring', label: t(`المراقبة والتنبيهات (${pendingSuggestions})`, `Monitoring (${pendingSuggestions})`), icon: <Bell className="h-4 w-4" /> },
    { id: 'settings', label: t('الإعدادات والإطلاق', 'Settings & Launch'), icon: <Globe className="h-4 w-4" /> },
    { id: 'security', label: t('الأمان والنسخ الاحتياطي', '2FA & Backup'), icon: <Lock className="h-4 w-4" /> }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      {/* Admin Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#183D35]/12 dark:border-white/10 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#C18A45]">
            {overview?.settings?.release_mode === 'official' ? t('وضع الإطلاق الرسمي', 'Official Launch Mode') : t('وضع النسخة التجريبية (Public Beta)', 'Public Beta Mode')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
            {t('لوحة تحكم طوف', 'TAWAF Admin Dashboard')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={toggleTheme} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-2 font-medium">
            {theme === 'dark' ? t('الوضع الفاتح', 'Light') : t('الوضع الداكن', 'Dark')}
          </button>
          <button type="button" onClick={toggleLang} className="rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-2 font-medium">
            {lang === 'ar' ? 'EN' : 'عربي'}
          </button>
          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-lg bg-[#183D35] px-3.5 py-2 font-semibold text-[#F7F4EC] hover:bg-red-700 transition-colors">
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('تسجيل الخروج', 'Logout')}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#183D35]/10 dark:border-white/10 pb-3">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === tb.id
                ? 'bg-[#183D35] text-[#F7F4EC]'
                : 'border border-[#183D35]/12 dark:border-white/12 hover:border-[#C18A45]'
            }`}
          >
            {tb.icon}
            <span>{tb.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {loadingOverview || !overview ? (
        <div className="h-64 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
      ) : tab === 'overview' ? (
        <div className="space-y-8 text-xs">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
              <p className="opacity-65">{t('الوجهات المنشورة', 'Published Destinations')}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[#183D35] dark:text-[#F7F4EC]">
                {overview.destinations.filter((d: any) => d.status === 'published').length}
              </p>
            </div>
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
              <p className="opacity-65">{t('المقالات المنشورة', 'Published Articles')}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[#183D35] dark:text-[#F7F4EC]">
                {overview.articles.filter((a: any) => a.status === 'published').length}
              </p>
            </div>
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
              <p className="opacity-65">{t('تحديثات تنتظر الاعتماد', 'Pending Review Tasks')}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[#C18A45]">{pendingSuggestions}</p>
            </div>
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-5">
              <p className="opacity-65">{t('إشعارات نشطة', 'Active Notifications')}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[#183D35] dark:text-[#F7F4EC]">{activeNotifs}</p>
            </div>
          </div>

          {/* 27-Governorate Content Gap Report */}
          <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('تقرير تغطية المحافظات السبع والعشرين (Content Gap Report)', '27-Governorate Coverage & Content Gaps')}
              </h2>
              <p className="mt-1 opacity-75">
                {t(
                  `تمت تغطية ${27 - uncoveredGovs.length} محافظة بوجهات موثّقة، وهناك ${uncoveredGovs.length} محافظة تحتاج إلى بحث وتحقق من مصادرها قبل النشر.`,
                  `${27 - uncoveredGovs.length} governorates have published verified destinations; ${uncoveredGovs.length} governorates remain open for source verification.`
                )}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {overview.governorates.map((g: any) => (
                <div
                  key={g.id}
                  className={`rounded-lg border p-2.5 flex items-center justify-between ${
                    g.published_count > 0
                      ? 'border-[#183D35]/20 bg-[#183D35]/5 dark:bg-[#183D35]/30'
                      : 'border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20'
                  }`}
                >
                  <span className="font-medium truncate">{lang === 'ar' ? g.name_ar : g.name_en}</span>
                  <span className="font-tabular font-bold ms-2">{g.published_count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : tab === 'destinations' ? (
        <DestinationsManager
          token={token}
          destinations={overview.destinations}
          governorates={overview.governorates}
          categories={overview.categories}
          experiences={overview.experiences}
          onRefresh={() => fetchOverview(token)}
        />
      ) : tab === 'articles' ? (
        <ArticlesManager
          token={token}
          articles={overview.articles}
          categories={overview.articleCategories}
          onRefresh={() => fetchOverview(token)}
        />
      ) : tab === 'monitoring' ? (
        <MonitoringManager
          token={token}
          destinations={overview.destinations}
          notifications={overview.notifications}
          suggestedUpdates={overview.suggestedUpdates}
          monitoringResults={overview.monitoringResults}
          priceHistory={overview.priceHistory}
          emailProviderConfigured={overview.emailProviderConfigured}
          onRefresh={() => fetchOverview(token)}
        />
      ) : tab === 'settings' ? (
        <SettingsManager
          token={token}
          settings={overview.settings}
          onRefresh={() => fetchOverview(token)}
        />
      ) : (
        <SecurityBackupManager
          token={token}
          mfaEnabled={overview.mfaEnabled}
          onRefresh={() => fetchOverview(token)}
        />
      )}
    </div>
  );
};
