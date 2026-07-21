/**
 * MetaMask / wallet_addEthereumChain only accepts:
 * - https://…
 * - http://localhost or http://127.0.0.1
 * Private LAN http (e.g. 172.x / 192.168.x) is rejected.
 */
export function isWalletAddableRpc(rpcUrl: string): boolean {
  try {
    const url = new URL(rpcUrl.trim())
    if (url.protocol === 'https:') return true
    if (url.protocol === 'http:') {
      return url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    }
  } catch {
    return false
  }
  return false
}

export function networkAddHint(rpcUrl: string): string | null {
  if (isWalletAddableRpc(rpcUrl)) return null
  return (
    'This RPC uses plain HTTP on a private network. Your wallet may not add it automatically — ' +
    'add the network manually in the wallet, then reconnect.'
  )
}

type JsonRpcResult = {
  result?: string
  error?: { message?: string }
}

/** Read chainId from a JSON-RPC endpoint (`eth_chainId`). */
export async function fetchChainIdFromRpc(rpcUrl: string, signal?: AbortSignal): Promise<number> {
  const res = await fetch(rpcUrl.trim(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
    signal,
  })
  if (!res.ok) throw new Error(`RPC returned HTTP ${res.status}`)
  const json = (await res.json()) as JsonRpcResult
  if (json.error?.message) throw new Error(json.error.message)
  const hex = json.result
  if (!hex || typeof hex !== 'string') throw new Error('RPC did not return a chain id')
  const id = Number.parseInt(hex, 16)
  if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid chain id from RPC')
  return id
}

/**
 * Known chain presets keyed by chain id — used to fill name/symbol after RPC import.
 * Falls back to current form values / TBS defaults when unknown.
 */
export function networkIdentityFromChainId(
  chainId: number,
  fallback?: { chainName?: string; nativeSymbol?: string },
): { chainName: string; nativeSymbol: string } {
  if (chainId === 55056) {
    return { chainName: 'TBS Testnet', nativeSymbol: 'TBS' }
  }
  return {
    chainName: fallback?.chainName?.trim() || 'TBS Testnet',
    nativeSymbol: fallback?.nativeSymbol?.trim() || 'TBS',
  }
}
