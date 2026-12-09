/**
 * Centralized Indian Rupee (INR / ₹) formatting and integer-paise money arithmetic.
 * Always displays two decimal places with Indian numbering grouping (e.g., ₹1,25,000.00).
 */

const INR_TWO_DECIMAL = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function rupeesToPaise(rupees: number | string | null | undefined): number {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function paiseToRupees(paise: number | null | undefined): number {
  const intPaise = Math.round(Number(paise) || 0);
  return intPaise / 100;
}

export function formatINRFromPaise(paise: number | null | undefined): string {
  return INR_TWO_DECIMAL.format(paiseToRupees(paise));
}

export function formatINRFromRupees(rupees: number | string | null | undefined): string {
  return formatINRFromPaise(rupeesToPaise(rupees));
}

export function calculateGstFromPaise(params: {
  subtotalPaise: number;
  taxRatePercent: number;
  billingState?: string;
  supplierState?: string;
  discountPaise?: number;
}) {
  const cleanSub = Math.max(0, Math.round(params.subtotalPaise || 0));
  const cleanDisc = Math.min(cleanSub, Math.max(0, Math.round(params.discountPaise || 0)));
  const taxablePaise = cleanSub - cleanDisc;
  const rate = Math.max(0, Number(params.taxRatePercent) || 0);
  const taxPaise = Math.round((taxablePaise * rate) / 100);

  const isIntraState =
    String(params.billingState || '').trim().toLowerCase() ===
    String(params.supplierState || 'Tamil Nadu').trim().toLowerCase();

  const cgstPaise = isIntraState ? Math.floor(taxPaise / 2) : 0;
  const sgstPaise = isIntraState ? taxPaise - cgstPaise : 0;
  const igstPaise = isIntraState ? 0 : taxPaise;

  return {
    subtotalPaise: cleanSub,
    discountPaise: cleanDisc,
    taxablePaise,
    taxRatePercent: rate,
    supplyType: isIntraState ? ('INTRA_STATE' as const) : ('INTER_STATE' as const),
    cgstPaise,
    sgstPaise,
    igstPaise,
    taxPaise,
    totalPaise: taxablePaise + taxPaise
  };
}
