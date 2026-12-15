import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, CalendarCheck, ExternalLink, MapPin, Navigation, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Destination } from '../types';
import { EgyptMap } from '../components/EgyptMap';
import { ShareButtons } from '../components/ShareButtons';
import { DestinationCard } from '../components/DestinationCard';
import { SeoHead } from '../components/SeoHead';
import { TawafEmblem } from '../components/Logo';

export const DestinationDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { lang, isFavoriteDestination, toggleFavoriteDestination, t } = useApp();

  const [destination, setDestination] = useState<Destination | null>(null);
  const [related, setRelated] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    fetch(`/api/public/destinations/${encodeURIComponent(slug || '')}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const data = await res.json();
        setDestination(data.destination);
        setRelated(data.related || []);
        setLoading(false);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-6">
        <div className="h-10 w-64 rounded-lg bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
        <div className="h-80 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
        <div className="h-48 rounded-xl bg-[#EFECE2] dark:bg-[#142521] animate-pulse" />
      </div>
    );
  }

  if (notFound || !destination) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
        <h1 className="text-3xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
          {t('الوجهة غير موجودة', 'Destination Not Found')}
        </h1>
        <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
          {t('ربما تم إخفاء هذه الصفحة أو لم تعد متاحة حالياً.', 'This destination page is unavailable or has not been published.')}
        </p>
        <Link to="/destinations" className="inline-block rounded-lg bg-[#183D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4EC]">
          {t('العودة إلى الوجهات', 'Back to Destinations')}
        </Link>
      </div>
    );
  }

  const tr = destination.translations[lang] || destination.translations.ar;
  const govName = lang === 'ar' ? destination.gov_name_ar : destination.gov_name_en;
  const catName = lang === 'ar' ? destination.cat_name_ar : destination.cat_name_en;
  const fav = isFavoriteDestination(destination.slug);

  return (
    <>
      <SeoHead
        title={`${tr?.name || destination.slug} — ${govName} | ${t('طوف', 'TAWAF')}`}
        description={tr?.short_intro || ''}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'TouristAttraction',
          name: tr?.name,
          description: tr?.short_intro,
          address: {
            '@type': 'PostalAddress',
            addressRegion: govName,
            addressCountry: 'EG'
          },
          geo: destination.coordinates_verified && destination.latitude && destination.longitude
            ? {
                '@type': 'GeoCoordinates',
                latitude: destination.latitude,
                longitude: destination.longitude
              }
            : undefined
        }}
      />

      <article className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-[#182924]/65 dark:text-[#EDF2EF]/65 mb-6">
          <Link to="/" className="hover:text-[#C18A45]">{t('الرئيسية', 'Home')}</Link>
          <span>/</span>
          <Link to="/destinations" className="hover:text-[#C18A45]">{t('الوجهات', 'Destinations')}</Link>
          <span>/</span>
          <Link to={`/destinations?gov=${destination.gov_slug}`} className="hover:text-[#C18A45]">{govName}</Link>
          <span>/</span>
          <span className="text-[#183D35] dark:text-[#F7F4EC] font-medium">{tr?.name}</span>
        </nav>

        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-[#183D35]/12 dark:border-white/10 pb-8">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#C18A45]">
              <span>{govName}</span>
              <span aria-hidden="true">·</span>
              <span>{catName}</span>
              <span aria-hidden="true">·</span>
              <span>{tr?.location_label}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight text-[#183D35] dark:text-[#F7F4EC]">
              {tr?.name}
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#182924]/80 dark:text-[#EDF2EF]/80">
              {tr?.short_intro}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavoriteDestination(destination.slug)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                fav
                  ? 'bg-[#C18A45] border-[#C18A45] text-white'
                  : 'border-[#183D35]/20 dark:border-white/20 text-[#183D35] dark:text-[#F7F4EC] hover:border-[#C18A45]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
              <span>{fav ? t('محفوظة في المفضلة', 'Saved in Favorites') : t('حفظ في المفضلة', 'Save to Favorites')}</span>
            </button>
            <ShareButtons title={tr?.name || destination.slug} />
          </div>
        </header>

        {/* Authentic Photograph Gallery or Explicit Unverified Notice */}
        <section className="mt-8">
          {destination.images.length > 0 ? (
            <div className="space-y-3">
              <div className={`grid gap-4 ${destination.images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                {destination.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setLightboxUrl(img.url)}
                    className="group relative overflow-hidden rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#EFECE2] dark:bg-[#142521] aspect-[16/10] w-full text-left"
                  >
                    <img
                      src={img.url}
                      alt={lang === 'ar' ? img.alt_ar : img.alt_en}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </button>
                ))}
              </div>
              <div className="text-xs text-[#182924]/65 dark:text-[#EDF2EF]/65 space-y-1">
                {destination.images.map((img, i) => (
                  <p key={img.id}>
                    {t(`الصورة ${i + 1}:`, `Photo ${i + 1}:`)}{' '}
                    {img.author || t('مصدر موثّق', 'Verified source')}{' '}
                    {img.license ? `· ${img.license}` : ''}
                    {img.source_url && (
                      <>
                        {' · '}
                        <a href={img.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#C18A45]">
                          {t('رابط المصدر', 'Source')}
                        </a>
                      </>
                    )}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#EFECE2]/60 dark:bg-[#142521] p-10 text-center space-y-3">
              <TawafEmblem size={44} className="mx-auto opacity-75" />
              <p className="text-sm font-semibold text-[#183D35] dark:text-[#F7F4EC]">
                {t('لا تتوفر صورة موثّقة مجانية لهذا المكان حالياً', 'Verified open-license photograph is currently unavailable')}
              </p>
              <p className="max-w-lg mx-auto text-xs text-[#182924]/70 dark:text-[#EDF2EF]/70">
                {t(
                  'تلتزم منصة طوف بعدم عرض أي صور غير مطابقة للموقع الحقيقي أو مولّدة بالذكاء الاصطناعي. يمكنك معاينة الصور عبر الروابط الرسمية للمكان أدناه إن وُجدت.',
                  'TAWAF never substitutes photos from other places or AI-generated images. Check the official links below when available.'
                )}
              </p>
            </div>
          )}
        </section>

        {/* Main 2-Column Content & Facts */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Narrative & Details (2 cols) */}
          <div className="lg:col-span-2 space-y-10">
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('الخلفية التاريخية والثقافية', 'Historical & Cultural Context')}
              </h2>
              <div className="space-y-3 text-base leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85 whitespace-pre-line">
                {tr?.history_culture || t('غير متوفر حالياً.', 'Not available.')}
              </div>
            </section>

            <section className="space-y-3 pt-6 border-t border-[#183D35]/10 dark:border-white/10">
              <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('الأنشطة والتجارب المتاحة', 'Available Experiences & Activities')}
              </h2>
              {destination.experiences.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {destination.experiences.map((exp) => (
                    <Link
                      key={exp.id}
                      to={`/destinations?experience=${exp.slug}`}
                      className="rounded-lg border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] px-4 py-3 text-sm font-medium text-[#183D35] dark:text-[#F7F4EC] hover:border-[#C18A45] transition-colors"
                    >
                      {lang === 'ar' ? exp.name_ar : exp.name_en}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">
                  {t('غير موثّق بتجارب محددة بعد.', 'Specific activities not yet verified.')}
                </p>
              )}
            </section>

            <section className="space-y-3 pt-6 border-t border-[#183D35]/10 dark:border-white/10">
              <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('المرافق والخدمات والنصائح', 'Facilities & Visitor Advice')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#C18A45] mb-1">{t('المرافق والخدمات', 'Facilities & Services')}</h3>
                  <p className="text-[#182924]/80 dark:text-[#EDF2EF]/80">{tr?.facilities || t('غير متوفر', 'Not Available')}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#C18A45] mb-1">{t('نصائح للزوار', 'Visitor Advice')}</h3>
                  <p className="text-[#182924]/80 dark:text-[#EDF2EF]/80">{tr?.visitor_advice || t('غير متوفر', 'Not Available')}</p>
                </div>
              </div>
            </section>

            <section className="space-y-3 pt-6 border-t border-[#183D35]/10 dark:border-white/10">
              <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('المواصلات وطريقة الوصول', 'Transportation & Directions')}
              </h2>
              <p className="text-sm leading-relaxed text-[#182924]/85 dark:text-[#EDF2EF]/85 flex items-start gap-2">
                <Navigation className="h-4 w-4 text-[#C18A45] mt-1 shrink-0" />
                <span>{tr?.directions || t('غير متوفر حالياً', 'Not Available')}</span>
              </p>

              {destination.coordinates_verified && destination.latitude && destination.longitude && (
                <div className="pt-3">
                  <EgyptMap destinations={[destination]} heightClass="h-[320px]" singleMode />
                </div>
              )}
            </section>

            {/* Sources & Verification */}
            <section className="space-y-3 pt-6 border-t border-[#183D35]/10 dark:border-white/10">
              <h2 className="text-xl font-bold text-[#183D35] dark:text-[#F7F4EC]">
                {t('مصادر المعلومات والتحقق', 'Information Sources & Verification')}
              </h2>
              {destination.sources.length > 0 ? (
                <ul className="space-y-2 text-sm">
                  {destination.sources.map((src, i) => (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#183D35]/10 dark:border-white/10 px-4 py-2.5 bg-[#FDFBF7] dark:bg-[#142521]">
                      <a
                        href={src.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#183D35] dark:text-[#C18A45] hover:underline"
                      >
                        <span>{src.source_name}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <span className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60 tabular-nums">
                        {t(`تاريخ التحقق: ${src.verified_at}`, `Verified: ${src.verified_at}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#182924]/70 dark:text-[#EDF2EF]/70">{t('غير موثّق بمصادر خارجية بعد.', 'No external sources listed.')}</p>
              )}
            </section>
          </div>

          {/* Structured Fact Sidebar (1 col) */}
          <aside className="space-y-6">
            <div className="rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#183D35] dark:text-[#F7F4EC]">
                <ShieldCheck className="h-4.5 w-4.5 text-[#C18A45]" />
                <span>{t('بطاقة البيانات الموثّقة', 'Verified Fact Sheet')}</span>
              </div>

              <dl className="divide-y divide-[#183D35]/10 dark:divide-white/10 text-sm">
                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('المحافظة والموقع', 'Governorate & Location')}</dt>
                  <dd className="mt-1 font-medium text-[#183D35] dark:text-[#F7F4EC]">{govName} — {tr?.location_label}</dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('الإحداثيات الجغرافية', 'Geographic Coordinates')}</dt>
                  <dd className="mt-1 font-tabular text-xs text-[#183D35] dark:text-[#F7F4EC]">
                    {destination.coordinates_verified && destination.latitude && destination.longitude
                      ? `${destination.latitude.toFixed(4)}° N, ${destination.longitude.toFixed(4)}° E`
                      : t('غير متوفرة بدقة', 'Not Verified')}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('أفضل موسم للزيارة', 'Best Visiting Season')}</dt>
                  <dd className="mt-1 font-medium">{tr?.best_season || t('غير معلن', 'Not Verified')}</dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('الأسعار والتكاليف', 'Pricing')}</dt>
                  <dd className="mt-1 font-semibold text-[#C18A45]">
                    {destination.price_verified ? tr?.price_display : t('السعر غير معلن — يتأكد من المكان', 'Price Not Announced')}
                  </dd>
                  {tr?.price_details && tr.price_details.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-[#182924]/75 dark:text-[#EDF2EF]/75">
                      {tr.price_details.map((p, idx) => (
                        <li key={idx}>{p.label}: {p.value}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('ساعات العمل', 'Opening Hours')}</dt>
                  <dd className="mt-1 text-xs">{tr?.opening_hours || t('غير معلن — يتأكد من المكان', 'Not Available')}</dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('الروابط الرسمية', 'Official Links')}</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {destination.official_website || destination.facebook_url || destination.instagram_url ? (
                      <>
                        {destination.official_website && (
                          <a href={destination.official_website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:border-[#C18A45]">
                            <span>{t('الموقع الرسمي', 'Website')}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {destination.facebook_url && (
                          <a href={destination.facebook_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:border-[#C18A45]">
                            <span>Facebook</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {destination.instagram_url && (
                          <a href={destination.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:border-[#C18A45]">
                            <span>Instagram</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('غير متوفر', 'Not Available')}</span>
                    )}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs text-[#182924]/60 dark:text-[#EDF2EF]/60">{t('تاريخ آخر مراجعة وتحقق', 'Last Verification Date')}</dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-tabular text-xs font-medium">
                    <CalendarCheck className="h-3.5 w-3.5 text-[#C18A45]" />
                    <span>{destination.last_verified_at || t('غير محدد', 'Not Verified')}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Related Destinations */}
        {related.length > 0 && (
          <section className="mt-16 pt-10 border-t border-[#183D35]/12 dark:border-white/10">
            <h2 className="text-2xl font-bold text-[#183D35] dark:text-[#F7F4EC] mb-6">
              {t('وجهات ذات صلة', 'Related Rural Destinations')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {related.map((r) => (
                <DestinationCard key={r.id} destination={r} />
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Photo Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label={t('إغلاق الصورة', 'Close lightbox')}
            className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxUrl}
            alt={tr?.name || ''}
            className="max-h-[90vh] max-w-[95vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
