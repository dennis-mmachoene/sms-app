/**
 * South African ID Number utility
 *
 * Format: YYMMDDSSSSCAZ (13 digits)
 *  • YYMMDD — Date of birth
 *  • SSSS   — Sequence by gender (0000-4999 female, 5000-9999 male)
 *  • C      — Citizen status (0 = SA citizen, 1 = permanent resident)
 *  • A      — Always 8 (or 9, historical)
 *  • Z      — Luhn check digit
 */

export function isAllDigits(s) {
  return typeof s === 'string' && /^\d+$/.test(s);
}

/** Luhn checksum used by SA ID. */
export function luhnCheck(idNumber) {
  if (!isAllDigits(idNumber) || idNumber.length !== 13) return false;
  let sum = 0;
  let alternate = false;
  for (let i = idNumber.length - 1; i >= 0; i--) {
    let n = parseInt(idNumber[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

/** Extract DOB (YYYY-MM-DD) — assumes 1900s for >= current year, else 2000s. */
export function extractDOB(idNumber) {
  if (!isAllDigits(idNumber) || idNumber.length !== 13) return null;
  const yy = parseInt(idNumber.slice(0, 2), 10);
  const mm = parseInt(idNumber.slice(2, 4), 10);
  const dd = parseInt(idNumber.slice(4, 6), 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;

  const currentYY = new Date().getFullYear() % 100;
  const century = yy <= currentYY ? 2000 : 1900;
  const fullYear = century + yy;

  const date = new Date(Date.UTC(fullYear, mm - 1, dd));
  if (date.getUTCFullYear() !== fullYear || date.getUTCMonth() !== mm - 1 || date.getUTCDate() !== dd) {
    return null;
  }
  return `${fullYear}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

/** Extract gender. SSSS 0000–4999 = Female, 5000–9999 = Male. */
export function extractGender(idNumber) {
  if (!isAllDigits(idNumber) || idNumber.length !== 13) return null;
  const seq = parseInt(idNumber.slice(6, 10), 10);
  return seq < 5000 ? 'Female' : 'Male';
}

export function extractCitizenship(idNumber) {
  if (!isAllDigits(idNumber) || idNumber.length !== 13) return null;
  const c = idNumber[10];
  return c === '0' ? 'SA Citizen' : c === '1' ? 'Permanent Resident' : 'Unknown';
}

/** Full validation. Returns { valid, reason, dob, gender, citizenship }. */
export function validateSAID(idNumber) {
  if (!isAllDigits(idNumber) || idNumber.length !== 13) {
    return { valid: false, reason: 'ID must be exactly 13 digits' };
  }
  const dob = extractDOB(idNumber);
  if (!dob) return { valid: false, reason: 'Invalid date of birth in ID' };
  if (!luhnCheck(idNumber)) return { valid: false, reason: 'Checksum (Luhn) failed' };

  return {
    valid: true,
    dob,
    gender: extractGender(idNumber),
    citizenship: extractCitizenship(idNumber),
  };
}
