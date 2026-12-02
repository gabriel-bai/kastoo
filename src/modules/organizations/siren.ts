/**
 * French business identifiers (INSEE). SIREN = 9 digits, SIRET = SIREN + 5-digit NIC.
 * Both use the Luhn checksum, except La Poste establishments (SIREN 356000000) whose SIRET
 * digits sum to a multiple of 5. A valid checksum is a format check only — never proof that
 * the company exists or is active (manual review / SIRENE lookup, OD-15).
 */
const normalize = (value: string) => value.replace(/[\s.-]/g, "");

export function luhnValid(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export const LA_POSTE_SIREN = "356000000";

export function isValidSiren(input: string): boolean {
  const value = normalize(input);
  return /^\d{9}$/.test(value) && luhnValid(value);
}

export function isValidSiret(input: string): boolean {
  const value = normalize(input);
  if (!/^\d{14}$/.test(value)) return false;
  if (value.startsWith(LA_POSTE_SIREN)) {
    return [...value].reduce((acc, d) => acc + Number(d), 0) % 5 === 0;
  }
  return luhnValid(value);
}

export const normalizeIdentifier = normalize;
