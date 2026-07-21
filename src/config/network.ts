export type NetworkConfig = {
  rpcUrl: string
  chainId: number
  chainName: string
  nativeSymbol: string
  explorerUrl: string
}

const STORAGE_KEY = 'vdt.network.config'

/** Built-in TBS Testnet — used when no browser override is saved. */
export const BUILTIN_NETWORK: NetworkConfig = {
  rpcUrl: 'https://tbs-testnet.tbchat.io/api/rpc',
  chainId: 55056,
  chainName: 'TBS Testnet',
  nativeSymbol: 'TBS',
  explorerUrl: '',
}

export function getDefaultNetworkConfig(): NetworkConfig {
  return {
    rpcUrl: (import.meta.env.VITE_RPC_URL || BUILTIN_NETWORK.rpcUrl).trim(),
    chainId: Number(import.meta.env.VITE_CHAIN_ID || BUILTIN_NETWORK.chainId),
    chainName: import.meta.env.VITE_CHAIN_NAME?.trim() || BUILTIN_NETWORK.chainName,
    nativeSymbol: import.meta.env.VITE_NATIVE_SYMBOL?.trim() || BUILTIN_NETWORK.nativeSymbol,
    explorerUrl: import.meta.env.VITE_EXPLORER_URL?.trim() || BUILTIN_NETWORK.explorerUrl,
  }
}

/** @deprecated Prefer getDefaultNetworkConfig */
export const getEnvNetworkDefaults = getDefaultNetworkConfig

export function loadNetworkConfig(): NetworkConfig {
  const defaults = getDefaultNetworkConfig()
  if (typeof window === 'undefined') return defaults

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<NetworkConfig>
    return {
      rpcUrl: String(parsed.rpcUrl || defaults.rpcUrl).trim(),
      chainId: Number(parsed.chainId || defaults.chainId),
      chainName: String(parsed.chainName || defaults.chainName).trim(),
      nativeSymbol: String(parsed.nativeSymbol || defaults.nativeSymbol).trim(),
      explorerUrl: String(parsed.explorerUrl ?? defaults.explorerUrl).trim(),
    }
  } catch {
    return defaults
  }
}

export function saveNetworkConfig(config: NetworkConfig) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function clearNetworkConfig() {
  window.localStorage.removeItem(STORAGE_KEY)
}

export function hasCustomNetworkConfig(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean(window.localStorage.getItem(STORAGE_KEY))
}

export function validateNetworkConfig(config: NetworkConfig): string | null {
  if (!config.rpcUrl.trim()) return 'RPC URL is required'
  try {
    const url = new URL(config.rpcUrl.trim())
    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'RPC URL must use http or https'
    }
  } catch {
    return 'Invalid RPC URL'
  }
  if (!Number.isInteger(config.chainId) || config.chainId <= 0) {
    return 'Chain ID must be a positive integer'
  }
  if (!config.chainName.trim()) return 'Chain name is required'
  if (!config.nativeSymbol.trim()) return 'Native symbol is required'
  if (config.explorerUrl.trim()) {
    try {
      const url = new URL(config.explorerUrl.trim())
      if (!['http:', 'https:'].includes(url.protocol)) {
        return 'Explorer URL must use http or https'
      }
    } catch {
      return 'Invalid explorer URL'
    }
  }
  return null
}
