import type { Chain } from 'viem'
import { isWalletAddableRpc } from './rpc'

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

export type EnsureNetworkResult =
  | { ok: true }
  | {
      ok: false
      code: 'needs_manual' | 'user_rejected' | 'no_provider' | 'unknown'
      message: string
    }

function getInjectedProvider(): EthereumProvider | undefined {
  if (typeof window === 'undefined') return undefined
  const eth = (window as Window & { ethereum?: EthereumProvider }).ethereum
  return eth && typeof eth.request === 'function' ? eth : undefined
}

function toHexChainId(chainId: number) {
  return `0x${chainId.toString(16)}`
}

function isUserRejected(err: unknown) {
  const e = err as { code?: number; message?: string }
  return e?.code === 4001 || /user rejected|denied/i.test(e?.message || '')
}

function needsManualHttpRpc(err: unknown) {
  const msg = String((err as { message?: string })?.message || err || '')
  return /HTTPS url ['"]?rpcUrls|valid string HTTPS|rpcUrls/i.test(msg)
}

function buildAddChainParams(chain: Chain, rpcUrl: string) {
  const explorer = chain.blockExplorers?.default?.url
  return {
    chainId: toHexChainId(chain.id),
    chainName: chain.name,
    nativeCurrency: {
      name: chain.nativeCurrency.name,
      symbol: chain.nativeCurrency.symbol,
      decimals: chain.nativeCurrency.decimals,
    },
    rpcUrls: [rpcUrl],
    ...(explorer ? { blockExplorerUrls: [explorer] } : {}),
  }
}

/**
 * Switch to chain; if missing, request wallet_addEthereumChain (MetaMask prompt).
 * HTTP LAN RPCs often fail MetaMask validation → needs_manual.
 */
export async function ensureNetworkInWallet(
  chain: Chain,
  rpcUrl: string,
): Promise<EnsureNetworkResult> {
  const provider = getInjectedProvider()
  if (!provider) {
    return {
      ok: false,
      code: 'no_provider',
      message: 'No browser wallet detected. Open MetaMask / injected wallet first.',
    }
  }

  const chainIdHex = toHexChainId(chain.id)

  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    })
    return { ok: true }
  } catch (switchError) {
    if (isUserRejected(switchError)) {
      return { ok: false, code: 'user_rejected', message: 'Request rejected in wallet.' }
    }

    const code = (switchError as { code?: number }).code
    // 4902 = unrecognized chain — try add
    if (code !== 4902 && code !== -32603 && !/Unrecognized chain|not been added/i.test(String((switchError as Error).message || ''))) {
      // Still try add — some wallets use different codes
    }
  }

  try {
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [buildAddChainParams(chain, rpcUrl)],
    })
    // Some wallets need an explicit switch after add
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      })
    } catch {
      /* already on chain */
    }
    return { ok: true }
  } catch (addError) {
    if (isUserRejected(addError)) {
      return { ok: false, code: 'user_rejected', message: 'Request rejected in wallet.' }
    }
    if (needsManualHttpRpc(addError) || !isWalletAddableRpc(rpcUrl)) {
      return {
        ok: false,
        code: 'needs_manual',
        message:
          'This wallet needs an HTTPS RPC (or localhost) to add a network automatically. Add it manually with the values below, then try Switch again.',
      }
    }
    return {
      ok: false,
      code: 'unknown',
      message: (addError as Error)?.message || 'Failed to add network to wallet.',
    }
  }
}
