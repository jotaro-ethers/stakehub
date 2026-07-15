import { loadNetworkConfig } from '../config/network'

export function txExplorerUrl(hash: string): string | null {
  const base = loadNetworkConfig().explorerUrl.trim()
  if (!base) return null
  return `${base.replace(/\/$/, '')}/tx/${hash}`
}
