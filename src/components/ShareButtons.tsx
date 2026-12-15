import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ShareProps {
  title: string;
  url?: string;
}

export const ShareButtons: React.FC<ShareProps> = ({ title, url }) => {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);

  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${title} — ${shareUrl}`);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#182924]/70 dark:text-[#EDF2EF]/70">
        <Share2 className="h-3.5 w-3.5" />
        {t('مشاركة:', 'Share:')}
      </span>
      <a
        href={`https://wa.me/?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-[#183D35] dark:text-[#EDF2EF] hover:border-[#C18A45] transition-colors"
      >
        {t('واتساب', 'WhatsApp')}
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-[#183D35] dark:text-[#EDF2EF] hover:border-[#C18A45] transition-colors"
      >
        {t('فيسبوك', 'Facebook')}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#183D35]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-[#183D35] dark:text-[#EDF2EF] hover:border-[#C18A45] transition-colors"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? t('تم النسخ', 'Copied') : t('نسخ الرابط', 'Copy Link')}</span>
      </button>
    </div>
  );
};
