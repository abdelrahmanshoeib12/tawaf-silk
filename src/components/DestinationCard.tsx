import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin } from 'lucide-react';
import type { Destination } from '../types';
import { useApp } from '../context/AppContext';
import { TawafEmblem } from './Logo';

interface Props {
  destination: Destination;
}

export const DestinationCard: React.FC<Props> = ({ destination }) => {
  const { lang, isFavoriteDestination, toggleFavoriteDestination, t } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const tr = destination.translations[lang] || destination.translations.ar;
  const cover = destination.images.find((i) => i.is_cover) || destination.images[0];
  const fav = isFavoriteDestination(destination.slug);

  const govName = lang === 'ar' ? destination.gov_name_ar : destination.gov_name_en;
  const catName = lang === 'ar' ? destination.cat_name_ar : destination.cat_name_en;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#183D35]/12 dark:border-white/10 bg-[#FDFBF7] dark:bg-[#142521] transition-colors hover:border-[#C18A45]/50">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8E3D5] dark:bg-[#1B302B]">
        <Link to={`/destinations/${destination.slug}`} className="block h-full w-full">
          {cover && !imgFailed ? (
            <img
              src={cover.url}
              alt={lang === 'ar' ? cover.alt_ar : cover.alt_en}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#183D35]/10 via-[#EFECE2] to-[#C18A45]/12 dark:from-[#183D35]/40 dark:via-[#142521] dark:to-[#0E1A17]">
              <TawafEmblem size={42} className="opacity-70" />
              <p className="mt-3 text-sm font-semibold text-[#183D35] dark:text-[#F7F4EC]">
                {tr?.name}
              </p>
              <p className="mt-1 text-[11px] text-[#182924]/60 dark:text-[#EDF2EF]/60">
                {t('لا تتوفر صورة موثّقة مجانية حالياً', 'Verified open-license photo unavailable')}
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => toggleFavoriteDestination(destination.slug)}
          aria-label={fav ? t('إزالة من المفضلة', 'Remove from favorites') : t('حفظ في المفضلة', 'Save to favorites')}
          className={`absolute top-3 ${lang === 'ar' ? 'left-3' : 'right-3'} inline-flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-sm transition-colors ${
            fav
              ? 'bg-[#C18A45] border-[#C18A45] text-white'
              : 'bg-[#0E1A17]/55 border-white/25 text-white hover:bg-[#183D35]'
          }`}
        >
          <Bookmark className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Zero-pill unboxed metadata with typographic separator */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#182924]/65 dark:text-[#EDF2EF]/65">
          <span className="inline-flex items-center gap-1 font-medium text-[#C18A45]">
            <MapPin className="h-3.5 w-3.5" />
            {govName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{catName}</span>
        </div>

        <h3 className="mt-2 text-lg font-bold leading-snug text-[#183D35] dark:text-[#F7F4EC] group-hover:text-[#C18A45] transition-colors">
          <Link to={`/destinations/${destination.slug}`}>{tr?.name}</Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#182924]/75 dark:text-[#EDF2EF]/75">
          {tr?.short_intro}
        </p>

        <div className="mt-auto pt-4 border-t border-[#183D35]/8 dark:border-white/8 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#182924]/65 dark:text-[#EDF2EF]/65 truncate max-w-[68%]">
            {destination.price_verified ? tr?.price_display : t('السعر غير معلن', 'Price Not Announced')}
          </span>
          <Link
            to={`/destinations/${destination.slug}`}
            className="font-semibold text-[#183D35] dark:text-[#C18A45] hover:underline whitespace-nowrap shrink-0"
          >
            {t('اعرف أكثر', 'Explore')}
          </Link>
        </div>
      </div>
    </article>
  );
};
