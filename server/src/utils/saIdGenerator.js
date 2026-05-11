/**
 * Generate a valid SA ID number from DOB + gender.
 * Used by the seed script.
 */

function luhnDigit(digitsWithoutCheck) {
  // Standard Luhn for 12 digits → returns the check digit
  let sum = 0;
  let alt = true;
  for (let i = digitsWithoutCheck.length - 1; i >= 0; i--) {
    let n = parseInt(digitsWithoutCheck[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return (10 - (sum % 10)) % 10;
}

export function generateSAID(dobIso, gender, sequence = null) {
  const d = new Date(dobIso);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');

  let seq;
  if (sequence !== null) {
    seq = String(sequence).padStart(4, '0');
  } else {
    const base = gender === 'Male' ? 5000 : 0;
    seq = String(base + Math.floor(Math.random() * 1000)).padStart(4, '0');
  }
  const c = '0'; // SA citizen
  const a = '8'; // historical
  const partial = `${yy}${mm}${dd}${seq}${c}${a}`;
  const check = luhnDigit(partial);
  return `${partial}${check}`;
}
