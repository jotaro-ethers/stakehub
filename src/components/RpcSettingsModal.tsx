import { useEffect, useMemo, useState } from 'react'
import {
  clearNetworkConfig,
  getDefaultNetworkConfig,
  hasCustomNetworkConfig,
  loadNetworkConfig,
  saveNetworkConfig,
  type NetworkConfig,
  validateNetworkConfig,
} from '../config/network'
import { activeRpcUrl } from '../config/wagmi'
import { fetchChainIdFromRpc, networkIdentityFromChainId } from '../lib/rpc'
import { ModalPortal } from './ModalPortal'

type Props = {
  open: boolean
  onClose: () => void
}

export function RpcSettingsModal({ open, onClose }: Props) {
  const [form, setForm] = useState<NetworkConfig>(() => loadNetworkConfig())
  const [savedFlash, setSavedFlash] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [detectError, setDetectError] = useState<string | null>(null)
  const [detected, setDetected] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(loadNetworkConfig())
    setSavedFlash(false)
    setDetectError(null)
    setDetected(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  const error = useMemo(() => validateNetworkConfig(form), [form])
  const custom = hasCustomNetworkConfig()

  if (!open) return null

  function update<K extends keyof NetworkConfig>(key: K, value: string) {
    setForm((prev) => ({
      ...prev,
      [key]: key === 'chainId' ? Number(value || 0) : value,
    }))
    if (key === 'rpcUrl') {
      setDetected(false)
      setDetectError(null)
    }
  }

  async function importFromRpc() {
    const url = form.rpcUrl.trim()
    if (!url) {
      setDetectError('Enter an RPC URL first')
      return
    }
    setDetecting(true)
    setDetectError(null)
    try {
      const chainId = await fetchChainIdFromRpc(url)
      const identity = networkIdentityFromChainId(chainId, {
        chainName: form.chainName,
        nativeSymbol: form.nativeSymbol,
      })
      setForm((prev) => ({
        ...prev,
        rpcUrl: url,
        chainId,
        chainName: identity.chainName,
        nativeSymbol: identity.nativeSymbol,
      }))
      setDetected(true)
    } catch (e) {
      setDetectError((e as Error)?.message || 'Could not read network from RPC')
      setDetected(false)
    } finally {
      setDetecting(false)
    }
  }

  async function applyAndReload(next: NetworkConfig | null) {
    if (next) {
      let toSave = {
        ...next,
        rpcUrl: next.rpcUrl.trim(),
        chainName: next.chainName.trim(),
        nativeSymbol: next.nativeSymbol.trim(),
        explorerUrl: next.explorerUrl.trim(),
      }
      try {
        setDetecting(true)
        setDetectError(null)
        const chainId = await fetchChainIdFromRpc(toSave.rpcUrl)
        const identity = networkIdentityFromChainId(chainId, {
          chainName: toSave.chainName,
          nativeSymbol: toSave.nativeSymbol,
        })
        toSave = {
          ...toSave,
          chainId,
          chainName: identity.chainName,
          nativeSymbol: identity.nativeSymbol,
        }
        setForm(toSave)
      } catch (e) {
        setDetectError((e as Error)?.message || 'Could not read network from RPC')
        setDetecting(false)
        return
      } finally {
        setDetecting(false)
      }
      const err = validateNetworkConfig(toSave)
      if (err) return
      saveNetworkConfig(toSave)
    } else {
      clearNetworkConfig()
    }
    setSavedFlash(true)
    window.setTimeout(() => {
      window.location.reload()
    }, 350)
  }

  return (
    <ModalPortal>
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="sheet sheet-settings"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rpc-settings-title"
        >
          <header className="sheet-head">
            <div>
              <p className="sheet-kicker">Network</p>
              <h2 id="rpc-settings-title">Network settings</h2>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              ✕
            </button>
          </header>

          <div className="sheet-body">
            <p className="muted settings-intro">
              Paste an RPC URL and import chain details automatically. Changes are saved in this
              browser and take effect after reload.
            </p>

            <div className="settings-current">
              <span>Active RPC</span>
              <code className="mono">{activeRpcUrl}</code>
              {custom ? <em className="badge-custom">Custom</em> : <em className="badge-env">Default</em>}
            </div>

            <section className="sheet-section">
              <div className="sheet-section-title">
                <h3>Endpoint</h3>
                <span>JSON-RPC</span>
              </div>
              <label className="field compact">
                <span>RPC URL</span>
                <input
                  className="mono"
                  value={form.rpcUrl}
                  onChange={(e) => update('rpcUrl', e.target.value)}
                  placeholder="https://tbs-testnet.tbchat.io/api/rpc"
                  spellCheck={false}
                />
              </label>
              <label className="field compact">
                <span>Explorer URL (optional)</span>
                <input
                  className="mono"
                  value={form.explorerUrl}
                  onChange={(e) => update('explorerUrl', e.target.value)}
                  placeholder="https://…"
                  spellCheck={false}
                />
              </label>
              <button
                className="btn btn-ghost"
                type="button"
                style={{ width: '100%' }}
                disabled={detecting || savedFlash}
                onClick={() => void importFromRpc()}
              >
                {detecting ? 'Importing…' : 'Import from RPC'}
              </button>
              {detectError ? <p className="error-inline">{detectError}</p> : null}
              {detected && !detectError ? (
                <p className="settings-saved">Imported chain id {form.chainId}</p>
              ) : null}
            </section>

            <section className="sheet-section">
              <div className="sheet-section-title">
                <h3>Chain</h3>
                <span>From RPC</span>
              </div>
              <div className="form-row">
                <label className="field compact">
                  <span>Chain ID</span>
                  <input
                    value={String(form.chainId || '')}
                    readOnly
                    className="mono"
                    title="Filled by Import from RPC"
                  />
                </label>
                <label className="field compact">
                  <span>Name</span>
                  <input
                    value={form.chainName}
                    onChange={(e) => update('chainName', e.target.value)}
                  />
                </label>
                <label className="field compact">
                  <span>Symbol</span>
                  <input
                    value={form.nativeSymbol}
                    onChange={(e) => update('nativeSymbol', e.target.value)}
                  />
                </label>
              </div>
            </section>

            {error ? <p className="error-inline">{error}</p> : null}
            {savedFlash ? <p className="settings-saved">Saved. Reloading…</p> : null}
          </div>

          <footer className="sheet-foot sheet-foot-spread">
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => void applyAndReload(null)}
              disabled={savedFlash || detecting}
            >
              Reset to defaults
            </button>
            <div className="sheet-foot-right">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  setForm(getDefaultNetworkConfig())
                  setDetected(false)
                  setDetectError(null)
                }}
                disabled={savedFlash || detecting}
              >
                Load defaults
              </button>
              <button
                className="btn btn-primary btn-lg"
                type="button"
                disabled={Boolean(error) || savedFlash || detecting}
                onClick={() => void applyAndReload(form)}
              >
                {detecting ? 'Checking RPC…' : 'Save & Reload'}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </ModalPortal>
  )
}
