import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Languages } from 'lucide-react';
import { haptics } from '../utils/haptics';

interface HadithOpeningModalProps {
  open: boolean;
  onContinue: () => void;
}

export const HADITH_SEEN_SESSION_KEY = 'kudinkatsina-hadith-seen-session-v1';

export const HadithOpeningModal: React.FC<HadithOpeningModalProps> = ({ open, onContinue }) => {
  const [lang, setLang] = useState<'en' | 'ha'>('en');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const isHa = lang === 'ha';

  const handleContinue = () => {
    haptics.success();
    try {
      sessionStorage.setItem(HADITH_SEEN_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    onContinue();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hadith-opening-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#03120d]/92 p-3.5 backdrop-blur-xl sm:p-6"
    >
      <div className="animate-tab-in relative w-full max-w-xl overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#06241b] via-[#041b14] to-[#03130e] text-white shadow-[0_24px_80px_-12px_rgba(0,0,0,0.85)]">
        {/* Top Luminous Gold & Emerald Heritage Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#b45309] via-amber-300 to-[#008751]" />

        {/* Subtle Islamic/Sahel 8-Point Geometric Star Watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -top-14 -right-14 h-56 w-56 text-amber-300/[0.07]"
          fill="currentColor"
        >
          <polygon points="100,10 124,76 190,100 124,124 100,190 76,124 10,100 76,76" />
          <polygon
            points="100,10 124,76 190,100 124,124 100,190 76,124 10,100 76,76"
            transform="rotate(45 100 100)"
          />
        </svg>

        {/* Soft Ambient Glow */}
        <div className="pointer-events-none absolute -bottom-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative px-5 pt-6 pb-6 sm:px-9 sm:pt-8 sm:pb-8">
          {/* Top Bar: Badge + Language Toggle */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/12 px-3 py-1 text-[10.5px] font-bold tracking-wider text-amber-200 uppercase">
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              <span>{isHa ? 'Hadisin Manzon Allah (ﷺ)' : 'Prophetic Guidance · Hadith'}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((prev) => (prev === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-white/15"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isHa ? 'English' : 'Hausa'}</span>
            </button>
          </div>

          {/* Decorative Arch Divider */}
          <div className="my-5 flex items-center justify-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-400/45" />
            <span className="font-editorial text-lg font-bold text-amber-300">ﷺ</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-400/45" />
          </div>

          {/* Noble Hadith Quotation */}
          <blockquote
            id="hadith-opening-title"
            className="font-editorial text-center text-lg leading-relaxed font-semibold text-white sm:text-[22px] sm:leading-[1.55]"
          >
            {isHa ? (
              <>
                “Duk wanda ya ga abin ƙi a cikinku, to ya canza shi da hannunsa; idan bai iya ba, to da harshensa; idan bai iya ba, to da zuciyarsa — kuma wannan shi ne mafi raunin imani.”
              </>
            ) : (
              <>
                “Whoever among you sees an evil, let him change it with his hand; and if he is not able to do so, then with his tongue; and if he is not able to do so, then with his heart — and that is the weakest of faith.”
              </>
            )}
          </blockquote>

          {/* Attribution */}
          <div className="mt-5 text-center">
            <div className="text-xs font-extrabold tracking-wide text-amber-300 sm:text-sm">
              {isHa ? '— Annabi Muhammad (ﷺ)' : '— Prophet Muhammad (ﷺ)'}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-emerald-200/75">
              {isHa ? 'Sahih Muslim 49 · Riwayar Abu Sa’id al-Khudri (RA)' : 'Sahih Muslim 49 · Narrated by Abu Sa‘id al-Khudri (RA)'}
            </div>
          </div>

          {/* Calm Civic Reflection */}
          <p className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center text-[11.5px] leading-relaxed text-emerald-100/85 sm:text-xs">
            {isHa
              ? 'KudinKatsina dandali ne na zaman lafiya don bayyana gaskiya, adalci, da riƙon amana kan kuɗin al’ummar Jihar Katsina.'
              : 'KudinKatsina stands on peaceful truth, verified public records, and civic courage for the people of Katsina State.'}
          </p>

          {/* Primary Continue Button */}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={handleContinue}
              className="touch-press inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#008751] via-emerald-600 to-amber-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/50 transition hover:brightness-110 sm:w-auto sm:min-w-[240px]"
            >
              <span>{isHa ? 'Ci Gaba Zuwa KudinKatsina' : 'Continue to KudinKatsina'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
