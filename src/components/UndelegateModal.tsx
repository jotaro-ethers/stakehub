import { useEffect, useState } from 'react'
import {
  useAccount,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { formatEther } from 'viem'
import { stakeCreditAbi } from '../abi/stakeCredit'
import { stakeHubAbi } from '../abi/stakeHub'
import { STAKE_HUB_ADDRESS } from '../config/contracts'
import { nativeSymbol } from '../config/token'
import { formatBnb, parseBnbInput } from '../lib/format'
import type { DelegationRow } from '../hooks/useMyDelegations'
import { resolveTxPhase, TxStatus } from './TxStatus'

type Props = {
  delegation: DelegationRow | null
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

const symbol = nativeSymbol

export function UndelegateModal({ delegation, open, onClose, onSuccess }: Props) {
  const { address, isConnected } = useAccount()
  const [amount, setAmount] = useState('')
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash })

  const parsedBnb = parseBnbInput(amount)

  const sharesQuery = useReadContract({
    address: delegation?.validator.credit,
    abi: stakeCreditAbi,
    functionName: 'getSharesByPooledTBS',
    args: parsedBnb !== null ? [parsedBnb] : undefined,
    query: { enabled: open && parsedBnb !== null && parsedBnb > 0n },
  })

  useEffect(() => {
    if (!open || !delegation) return
    reset()
    setAmount(formatEther(delegation.pooledTbs))
  }, [open, delegation, reset])

  const shares = sharesQuery.data as bigint | undefined
  const phase = resolveTxPhase({
    isPending,
    hash,
    isConfirming: receipt.isLoading,
    isSuccess: receipt.isSuccess,
    writeError: error,
    receiptError: receipt.isError,
    receiptStatus: receipt.data?.status,
  })

  if (!open || !delegation) return null

  const canSubmit =
    isConnected &&
    Boolean(address) &&
    shares !== undefined &&
    shares > 0n &&
    shares <= delegation.shares &&
    phase === 'idle'

  function submit() {
    if (shares === undefined || shares === 0n || !delegation) return
    writeContract({
      address: STAKE_HUB_ADDRESS,
      abi: stakeHubAbi,
      functionName: 'undelegate',
      args: [delegation.validator.operator, shares],
    })
  }

  function finishSuccess() {
    onSuccess?.()
    onClose()
    reset()
  }

  const showTx = phase !== 'idle'

  return (
    <div className="modal-backdrop" onClick={showTx ? undefined : onClose}>
      <div className="modal modal-tx" onClick={(e) => e.stopPropagation()} role="dialog">
        {showTx ? (
          <TxStatus
            phase={phase}
            actionLabel={`Undelegate from ${delegation.validator.moniker}`}
            successHint={`${amount} ${symbol} entered unbonding. Claim after the unlock period.`}
            hash={hash}
            errorMessage={error?.message}
            onDone={finishSuccess}
            onRetry={() => reset()}
            onClose={onClose}
          />
        ) : (
          <>
            <div className="modal-head">
              <h2>Undelegate from {delegation.validator.moniker}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                ✕
              </button>
            </div>

            <p className="muted">
              Staked: {formatBnb(delegation.pooledTbs)} {symbol} · After undelegate, {symbol} unlocks
              after the unbonding period before you can claim.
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

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={submit}>
                Undelegate
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
