import React, { useEffect, useState } from 'react';
import {
  FileCheck2,
  Languages,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { haptics } from '../utils/haptics';

interface LegalProtectionBannerProps {
  variant?: 'footer' | 'compact' | 'full' | 'link';
  contextNote?: string;
}

interface Pillar {
  titleEn: string;
  titleHa: string;
  bodyEn: string;
  bodyHa: string;
}

const LEGAL_PILLARS: Pillar[] = [
  {
    titleEn: '1. Strictly Open-Source Intelligence (OSINT) & Independent Platform Ecosystem',
    titleHa: '1. Bayanan Buɗaɗɗen Tushe (OSINT) da Ƙungiyoyi Masu Zaman Kansu',
    bodyEn:
      'All financial tables, budget summaries, FAAC allocations, and project records on KudinKatsina (kudinkatsina.vercel.app) are aggregated strictly through Open-Source Intelligence (OSINT) from publicly accessible official government repositories (katsinastate.gov.ng, dmo.gov.ng, nigerianstat.gov.ng, OAGF/FAAC) and independent civic-tech, open-data, and investigative platforms (BudgIT, OpenStates.ng, SolaceBase, WikkiTimes, Nigeria Open Data, OurNigeria, ACLED, SBM Intelligence, and licensed national media).',
    bodyHa:
      'Dukkan alkaluman kasafin kuɗi, FAAC, da ayyuka a KudinKatsina an tattara su ne kai-tsaye ta hanyar OSINT daga shafukan gwamnati na jama’a (katsinastate.gov.ng, dmo.gov.ng, NBS, OAGF) da ƙungiyoyin sa-ido masu zaman kansu (BudgIT, OpenStates.ng, SolaceBase, WikkiTimes, Nigeria Open Data, OurNigeria, ACLED, SBM da jaridun ƙasa).',
  },
  {
    titleEn: '2. Good-Faith Reliance & Explicit Limitation of Verification',
    titleHa: '2. Dogaro da Kyakkyawar Niyya da Iyakar Tabbatarwa',
    bodyEn:
      'KudinKatsina and Katsina Freethinkers Organization are independent civic researchers — not statutory government auditors, courts of law, or subpoena-empowered investigators. While we rigorously cross-check and preserve direct links to every cited publication, we cannot independently verify or warrant the underlying legal authenticity, internal bank vouchers, unpublished contract modifications, or off-portal records behind third-party or official publications. All materials are presented strictly "as-is" in good-faith reliance on open public sources, graded transparently across 5 evidence tiers (Verified, Partially Verified, Disputed, Unverified, and Cost Discrepancy Identified).',
    bodyHa:
      'KudinKatsina da Katsina Freethinkers Organization masu binciken al’umma ne masu zaman kansu — ba ma’aikatan binciken kuɗi na gwamnati ko kotu ba. Duk da muna haɗa kowace lamba da tushenta kai-tsaye, ba za mu iya tabbatar da sahihancin takardun banki na cikin gida ko rasitan da ba a wallafa a fili ba. Ana gabatar da bayanai ne da kyakkyawar niyya bisa abin da ke a fili a tushen OSINT.',
  },
  {
    titleEn: '3. Zero Allegation of Crime, Fraud, Theft, or Misappropriation',
    titleHa: '3. Babu Zargin Laifi, Sata ko Cin Hanci da Rashawa',
    bodyEn:
      'Nothing published on this platform constitutes an allegation, accusation, or legal finding of fraud, theft, corruption, embezzlement, or criminal conduct against any individual, Governor, ministry, Local Government chairman, or contractor. Every "Cost Discrepancy Identified", "Disputed", "Unverified", or Open Question (?) marker denotes protected public-interest fair comment and civic inquiry inviting documentary clarification (such as Bills of Quantities, contractor registries, or audited cashflow notes) under Section 39 of the Constitution of the Federal Republic of Nigeria (1999, as amended) and the Freedom of Information Act 2011.',
    bodyHa:
      'Babu wani bayani a wannan dandali da ke zargin kowa da laifin sata, cin hanci, almubazzaranci, ko wani laifi na shari’a. Alamomin "Bambancin Farashi", "Disputed", "Unverified" ko Tambaya (?) buƙatar bayyana hujjoji ne kawai (kamar BOQ da rasitai) ƙarƙashin Sashi na 39 na Kundin Tsarin Mulkin Najeriya da Dokar FOI ta 2011.',
  },
  {
    titleEn: '4. Clear Separation of Illustrative Scenarios & Market Benchmarks',
    titleHa: '4. Raba Tsakanin Gaskiyar Takardu da Misalan Kwatanci',
    bodyEn:
      'All unit-cost comparisons, opportunity-cost calculations (schools, clinics, solar boreholes, roads, bursaries), per-second budget run-rates, and the "Alternate Reality Katsina" transformation blueprint are expressly labeled illustrative economic models built from sourced 2024–2026 Nigerian market benchmarks. They illustrate public-value possibilities and do not claim that funds were stolen or would automatically have achieved exact modeled outcomes.',
    bodyHa:
      'Dukkan misalan kwatancin farashi (makarantu, asibitoci, rijiyoyin sola, tituna) da sashen "Alternate Reality Katsina" misalai ne na ilimin tattalin arziki kawai don nuna abin da kuɗin jama’a zai iya yi — ba iƙirarin cewa an sace kuɗi ba ne.',
  },
  {
    titleEn: '5. Protected Public-Interest Reporting & 48-Hour Mandatory Right of Reply',
    titleHa: '5. Kariyar Rahoton Al’umma da Haƙƙin Martani Cikin Awa 48',
    bodyEn:
      'Published without malice exclusively for civic education, transparency, and democratic discourse. In accordance with responsible public-interest journalism standards (Justification / Substantial Truth, Fair Comment, and Qualified Privilege), any Katsina State agency, Local Government council, official, or contractor who provides verifiable primary documentary evidence (signed BOQs, audited financial statements, reconciliation notes, or official clarifications) will have affected entries updated and prominently attributed within 48 hours.',
    bodyHa:
      'An wallafa wannan dandali ba tare da ƙiyayya ba sai don wayar da kan al’umma da bunƙasa gaskiya. Duk wata ma’aikata, ƙaramar hukuma, ko ɗan kwangila da ya gabatar da sahihan takardu (BOQ, rahoton binciken kuɗi, ko bayanin sulhu) za a sabunta shafin da martaninsa cikin awa 48.',
  },
];

export const LegalProtectionBanner: React.FC<LegalProtectionBannerProps> = ({
  variant = 'compact',
  contextNote,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'ha'>('en');
  const isHa = lang === 'ha';

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const fullCharterBody = (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-500/30 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-100">
        <strong className="font-extrabold">
          {isHa
            ? 'Muhimmin Gargadin Shari’a (OSINT Safe-Harbor):'
            : 'Formal OSINT & Court-Protection Notice (Good-Faith Public Interest):'}
        </strong>{' '}
        {isHa
          ? 'Bayanan da ke wannan dandali an samo su ne daga tushen OSINT na jama’a (takardun gwamnati da ƙungiyoyi masu zaman kansu). Ba mu da ikon kotu ko na ma’aikatan binciken kuɗi don tabbatar da sahihancin bayanan cikin gida na waɗannan tushe; muna dogaro ne da su da kyakkyawar niyya don wayar da kan al’umma ba tare da zargin kowa da laifi ba.'
          : 'All information presented on KudinKatsina is compiled strictly from publicly available Open-Source Intelligence (OSINT) published by official government portals and independent civic-tech, research, and journalism platforms. KudinKatsina cannot independently authenticate the internal legitimacy of third-party or government source documents beyond faithfully citing them in good faith. Nothing here alleges criminal wrongdoing, fraud, or theft.'}
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {LEGAL_PILLARS.map((p, idx) => (
          <div
            key={idx}
            className={`rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 text-xs dark:border-white/[0.08] dark:bg-[#141720] ${
              idx === LEGAL_PILLARS.length - 1 ? 'md:col-span-2' : ''
            }`}
          >
            <div className="font-bold text-slate-900 dark:text-white">
              {isHa ? p.titleHa : p.titleEn}
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
              {isHa ? p.bodyHa : p.bodyEn}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-50/75 px-3.5 py-2.5 text-[11px] text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-950/25 dark:text-emerald-200">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
          {isHa
            ? 'Kariyar Dokar Najeriya: Sashi na 39 CFRN 1999 · Dokar FOI 2011 · Fair Comment & Qualified Privilege'
            : 'Constitutional & Common-Law Basis: Section 39 CFRN (1999) · FOI Act 2011 · Justification, Fair Comment & Qualified Privilege'}
        </span>
        <span className="font-mono-num text-[10px] font-bold">48-Hour Right of Reply Active</span>
      </div>
    </div>
  );

  if (variant === 'full') {
    return (
      <section className="civic-card overflow-hidden rounded-2xl border-l-4 border-l-[#008751] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>OSINT Legal Protection &amp; Safe-Harbor Disclaimer</span>
            </div>
            <h2 className="font-editorial mt-1.5 text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              {isHa
                ? 'Kariyar Shari’a, Tushen OSINT da Haƙƙin Martani (FOI Act 2011)'
                : 'Court-Defensible OSINT Legal Disclaimer, Independent Sources & Right of Reply'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setLang((l) => (l === 'en' ? 'ha' : 'en'));
            }}
            className="touch-press inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#006b3f] hover:border-[#008751] dark:border-white/10 dark:bg-[#181c26] dark:text-emerald-300"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{isHa ? 'Read in English' : 'Karanta da Hausa'}</span>
          </button>
        </div>
        {fullCharterBody}
      </section>
    );
  }

  return (
    <>
      {variant === 'link' ? (
        <button
          type="button"
          onClick={() => {
            haptics.tap();
            setModalOpen(true);
          }}
          className="font-medium text-slate-500 underline underline-offset-2 hover:text-[#008751] dark:text-slate-400 dark:hover:text-emerald-400"
        >
          Legal Notice &amp; Disclaimer
        </button>
      ) : variant === 'footer' ? (
        <div className="rounded-xl border border-slate-200/90 bg-slate-50/85 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008751] dark:text-emerald-400" />
              <span>
                <strong className="text-slate-800 dark:text-slate-200">
                  OSINT Legal Disclaimer &amp; Good-Faith Protection:
                </strong>{' '}
                Data is aggregated strictly from public Open-Source Intelligence (official Katsina/Federal PDFs &amp; independent civic/journalism platforms). KudinKatsina cannot independently authenticate internal non-public records behind cited sources and makes <strong>zero allegations of criminal wrongdoing, fraud, or theft</strong>. Published in good faith under Sec. 39 CFRN &amp; FOI Act 2011 with a 48-hour Right of Reply.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                setModalOpen(true);
              }}
              className="touch-press inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-800 hover:border-[#008751] hover:text-[#008751] dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200"
            >
              <Scale className="h-3 w-3" />
              <span>Full Legal Shield</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-2.5 text-[11px] leading-relaxed text-slate-700 dark:border-white/[0.09] dark:bg-[#141720] dark:text-slate-300">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong className="text-slate-900 dark:text-white">OSINT Legal Protection Notice:</strong>{' '}
              {contextNote ||
                'Figures are sourced strictly via Open-Source Intelligence (OSINT) from public official documents and independent platforms. KudinKatsina cannot independently verify internal off-portal records and makes no accusation of fraud or corruption — all flags are good-faith public-interest inquiries (Sec. 39 CFRN · FOI Act 2011).'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setModalOpen(true);
            }}
            className="touch-press shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-800 hover:border-[#008751] dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200"
          >
            Read Full Disclaimer
          </button>
        </div>
      )}

      {/* Full Court-Protection Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="OSINT Legal Disclaimer and Court Protection Charter"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3.5 backdrop-blur-md sm:p-6"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-tab-in relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-emerald-500/35 bg-white shadow-2xl dark:bg-[#0f1219]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="naija-flag-ribbon h-1.5 w-full shrink-0" />
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-white/10">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#006b3f] dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>OSINT Safe-Harbor &amp; Legal Notice</span>
                </div>
                <h2 className="font-editorial mt-1 text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                  {isHa
                    ? 'Cikakken Gargaɗin Shari’a da Kariyar OSINT'
                    : 'Full OSINT Legal Disclaimer, Independent Sources & Court Protection'}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setLang((l) => (l === 'en' ? 'ha' : 'en'));
                  }}
                  className="touch-press inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#006b3f] dark:border-white/10 dark:bg-white/5 dark:text-emerald-300"
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span>{isHa ? 'English' : 'Hausa'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Close legal disclaimer modal"
                  onClick={() => setModalOpen(false)}
                  className="touch-press rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-5 py-4">{fullCharterBody}</div>

            <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-white/10 dark:bg-[#0c0e13]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="touch-press rounded-xl bg-[#008751] px-4 py-2 text-xs font-bold text-white hover:bg-[#006b3f]"
              >
                {isHa ? 'Na Fahimta' : 'Close Legal Notice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
