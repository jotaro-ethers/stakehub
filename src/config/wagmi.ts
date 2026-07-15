import { http, createConfig, createStorage, injected } from 'wagmi'
import { type Chain, defineChain } from 'viem'
import { walletConnect } from 'wagmi/connectors'
import { loadNetworkConfig } from './network'

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim()
const network = loadNetworkConfig()

export const activeChain: Chain = defineChain({
  id: network.chainId,
  name: network.chainName,
  nativeCurrency: {
    name: network.nativeSymbol,
    symbol: network.nativeSymbol,
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [network.rpcUrl] },
  },
  blockExplorers: network.explorerUrl
    ? {
        default: { name: 'Explorer', url: network.explorerUrl },
      }
    : undefined,
})

export const defaultChainId = activeChain.id
export const activeRpcUrl = network.rpcUrl

const connectors = [
  injected({ shimDisconnect: true }),
  ...(projectId
    ? [
        walletConnect({
          projectId,
          showQrModal: true,
          metadata: {
            name: 'TBS Chain StakeHub',
            description: 'Stake on TBS Chain via StakeHub',
            url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
            icons: [],
          },
        }),
      ]
    : []),
]

export const wagmiConfig = createConfig({
  chains: [activeChain],
  connectors,
  storage: createStorage({ storage: localStorage }),
  // Custom chain has no Multicall3 — force individual eth_call.
  batch: { multicall: false },
  transports: {
    [activeChain.id]: http(network.rpcUrl),
  },
})

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig
  }
}
