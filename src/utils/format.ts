import { LEDGER_DATA } from '../data/ledgerData';

export type CurrencyMode = 'NGN_BN' | 'NGN_M' | 'USD_M';

export function formatMoneyBn(
  valueBn: number | null | undefined,
  mode: CurrencyMode,
  fxRate: number,
  decimals = 2
): string {
  if (valueBn === null || valueBn === undefined || Number.isNaN(valueBn)) {
    return 'Undisclosed';
  }
  if (mode === 'NGN_BN') {
    if (Math.abs(valueBn) >= 1000) {
      return `₦${(valueBn / 1000).toFixed(2)}T`;
    }
    return `₦${valueBn.toFixed(decimals)}B`;
  }
  if (mode === 'NGN_M') {
    const valM = valueBn * 1000;
    return `₦${valM.toLocaleString('en-US', { maximumFractionDigits: 0 })}M`;
  }
  // USD Millions
  const usdM = (valueBn * 1000) / fxRate;
  if (Math.abs(usdM) >= 1000) {
    return `$${(usdM / 1000).toFixed(2)}B`;
  }
  return `$${usdM.toFixed(1)}M`;
}

export function getSourceById(id: string) {
  return LEDGER_DATA.sources.find((s) => s.id === id);
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
