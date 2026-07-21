import { useEffect, useState } from 'react'
import {
  useAccount,
  useBalance,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { stakeHubAbi } from '../abi/stakeHub'
import { STAKE_HUB_ADDRESS } from '../config/contracts'
import { defaultDelegateAmount, nativeSymbol } from '../config/token'
import { formatBnb, parseBnbInput } from '../lib/format'
import type { ValidatorRow } from '../hooks/useValidators'
import { resolveTxPhase, TxStatus } from './TxStatus'

type Props = {
  validator: ValidatorRow | null
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

const symbol = nativeSymbol

export function DelegateModal({ validator, open, onClose, onSuccess }: Props) {
  const { address, isConnected } = useAccount()
  const { data: balance } = useBalance({ address })
  const [amount, setAmount] = useState(defaultDelegateAmount)
  const [delegateVotePower, setDelegateVotePower] = useState(true)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (!open) return
    reset()
    setAmount(defaultDelegateAmount)
  }, [open, reset])

  const parsed = parseBnbInput(amount)
  const phase = resolveTxPhase({
    isPending,
    hash,
    isConfirming: receipt.isLoading,
    isSuccess: receipt.isSuccess,
    writeError: error,
    receiptError: receipt.isError,
    receiptStatus: receipt.data?.status,
  })

  if (!open || !validator) return null

  const canSubmit =
    isConnected && parsed !== null && parsed > 0n && phase === 'idle'

  function submit() {
    if (!parsed || !validator) return
    writeContract({
      address: STAKE_HUB_ADDRESS,
      abi: stakeHubAbi,
      functionName: 'delegate',
      args: [validator.operator, delegateVotePower],
      value: parsed,
    })
  }

  function finishSuccess() {
    onSuccess?.()
    onClose()
    reset()
    setAmount(defaultDelegateAmount)
  }

  const showTx = phase !== 'idle'

  return (
    <div className="modal-backdrop" onClick={showTx ? undefined : onClose}>
      <div className="modal modal-tx" onClick={(e) => e.stopPropagation()} role="dialog">
        {showTx ? (
          <TxStatus
            phase={phase}
            actionLabel={`Delegate to ${validator.moniker}`}
            successHint={`Delegated ${amount} ${symbol} to ${validator.moniker}.`}
            hash={hash}
            errorMessage={error?.message}
            onDone={finishSuccess}
            onRetry={() => reset()}
            onClose={onClose}
          />
        ) : (
          <>
            <div className="modal-head">
              <h2>Delegate to {validator.moniker}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                ✕
              </button>
            </div>

            <p className="muted mono">{validator.operator}</p>
            <p className="muted">
              Wallet balance: {formatBnb(balance?.value)} {symbol} · Total staked:{' '}
              {formatBnb(validator.totalPooledTBS)} {symbol}
            </p>

            <label className="field">
              <span>Amount ({symbol})</span>
              <div className="amount-wrap">
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="decimal"
                  placeholder="0.0"
                />
                <span className="amount-suffix">{symbol}</span>
              </div>
            </label>

            <label className="check">
              <input
                type="checkbox"
                checked={delegateVotePower}
                onChange={(e) => setDelegateVotePower(e.target.checked)}
              />
              Delegate voting power for governance
            </label>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={submit}>
                Delegate
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
