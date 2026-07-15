import { useMemo, useState } from 'react'
import type { Hex } from 'viem'
import { shortAddress } from '../lib/format'
import { txExplorerUrl } from '../lib/explorer'

export type TxPhase = 'idle' | 'signing' | 'pending' | 'success' | 'error' | 'reverted'

type Props = {
  phase: Exclude<TxPhase, 'idle'>
  actionLabel: string
  successHint?: string
  hash?: Hex | string
  errorMessage?: string
  onDone?: () => void
  onRetry?: () => void
  onClose?: () => void
}

export function TxStatus({
  phase,
  actionLabel,
  successHint,
  hash,
  errorMessage,
  onDone,
  onRetry,
  onClose,
}: Props) {
  const [copied, setCopied] = useState(false)
  const explorer = useMemo(() => (hash ? txExplorerUrl(String(hash)) : null), [hash])

  async function copyHash() {
    if (!hash) return
    try {
      await navigator.clipboard.writeText(String(hash))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore clipboard errors
    }
  }

  const tone =
    phase === 'success' ? 'ok' : phase === 'error' || phase === 'reverted' ? 'bad' : 'busy'

  const headline =
    phase === 'signing'
      ? 'Confirm in your wallet'
      : phase === 'pending'
        ? 'Waiting for confirmation'
        : phase === 'success'
          ? 'Confirmed on-chain'
          : phase === 'reverted'
            ? 'Transaction reverted'
            : 'Transaction failed'

  const detail =
    phase === 'signing'
      ? `Open your wallet and approve “${actionLabel}”.`
      : phase === 'pending'
        ? 'Broadcasted. Waiting for the block to include your tx.'
        : phase === 'success'
          ? successHint || `${actionLabel} completed successfully.`
          : errorMessage || 'The transaction did not go through. You can try again.'

  const step =
    phase === 'signing' ? 1 : phase === 'pending' ? 2 : phase === 'success' ? 3 : phase === 'reverted' ? 2 : 1

  return (
    <div className={`tx-panel tx-${tone}`}>
      <div className="tx-panel-top">
        <div className="tx-orb" aria-hidden>
          {tone === 'busy' ? <span className="tx-spinner" /> : null}
          {tone === 'ok' ? <span className="tx-glyph">✓</span> : null}
          {tone === 'bad' ? <span className="tx-glyph">!</span> : null}
        </div>
        <div>
          <p className="tx-kicker">{actionLabel}</p>
          <h3 className="tx-title">{headline}</h3>
          <p className="tx-detail">{detail}</p>
        </div>
      </div>

      <ol className="tx-track" aria-label="Transaction progress">
        <li className={step >= 1 ? (step > 1 || tone !== 'busy' ? 'done' : 'active') : ''}>
          <i />
          <span>Sign</span>
        </li>
        <li className={step >= 2 ? (step > 2 || phase === 'success' ? 'done' : phase === 'pending' ? 'active' : phase === 'reverted' ? 'failed' : '') : ''}>
          <i />
          <span>Confirm</span>
        </li>
        <li className={phase === 'success' ? 'done' : ''}>
          <i />
          <span>Done</span>
        </li>
      </ol>

      {hash ? (
        <div className="tx-hash-box">
          <div className="tx-hash-meta">
            <span>Tx hash</span>
            <code className="mono" title={String(hash)}>
              {shortAddress(String(hash), 8)}
            </code>
          </div>
          <p className="tx-hash-full mono">{String(hash)}</p>
          <div className="tx-hash-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyHash}>
              {copied ? 'Copied' : 'Copy hash'}
            </button>
            {explorer ? (
              <a className="btn btn-ghost btn-sm" href={explorer} target="_blank" rel="noreferrer">
                Open explorer
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="tx-wait-card">
          <span className="tx-pulse" />
          Waiting for wallet signature…
        </div>
      )}

      <div className="tx-actions">
        {(phase === 'signing' || phase === 'pending') && onClose ? (
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        ) : null}
        {phase === 'success' && onDone ? (
          <button type="button" className="btn btn-primary btn-lg" onClick={onDone}>
            Done
          </button>
        ) : null}
        {(phase === 'error' || phase === 'reverted') && (
          <>
            {onClose ? (
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Close
              </button>
            ) : null}
            {onRetry ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={onRetry}>
                Try again
              </button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

export function resolveTxPhase(opts: {
  isPending: boolean
  hash?: string
  isConfirming: boolean
  isSuccess: boolean
  writeError?: Error | null
  receiptError?: boolean
  receiptStatus?: 'success' | 'reverted'
}): TxPhase {
  if (opts.isSuccess || opts.receiptStatus === 'success') return 'success'
  if (opts.receiptStatus === 'reverted') return 'reverted'
  if (opts.writeError || opts.receiptError) return 'error'
  if (opts.hash || opts.isConfirming) return 'pending'
  if (opts.isPending) return 'signing'
  return 'idle'
}
