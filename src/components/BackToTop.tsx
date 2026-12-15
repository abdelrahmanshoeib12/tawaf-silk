import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const BackToTop: React.FC = () => {
  const { t, lang } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={t('العودة للأعلى', 'Back to top')}
      className={`fixed bottom-6 ${lang === 'ar' ? 'left-6' : 'right-6'} z-30 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#183D35] text-[#F7F4EC] shadow-lg hover:bg-[#C18A45] transition-colors focus-visible:outline-2 focus-visible:outline-[#C18A45]`}
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
};
