/**
 * Frontend SA ID validator — mirrors backend implementation.
 * Returns DOB and gender for application-form auto-fill.
 */

function luhnCheck(num) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = parseInt(num[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function validateSAID(idNumber) {
  if (!idNumber || typeof idNumber !== 'string') {
    return { valid: false, reason: 'ID number is required' };
  }
  const id = idNumber.trim();
  if (!/^\d{13}$/.test(id)) {
    return { valid: false, reason: 'ID number must be exactly 13 digits' };
  }

  const yy = parseInt(id.slice(0, 2), 10);
  const mm = parseInt(id.slice(2, 4), 10);
  const dd = parseInt(id.slice(4, 6), 10);
  if (mm < 1 || mm > 12) return { valid: false, reason: 'Invalid month in ID' };
  if (dd < 1 || dd > 31) return { valid: false, reason: 'Invalid day in ID' };

  const currentYY = new Date().getFullYear() % 100;
  const fullYear = yy <= currentYY ? 2000 + yy : 1900 + yy;
  const dob = new Date(fullYear, mm - 1, dd);
  if (
    dob.getFullYear() !== fullYear ||
    dob.getMonth() !== mm - 1 ||
    dob.getDate() !== dd
  ) {
    return { valid: false, reason: 'Invalid date of birth in ID' };
  }

  const seq = parseInt(id.slice(6, 10), 10);
  const gender = seq < 5000 ? 'Female' : 'Male';

  if (!luhnCheck(id)) {
    return { valid: false, reason: 'Checksum failed — please verify the ID number' };
  }

  // ISO date string YYYY-MM-DD
  const dobIso = `${fullYear}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;

  return { valid: true, dateOfBirth: dobIso, gender };
}
