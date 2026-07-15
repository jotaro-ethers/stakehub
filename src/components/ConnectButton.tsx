import { useEffect, useMemo, useState } from 'react'
import {
  useAccount,
  useBalance,
  useChainId,
  useConnect,
  useConnectors,
  useDisconnect,
  useSwitchChain,
  type Connector,
} from 'wagmi'
import { formatBnb, shortAddress } from '../lib/format'
import { activeChain, activeRpcUrl, defaultChainId } from '../config/wagmi'
import { ensureNetworkInWallet } from '../lib/ensureNetwork'
import { isWalletAddableRpc, networkAddHint } from '../lib/rpc'
import { WalletIcon } from './WalletIcon'
import { ModalPortal } from './ModalPortal'

export function ConnectButton() {
  const { address, isConnected, status } = useAccount()
  const chainId = useChainId()
  const { disconnect } = useDisconnect()
  const { switchChainAsync, isPending: isSwitching, reset: resetSwitch } = useSwitchChain()
  const { connect, isPending: isConnecting, error, reset } = useConnect()
  const connectors = useConnectors()
  const { data: balance } = useBalance({ address })
  const [open, setOpen] = useState(false)
  const [pendingUid, setPendingUid] = useState<string | null>(null)
  const [networkModal, setNetworkModal] = useState(false)
  const [networkBusy, setNetworkBusy] = useState(false)
  const [networkMsg, setNetworkMsg] = useState<string | null>(null)

  const wrongNetwork = isConnected && chainId !== defaultChainId
  const symbol = activeChain.nativeCurrency.symbol
  const canAutoAdd = isWalletAddableRpc(activeRpcUrl)
  const rpcHint = networkAddHint(activeRpcUrl)

  const providers = useMemo(() => dedupeConnectors(connectors), [connectors])

  useEffect(() => {
    if (isConnected) {
      setOpen(false)
      setPendingUid(null)
    }
  }, [isConnected])

  useEffect(() => {
    if (wrongNetwork) {
      setNetworkModal(true)
      setNetworkMsg(null)
    } else {
      setNetworkModal(false)
      setNetworkMsg(null)
    }
  }, [wrongNetwork])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  async function addOrSwitchNetwork() {
    setNetworkBusy(true)
    setNetworkMsg(null)
    resetSwitch()
    try {
      // Prefer wagmi when RPC is wallet-addable
      if (canAutoAdd) {
        try {
          await switchChainAsync({ chainId: defaultChainId })
          setNetworkModal(false)
          return
        } catch {
          /* fall through to EIP-3085 */
        }
      }

      const result = await ensureNetworkInWallet(activeChain, activeRpcUrl)
      if (result.ok) {
        setNetworkModal(false)
        return
      }
      setNetworkMsg(result.message)
    } catch (e) {
      setNetworkMsg((e as Error)?.message || 'Could not add / switch network.')
    } finally {
      setNetworkBusy(false)
    }
  }

  if (isConnected && address) {
    return (
      <div className="wallet-cluster">
        {wrongNetwork ? (
          <button
            className="btn btn-warn"
            disabled={networkBusy || isSwitching}
            onClick={() => {
              setNetworkModal(true)
              void addOrSwitchNetwork()
            }}
          >
            {networkBusy || isSwitching ? 'Adding…' : `Add / Switch ${activeChain.name}`}
          </button>
        ) : (
          <span className="pill">
            {activeChain.name} · {formatBnb(balance?.value)} {symbol}
          </span>
        )}
        <span className="pill mono">{shortAddress(address)}</span>
        <button className="btn btn-ghost" onClick={() => disconnect()}>
          Disconnect
        </button>

        {networkModal && wrongNetwork ? (
          <ModalPortal>
            <NetworkSetupModal
              busy={networkBusy || isSwitching}
              message={networkMsg}
              onClose={() => setNetworkModal(false)}
              onAdd={addOrSwitchNetwork}
            />
          </ModalPortal>
        ) : null}
      </div>
    )
  }

  function openPicker() {
    reset()
    setPendingUid(null)
    setOpen(true)
  }

  function pick(connector: Connector) {
    setPendingUid(connector.uid)
    connect(
      canAutoAdd ? { connector, chainId: defaultChainId } : { connector },
      {
        onError: () => setPendingUid(null),
        onSuccess: () => {
          setPendingUid(null)
          setOpen(false)
        },
      },
    )
  }

  return (
    <div className="wallet-cluster">
      <button
        className="btn btn-primary btn-connect"
        disabled={status === 'connecting'}
        onClick={openPicker}
      >
        Connect Wallet
      </button>

      {open ? (
        <ModalPortal>
          <div className="modal-backdrop" onClick={() => !isConnecting && setOpen(false)}>
            <div
              className="wallet-picker"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="wallet-picker-title"
            >
              <header className="wallet-picker-head">
                <div>
                  <p className="sheet-kicker">Choose provider</p>
                  <h2 id="wallet-picker-title">Connect Wallet</h2>
                </div>
                <button
                  className="icon-btn"
                  onClick={() => setOpen(false)}
                  disabled={isConnecting}
                  aria-label="Close"
                >
                  ✕
                </button>
              </header>

              <div className="wallet-picker-list">
                {providers.map((connector) => {
                  const busy = isConnecting && pendingUid === connector.uid
                  return (
                    <button
                      key={connector.uid}
                      type="button"
                      className="wallet-option"
                      disabled={isConnecting}
                      onClick={() => pick(connector)}
                    >
                      <span className="wallet-option-icon">
                        {connector.icon ? (
                          <img src={connector.icon} alt="" width={28} height={28} />
                        ) : (
                          <WalletIcon name={connector.name} id={connector.id} />
                        )}
                      </span>
                      <span className="wallet-option-copy">
                        <strong>{prettyName(connector.name)}</strong>
                        <small>{providerHint(connector)}</small>
                      </span>
                      <span className="wallet-option-trailing">
                        {busy ? <span className="tx-spinner sm" /> : '→'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {error ? <p className="error-inline wallet-picker-error">{error.message}</p> : null}
              {rpcHint ? <p className="wallet-picker-note">{rpcHint}</p> : null}
              <p className="wallet-picker-note">
                Target: {activeChain.name} (chainId {activeChain.id})
              </p>
            </div>
          </div>
        </ModalPortal>
      ) : null}
    </div>
  )
}

function NetworkSetupModal({
  busy,
  message,
  onClose,
  onAdd,
}: {
  busy: boolean
  message: string | null
  onClose: () => void
  onAdd: () => void
}) {
  const [copied, setCopied] = useState<string | null>(null)
  const hexId = `0x${defaultChainId.toString(16)}`
  const needsManual = Boolean(message && /HTTPS|manually|localhost/i.test(message))

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(null), 1500)
    } catch {
      /* ignore */
    }
  }

  async function copyAll() {
    const blob = [
      `Network name: ${activeChain.name}`,
      `RPC URL: ${activeRpcUrl}`,
      `Chain ID: ${defaultChainId}`,
      `Currency symbol: ${activeChain.nativeCurrency.symbol}`,
      activeChain.blockExplorers?.default?.url
        ? `Block explorer: ${activeChain.blockExplorers.default.url}`
        : '',
    ]
      .filter(Boolean)
      .join('\n')
    await copy('All', blob)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="wallet-picker"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="network-setup-title"
      >
        <header className="wallet-picker-head">
          <div>
            <p className="sheet-kicker">Wrong network</p>
            <h2 id="network-setup-title">Add {activeChain.name} to wallet</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="wallet-picker-list">
          <p className="muted" style={{ margin: '0 2px 6px' }}>
            Your wallet is on another chain. Approve the MetaMask prompt to add / switch to{' '}
            {activeChain.name} (chainId {defaultChainId}).
          </p>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            disabled={busy}
            onClick={onAdd}
          >
            {busy ? 'Waiting for wallet…' : 'Add / Switch in MetaMask'}
          </button>

          {message ? <p className="error-inline wallet-picker-error">{message}</p> : null}

          {needsManual || !isWalletAddableRpc(activeRpcUrl) ? (
            <>
              <p className="muted" style={{ margin: '8px 2px 0' }}>
                If MetaMask blocks auto-add (HTTP LAN RPC), add the network manually:
                Settings → Networks → Add a network manually. Then press the button above again.
              </p>
              <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={copyAll}>
                {copied === 'All' ? 'Copied all fields' : 'Copy all network fields'}
              </button>
              <CopyRow label="Network name" value={activeChain.name} copied={copied} onCopy={copy} />
              <CopyRow label="RPC URL" value={activeRpcUrl} copied={copied} onCopy={copy} />
              <CopyRow label="Chain ID" value={String(defaultChainId)} copied={copied} onCopy={copy} />
              <CopyRow label="Chain ID (hex)" value={hexId} copied={copied} onCopy={copy} />
              <CopyRow
                label="Currency symbol"
                value={activeChain.nativeCurrency.symbol}
                copied={copied}
                onCopy={copy}
              />
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string
  value: string
  copied: string | null
  onCopy: (label: string, value: string) => void
}) {
  return (
    <button
      type="button"
      className="wallet-option"
      onClick={() => onCopy(label, value)}
      title="Click to copy"
    >
      <span className="wallet-option-copy">
        <strong>{label}</strong>
        <small className="mono">{value}</small>
      </span>
      <span className="wallet-option-trailing">{copied === label ? 'ok' : 'copy'}</span>
    </button>
  )
}

function dedupeConnectors(connectors: readonly Connector[]) {
  const seen = new Set<string>()
  const out: Connector[] = []
  for (const c of connectors) {
    const key = `${c.id}:${c.name}`.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(c)
  }
  return out.sort((a, b) => rankProvider(a) - rankProvider(b))
}

function rankProvider(c: Connector) {
  const n = `${c.id} ${c.name}`.toLowerCase()
  if (n.includes('metamask')) return 0
  if (n.includes('walletconnect')) return 1
  if (n.includes('phantom')) return 2
  if (n.includes('tron')) return 3
  if (c.type === 'injected') return 4
  return 5
}

function prettyName(name: string) {
  if (/injected/i.test(name)) return 'Browser Wallet'
  return name
}

function providerHint(connector: Connector) {
  const n = `${connector.id} ${connector.name}`.toLowerCase()
  if (n.includes('walletconnect')) return 'Scan QR with mobile wallet'
  if (n.includes('metamask')) return 'MetaMask extension / app'
  if (n.includes('phantom')) return 'Phantom browser wallet'
  if (n.includes('tron')) return 'TronLink extension'
  if (connector.type === 'injected') return 'Detected in this browser'
  return connector.type
}
