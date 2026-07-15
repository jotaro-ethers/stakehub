/**
 * Website must use http:// or https://.
 */
export function validateWebsite(website: string): string | null {
  const value = website.trim()
  if (!value) return 'Website is required'
  if (!/^https?:\/\//i.test(value)) {
    return 'Website must start with http:// or https://'
  }
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'Website must start with http:// or https://'
    }
    if (!url.hostname) return 'Invalid website URL'
  } catch {
    return 'Invalid website URL'
  }
  return null
}
