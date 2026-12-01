import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Languages,
  MapPin,
  MessageSquareText,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LEDGER_DATA } from '../data/ledgerData';
import { useMyLga } from '../hooks/useMyLga';
import { haptics } from '../utils/haptics';

interface PurposeModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
}

export const PURPOSE_SEEN_KEY = 'kudinkatsina-purpose-seen-v2';

export const PurposeModal: React.FC<PurposeModalProps> = ({ open, onClose, onNavigateTab }) => {
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const { lga: myLga, setMyLga } = useMyLga();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dontShowAgain]);

  if (!open) return null;

  const k = LEDGER_DATA.summary_kpis;

  const persistPreference = () => {
    try {
      if (dontShowAgain) {
        localStorage.setItem(PURPOSE_SEEN_KEY, '1');
      } else {
        localStorage.removeItem(PURPOSE_SEEN_KEY);
      }
    } catch {
      // Ignore storage failures in private browsing
    }
  };

  const handleDismiss = () => {
    haptics.success();
    persistPreference();
    onClose();
  };

  const handleJump = (tab: string) => {
    haptics.select();
    persistPreference();
    onClose();
    onNavigateTab(tab);
  };

  const isHa = lang === 'ha';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="purpose-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3.5 backdrop-blur-md sm:p-6"
      onClick={handleDismiss}
    >
      <div
        className="animate-tab-in relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-300/60 bg-white shadow-2xl shadow-black/60 dark:border-emerald-500/35 dark:bg-[#111318]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Luminous Nigerian Flag Accent Bar */}
        <div className="naija-flag-ribbon h-1.5 w-full shrink-0" />

        {/* Subtle Ambient Glow */}
        <div className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl dark:bg-white/[0.03]" />

        {/* Modal Header */}
        <div className="relative flex items-start justify-between gap-3 border-b border-emerald-200/80 px-5 pt-5 pb-4 sm:px-6 dark:border-white/[0.09]">
          <div className="space-y-1.5">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                <Eye className="h-3 w-3" />
                {isHa ? 'Manufar Wannan Dandali' : 'Why KudinKatsina Exists'}
              </span>
              <span className="font-mono-num rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                ₦1.25T Verified State Exp · ₦2.09T Inflows · 34 LGAs
              </span>
            </div>

            <h2
              id="purpose-modal-title"
              className="font-editorial text-xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-2xl dark:text-white"
            >
              {isHa
                ? "Samar da Kashe Kuɗi Mai Ma'ana, Amana da Bayyana Gaskiya — Cike Gibin Bayanan Al'umma"
                : 'Making Public Spending Sensible, Responsible & Transparent — Filling the Open-Data Gap'}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setLang((prev) => (prev === 'en' ? 'ha' : 'en'));
              }}
              className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#006b3f] hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#181c26] dark:text-emerald-300"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isHa ? 'English' : 'Hausa'}</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close mission statement popup"
              className="touch-press rounded-xl border border-emerald-200 bg-white p-1.5 text-slate-500 hover:border-[#008751] hover:text-slate-900 dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Albert Einstein Civic Action Quote */}
          <figure className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/50 p-3.5 sm:p-4 dark:border-amber-500/25 dark:from-amber-950/25 dark:via-[#151821] dark:to-emerald-950/20">
            <blockquote className="font-editorial text-[13px] leading-relaxed font-semibold text-slate-900 italic sm:text-[14.5px] dark:text-amber-50">
              “The world is a dangerous place to live; not because of the people who are evil, but because of the people who don&apos;t do anything about it.”
            </blockquote>
            <figcaption className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
              <span>— Albert Einstein</span>
              <span className="font-normal text-slate-500 dark:text-slate-400">
                {isHa ? 'Kira Ga Ɗaukar Mataki' : 'On Civic Responsibility'}
              </span>
            </figcaption>
          </figure>

          <p className="text-xs leading-relaxed text-slate-700 sm:text-[13.5px] dark:text-slate-200">
            {isHa ? (
              <>
                Tsakanin Mayu 2023 da Q3 2026, <strong className="text-slate-950 dark:text-white">Tiriliyan ₦2.09</strong> na kuɗin shiga (inflows, ba tare da maimaita Opening Balances ba — ₦1.79T tabbatattu + ₦303.4B na ɓangare) sun shiga Jihar Katsina da ƙananan hukumomi 34, yayin da takardun BPR suka tabbatar da <strong className="text-slate-950 dark:text-white">Tiriliyan ₦1.25</strong> na kashe kuɗin Jiha kai-tsaye a FY2024–Q3 2026 (<strong className="text-slate-950 dark:text-white">₦1.32T</strong> bayan rantsuwa; 0/34 na ƙananan hukumomi sun wallafa BPR). BudgIT SFTL ta sanya Katsina a matsayi na <strong className="text-amber-700 dark:text-amber-300">{k.budgit_sftl_rank}</strong> da maki <strong className="text-amber-700 dark:text-amber-300">{k.budgit_eprocurement_score}</strong> kan e-Procurement (SRC-02). <strong className="text-[#006b3f] dark:text-emerald-300">KudinKatsina</strong> tana tattara takardun BPR na asali, FAAC, da binciken farashin kasuwa a wuri guda don tallafa wa gaskiya da amana.
              </>
            ) : (
              <>
                Between May 2023 and Q3 2026, <strong className="text-slate-950 dark:text-white">₦2.09 Trillion</strong> in de-duplicated public inflows (₦1.79T strictly verified + ₦303.4B partial residuals; excluding Opening Balances) entered Katsina State and its 34 LGAs, while primary statutory BPR PDFs verify <strong className="text-slate-950 dark:text-white">₦1.25 Trillion</strong> in actual State cash expenditure across FY24–Q3 2026 (<strong>₦1.32T</strong> post-inauguration; 0/34 LGAs publish spending BPRs). BudgIT SFTL Q2 2026 ranks Katsina <strong className="text-amber-700 dark:text-amber-300">{k.budgit_sftl_rank}</strong> with <strong className="text-amber-700 dark:text-amber-300">{k.budgit_eprocurement_score}</strong> on e-Procurement (SRC-02).{' '}
                <strong className="text-[#006b3f] dark:text-emerald-300">KudinKatsina</strong> compiles primary BPR PDFs, federal FAAC tables, and sourced market cost benchmarks so citizens can audit every figure transparently.
              </>
            )}
          </p>

          {/* Interactive LGA Quick-Check Strip in Welcome Modal */}
          <div className="rounded-2xl border-2 border-[#008751]/30 bg-emerald-50/80 p-3.5 sm:p-4 dark:border-white/10 dark:bg-[#161a23]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#008751] dark:text-emerald-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {isHa ? "Zaɓi Ƙaramar Hukumarka Don Duba Kuɗinta:" : "Check Your Local Council's Federal Allocation:"}
                </span>
              </div>
              <select
                value={myLga.name}
                onChange={(e) => {
                  haptics.select();
                  setMyLga(e.target.value);
                }}
                className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#008751] focus:outline-none dark:border-white/15 dark:bg-[#111318] dark:text-white"
              >
                {[...LEDGER_DATA.lgas]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name} LGA ({l.zone} · ₦{l.cum_38m_net_bn.toFixed(2)}B)
                    </option>
                  ))}
              </select>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/60 pt-2 text-xs dark:border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span>{isHa ? "An tura wa " : "Abuja sent "}<strong>{myLga.name}</strong></span>
                <span className="font-mono-num font-extrabold text-[#006b3f] dark:text-emerald-300">
                  ₦{myLga.cum_38m_net_bn.toFixed(2)} Billion
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  ({myLga.wards} {isHa ? "gundumomi" : "wards"} · ~₦{myLga.avg_monthly_25_26_m}M/mo)
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleJump('simple')}
                className="touch-press inline-flex items-center gap-1 rounded-lg bg-[#008751] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-[#006b3f]"
              >
                <span>{isHa ? 'Duba Ayyukan ' + myLga.name : 'View ' + myLga.name + ' Projects'}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* 3 Civic Mission Pillars */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200/90 bg-[#f6fbf8] p-3.5 dark:border-white/[0.09] dark:bg-[#181c26]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#006b3f] dark:text-emerald-300">
                <Scale className="h-4 w-4 shrink-0" />
                <span>{isHa ? "Kashe Kuɗi Mai Ma'ana" : 'Sensible Spending'}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-200">
                {isHa
                  ? 'Kwatanta kuɗin tafiye-tafiye na watanni 33 (₦6.86B) da abinci/liyaafa (₦6.66B) da FY25 Overhead (₦38.37B) da bukatun makarantu, asibitoci, ruwan sha da tsaro.'
                  : 'Benchmark 33-month Governor travel (₦6.86B), catering (₦6.66B) & FY25 overheads (₦38.37B) directly against classrooms, PHCs, RUWASSA water (₦1.52B) & security.'}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/8 p-3.5 dark:border-amber-400/25 dark:bg-amber-500/10">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{isHa ? 'Amana da Riƙon Amana' : 'Responsible Audit'}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700 dark:text-amber-100/80">
                {isHa
                  ? `Bibiyar ₦555.66B na FAAC na ƙananan hukumomi 34 (0/34 BPR), ₦143.97B bambancin Closing→Opening, da ₦${k.cost_discrepancy_total_bn.toFixed(2)}B bambancin farashi kan ayyuka ${k.cost_discrepancy_projects_count}.`
                  : `Track ₦555.66B Net LGA FAAC (0/34 BPRs), ₦143.97B closing-to-opening carryover variance, ${k.open_questions_count} open questions, and ₦${k.cost_discrepancy_total_bn.toFixed(2)}B in quantified project cost discrepancies.`}
              </p>
            </div>

            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/8 p-3.5 dark:border-sky-400/25 dark:bg-sky-500/10">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-800 dark:text-sky-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{isHa ? 'Hujjoji 100% a Fili' : '100% Direct Primary Sources'}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700 dark:text-sky-100/80">
                {isHa
                  ? `Babu ƙage: kowace lamba tana da tushe kai-tsaye (${k.total_sources} SRC PDFs/URLs), rahotannin BPR, FAAC, DMO, BudgIT, da tsarin tabbatar da hujja mai mataki 5.`
                  : `Zero fabricated claims: every figure links directly to ${k.total_sources} verified primary PDFs & canonical URLs (BPRs, FAAC, DMO, BudgIT, NBS) with 5-tier evidence grading.`}
              </p>
            </div>
          </div>

          {/* Integrity & Court-Protective OSINT Legal Disclaimer Callout */}
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-700 dark:bg-emerald-500/12 dark:text-slate-200">
            <strong className="text-[#006b3f] dark:text-emerald-300">
              {isHa
                ? 'Kariyar Shari’a, Tushen OSINT da Haƙƙin Martani (FOI Act 2011):'
                : 'OSINT Legal Disclaimer, Independent Sources & Right of Reply (FOI Act 2011):'}
            </strong>{' '}
            {isHa
              ? "Dukkan bayanan da ke wannan dandali an tattara su ne ta hanyar OSINT daga shafukan gwamnati na jama’a da ƙungiyoyi masu zaman kansu (BudgIT, OpenStates, Nigeria Open Data, SolaceBase, WikkiTimes, DMO, NBS). Ba mu da ikon tabbatar da sahihancin takardun cikin gida na waɗannan tushe — muna dogaro ne da su da kyakkyawar niyya ba tare da zargin kowa da sata ko laifi ba. Da zarar an wallafa sahihan takardu (BOQ, rasitai), za a sabunta dandali cikin awa 48."
              : 'All data on KudinKatsina is gathered strictly via Open-Source Intelligence (OSINT) from public official portals and independent civic/journalism platforms (BudgIT, OpenStates, Nigeria Open Data, OurNigeria, SolaceBase, WikkiTimes, DMO, NBS). KudinKatsina cannot independently authenticate internal non-public records behind cited sources and makes zero allegations of fraud, theft, or corruption. Flagged questions (?) are good-faith public-interest inquiries under Sec. 39 CFRN & FOI Act 2011, with a guaranteed 48-hour Right of Reply.'}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-3 border-t border-emerald-200/80 bg-[#f7fbf8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-white/[0.09] dark:bg-[#0c0e13]">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[11.5px] font-medium text-slate-600 select-none dark:text-slate-400">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="h-4 w-4 rounded border-emerald-400 accent-[#008751]"
            />
            <span>{isHa ? 'Kar a sake nunawa da kanta' : "Don't show automatically again"}</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleJump('chat')}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-[#006b3f] hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#181c26] dark:text-emerald-300"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>{isHa ? 'Tambayi AI (Hausa)' : 'Ask AI (HA/EN)'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleJump('transparency')}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#008751] dark:border-white/[0.09] dark:bg-[#181c26] dark:text-slate-300"
            >
              <span>{isHa ? 'Binciken TSA' : 'TSA Audit'}</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl bg-[#008751] px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/35 hover:bg-[#006b3f] dark:bg-gradient-to-r dark:from-[#00a862] dark:to-[#007a47]"
            >
              <span>{isHa ? 'Shiga Dandali' : 'Follow the Money'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
