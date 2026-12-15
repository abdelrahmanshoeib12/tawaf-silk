import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { TawafEmblem } from './Logo';

const INTRO_SESSION_KEY = 'tawaf_intro_seen_v1';
const SIGNATURE_TEXT = 'By Abdelrahman Shoaib';

export const IntroScreen: React.FC = () => {
  const { bootstrap, lang } = useApp();
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
      if (sessionStorage.getItem(INTRO_SESSION_KEY)) return false;
      return true;
    } catch {
      return false;
    }
  });
  const [typedLength, setTypedLength] = useState(0);
  const [showLogo, setShowLogo] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  const dismiss = () => {
    try { sessionStorage.setItem(INTRO_SESSION_KEY, '1'); } catch {}
    setFadingOut(true);
    setTimeout(() => setVisible(false), 380);
  };

  useEffect(() => {
    if (!visible) return;
    try { sessionStorage.setItem(INTRO_SESSION_KEY, '1'); } catch {}

    const typeInterval = setInterval(() => {
      setTypedLength((prev) => {
        if (prev >= SIGNATURE_TEXT.length) {
          clearInterval(typeInterval);
          return prev;
        }
        return prev + 1;
      });
    }, 52);

    const logoTimer = setTimeout(() => setShowLogo(true), 1250);
    const fadeTimer = setTimeout(() => setFadingOut(true), 2450);
    const removeTimer = setTimeout(() => setVisible(false), 2850);

    return () => {
      clearInterval(typeInterval);
      clearTimeout(logoTimer);
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const heroImage = bootstrap?.settings?.hero?.image_url || '/images/destinations/hero-countryside-1.jpg';
  const brandName = lang === 'ar'
    ? (bootstrap?.settings?.brand?.name_ar || 'طوف')
    : (bootstrap?.settings?.brand?.name_en || 'TAWAF');

  return (
    <div
      role="dialog"
      aria-label={lang === 'ar' ? 'شاشة المقدمة' : 'Introduction screen'}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#183D35] transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src={heroImage}
        alt={lang === 'ar' ? 'الريف المصري' : 'Egyptian countryside'}
        className="absolute inset-0 h-full w-full object-cover scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0E1A17]/90 via-[#183D35]/70 to-[#0E1A17]/75" />

      <div className="relative z-10 flex flex-col items-center px-6 text-center text-[#F7F4EC]">
        <p
          dir="ltr"
          className="font-display-editorial text-xl sm:text-2xl tracking-wider text-[#F7F4EC]/95 min-h-[2rem]"
        >
          {SIGNATURE_TEXT.slice(0, typedLength)}
          <span className="inline-block w-[2px] h-5 bg-[#C18A45] ml-1 align-middle animate-pulse" />
        </p>

        <div
          className={`mt-8 flex flex-col items-center transition-all duration-500 ${
            showLogo ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <TawafEmblem size={64} light />
          <span className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#F7F4EC]">
            {brandName}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="absolute bottom-8 z-20 px-4 py-2 text-xs font-medium text-[#F7F4EC]/90 border border-[#F7F4EC]/30 rounded-lg bg-[#0E1A17]/40 hover:bg-[#0E1A17]/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#C18A45]"
      >
        {lang === 'ar' ? 'تخطي المقدمة' : 'Skip Intro'}
      </button>
    </div>
  );
};
