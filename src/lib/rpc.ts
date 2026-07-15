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
    'This RPC is plain HTTP on a LAN IP. MetaMask cannot add it automatically — ' +
    'add the network manually in the wallet (Settings → Networks), then reconnect.'
  )
}
