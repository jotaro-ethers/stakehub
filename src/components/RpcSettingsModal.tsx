import { useEffect, useMemo, useState } from 'react'
import {
  clearNetworkConfig,
  getEnvNetworkDefaults,
  hasCustomNetworkConfig,
  loadNetworkConfig,
  saveNetworkConfig,
  type NetworkConfig,
  validateNetworkConfig,
} from '../config/network'
import { activeRpcUrl } from '../config/wagmi'
import { ModalPortal } from './ModalPortal'

type Props = {
  open: boolean
  onClose: () => void
}

export function RpcSettingsModal({ open, onClose }: Props) {
  const [form, setForm] = useState<NetworkConfig>(() => loadNetworkConfig())
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(loadNetworkConfig())
    setSavedFlash(false)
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
  }

  function applyAndReload(next: NetworkConfig | null) {
    if (next) {
      const err = validateNetworkConfig(next)
      if (err) return
      saveNetworkConfig({
        ...next,
        rpcUrl: next.rpcUrl.trim(),
        chainName: next.chainName.trim(),
        nativeSymbol: next.nativeSymbol.trim(),
        explorerUrl: next.explorerUrl.trim(),
      })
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
            <p className="sheet-kicker">Network · local override</p>
            <h2 id="rpc-settings-title">RPC Settings</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="sheet-body">
          <p className="muted settings-intro">
            Values are saved in this browser and override <span className="mono">.env</span>. Saving
            reloads the app so wagmi reconnects to the new endpoint.
          </p>

          <div className="settings-current">
            <span>Active RPC</span>
            <code className="mono">{activeRpcUrl}</code>
            {custom ? <em className="badge-custom">Custom</em> : <em className="badge-env">From env</em>}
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
                placeholder="http://127.0.0.1:8575/api/rpc"
                spellCheck={false}
              />
            </label>
            <label className="field compact">
              <span>Explorer URL (optional)</span>
              <input
                className="mono"
                value={form.explorerUrl}
                onChange={(e) => update('explorerUrl', e.target.value)}
                placeholder="http://127.0.0.1:9100"
                spellCheck={false}
              />
            </label>
          </section>

          <section className="sheet-section">
            <div className="sheet-section-title">
              <h3>Chain</h3>
              <span>Identity</span>
            </div>
            <div className="form-row">
              <label className="field compact">
                <span>Chain ID</span>
                <input
                  value={String(form.chainId || '')}
                  onChange={(e) => update('chainId', e.target.value)}
                  inputMode="numeric"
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
            onClick={() => applyAndReload(null)}
            disabled={savedFlash}
          >
            Reset to .env
          </button>
          <div className="sheet-foot-right">
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => setForm(getEnvNetworkDefaults())}
              disabled={savedFlash}
            >
              Load defaults
            </button>
            <button
              className="btn btn-primary btn-lg"
              type="button"
              disabled={Boolean(error) || savedFlash}
              onClick={() => applyAndReload(form)}
            >
              Save & Reload
            </button>
          </div>
        </footer>
      </div>
    </div>
    </ModalPortal>
  )
}
