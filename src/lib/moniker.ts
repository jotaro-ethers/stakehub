/**
 * Mirrors StakeHub `_checkMoniker` rules.
 * - Length: 3–9
 * - First char: A–Z
 * - Rest: A–Z, a–z, 0–9 only (no spaces / special chars)
 */
const MONIKER_RE = /^[A-Z][A-Za-z0-9]{2,8}$/

export function validateMoniker(moniker: string): string | null {
  const value = moniker.trim()
  if (!value) return 'Moniker is required'
  if (value.length < 3 || value.length > 9) {
    return 'Moniker must be 3 to 9 characters'
  }
  if (!/^[A-Z]/.test(value)) {
    return 'Moniker must start with an uppercase letter (A–Z)'
  }
  if (/[^A-Za-z0-9]/.test(value)) {
    return 'Moniker can only contain letters and numbers (no spaces or special characters)'
  }
  if (!MONIKER_RE.test(value)) {
    return 'Invalid moniker format'
  }
  return null
}

export function isValidMoniker(moniker: string): boolean {
  return validateMoniker(moniker) === null
}
