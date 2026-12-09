'use strict';

/**
 * Integer-paise monetary utility for Indian Rupee (INR / ₹) calculations.
 * All arithmetic operates in whole integer paise to prevent IEEE-754 floating-point errors.
 */

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function rupeesToPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function paiseToRupees(paise) {
  const intPaise = Math.round(Number(paise) || 0);
  return intPaise / 100;
}

function formatINRFromPaise(paise) {
  return INR_FORMATTER.format(paiseToRupees(paise));
}

function formatINRFromRupees(rupees) {
  return formatINRFromPaise(rupeesToPaise(rupees));
}

/**
 * Computes Indian GST breakdown strictly in integer paise.
 * Intra-state supply (customer state === supplier homeState) splits into equal CGST + SGST;
 * Inter-state supply uses IGST.
 */
function calculateGstFromPaise({
  subtotalPaise,
  taxRatePercent = 18,
  billingState = 'Tamil Nadu',
  supplierState = 'Tamil Nadu',
  discountPaise = 0
}) {
  const cleanSub = Math.max(0, Math.round(Number(subtotalPaise) || 0));
  const cleanDisc = Math.min(cleanSub, Math.max(0, Math.round(Number(discountPaise) || 0)));
  const taxablePaise = cleanSub - cleanDisc;
  const rate = Math.max(0, Number(taxRatePercent) || 0);
  const totalTaxPaise = Math.round((taxablePaise * rate) / 100);

  const isIntraState =
    String(billingState || '').trim().toLowerCase() ===
    String(supplierState || '').trim().toLowerCase();

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (isIntraState) {
    cgstPaise = Math.floor(totalTaxPaise / 2);
    sgstPaise = totalTaxPaise - cgstPaise;
  } else {
    igstPaise = totalTaxPaise;
  }

  return {
    currency: 'INR',
    subtotalPaise: cleanSub,
    discountPaise: cleanDisc,
    taxablePaise,
    taxRatePercent: rate,
    supplyType: isIntraState ? 'INTRA_STATE' : 'INTER_STATE',
    cgstPaise,
    sgstPaise,
    igstPaise,
    taxPaise: totalTaxPaise,
    totalPaise: taxablePaise + totalTaxPaise
  };
}

module.exports = {
  rupeesToPaise,
  paiseToRupees,
  formatINRFromPaise,
  formatINRFromRupees,
  calculateGstFromPaise
};
