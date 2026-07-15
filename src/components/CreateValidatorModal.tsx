import { useEffect, useMemo, useState } from 'react'
import {
  useAccount,
  useBalance,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { isAddress, type Hex } from 'viem'
import { stakeHubAbi } from '../abi/stakeHub'
import { STAKE_HUB_ADDRESS } from '../config/contracts'
import { createValidatorAmountDefault, nativeSymbol } from '../config/token'
import { formatBnb, parseBnbInput } from '../lib/format'
import { validateMoniker } from '../lib/moniker'
import { validateWebsite } from '../lib/website'
import { resolveTxPhase, TxStatus } from './TxStatus'

type Props = {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

const symbol = nativeSymbol

const initialForm = {
  consensusAddress: '',
  voteAddress: '',
  blsProof: '',
  rate: '1000',
  maxRate: '2000',
  maxChangeRate: '500',
  moniker: '',
  identity: '',
  website: '',
  details: '',
  amount: createValidatorAmountDefault,
}

function isHexBytes(value: string) {
  return /^0x[0-9a-fA-F]*$/.test(value.trim()) && value.trim().length % 2 === 0
}

export function CreateValidatorModal({ open, onClose, onSuccess }: Props) {
  const { isConnected } = useAccount()
  const { address } = useAccount()
  const { data: balance } = useBalance({ address })
  const [form, setForm] = useState(initialForm)
  const [attempted, setAttempted] = useState(false)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    reset()
    setAttempted(false)
    setForm({ ...initialForm, amount: createValidatorAmountDefault })
  }, [open, reset])

  const parsedAmount = useMemo(() => parseBnbInput(form.amount), [form.amount])

  const validationError = useMemo(() => {
    if (!isConnected) return 'Connect a wallet first'
    if (!form.consensusAddress.trim() || !isAddress(form.consensusAddress.trim())) {
      return 'Invalid consensus address'
    }
    if (!isHexBytes(form.voteAddress) || form.voteAddress.trim() === '0x') {
      return 'voteAddress must be 0x-hex bytes'
    }
    if (!isHexBytes(form.blsProof) || form.blsProof.trim() === '0x') {
      return 'blsProof must be 0x-hex bytes'
    }
    const monikerError = validateMoniker(form.moniker)
    if (monikerError) return monikerError
    const websiteError = validateWebsite(form.website)
    if (websiteError) return websiteError
    const rate = Number(form.rate)
    const maxRate = Number(form.maxRate)
    const maxChangeRate = Number(form.maxChangeRate)
    if (![rate, maxRate, maxChangeRate].every((n) => Number.isInteger(n) && n >= 0)) {
      return 'Commission must be non-negative integers (10000 = 100%)'
    }
    if (rate > maxRate || maxChangeRate > maxRate) {
      return 'rate / maxChangeRate cannot exceed maxRate'
    }
    if (parsedAmount === null || parsedAmount <= 0n) return `Invalid ${symbol} amount`
    return null
  }, [form, isConnected, parsedAmount])

  const phase = resolveTxPhase({
    isPending,
    hash,
    isConfirming: receipt.isLoading,
    isSuccess: receipt.isSuccess,
    writeError: error,
    receiptError: receipt.isError,
    receiptStatus: receipt.data?.status,
  })

  if (!open) return null

  function update<K extends keyof typeof initialForm>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function submit() {
    setAttempted(true)
    if (validationError || parsedAmount === null) return
    writeContract({
      address: STAKE_HUB_ADDRESS,
      abi: stakeHubAbi,
      functionName: 'createValidator',
      args: [
        form.consensusAddress.trim() as `0x${string}`,
        form.voteAddress.trim() as Hex,
        form.blsProof.trim() as Hex,
        {
          rate: BigInt(form.rate),
          maxRate: BigInt(form.maxRate),
          maxChangeRate: BigInt(form.maxChangeRate),
        },
        {
          moniker: form.moniker.trim(),
          identity: form.identity.trim(),
          website: form.website.trim(),
          details: form.details.trim(),
        },
      ],
      value: parsedAmount,
      gas: 10_000_000n,
    })
  }

  function finishSuccess() {
    onSuccess?.()
    onClose()
    reset()
    setAttempted(false)
    setForm({ ...initialForm, amount: createValidatorAmountDefault })
  }

  const showTx = phase !== 'idle'
  const consensusFieldError =
    form.consensusAddress.trim() && !isAddress(form.consensusAddress.trim())
      ? 'Invalid consensus address'
      : null
  const voteFieldError =
    form.voteAddress.trim() &&
    (!isHexBytes(form.voteAddress) || form.voteAddress.trim() === '0x')
      ? 'Must be 0x-hex bytes'
      : null
  const blsFieldError =
    form.blsProof.trim() && (!isHexBytes(form.blsProof) || form.blsProof.trim() === '0x')
      ? 'Must be 0x-hex bytes'
      : null

  return (
    <div className="modal-backdrop" onClick={showTx ? undefined : onClose}>
      <div
        className={`sheet ${showTx ? 'sheet-tx' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-validator-title"
      >
        <header className="sheet-head">
          <div>
            <p className="sheet-kicker">StakeHub · Operator = your wallet</p>
            <h2 id="create-validator-title">{showTx ? 'Transaction' : 'Create Validator'}</h2>
          </div>
          <button className="icon-btn" onClick={showTx ? (phase === 'success' ? finishSuccess : onClose) : onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {showTx ? (
          <div className="sheet-body sheet-body-tx">
            <TxStatus
              phase={phase}
              actionLabel="Create validator"
              successHint={`Validator “${form.moniker || 'new'}” is registered. Deposit ${form.amount} ${symbol}.`}
              hash={hash}
              errorMessage={error?.message || (receipt.isError ? 'Receipt failed' : undefined)}
              onDone={finishSuccess}
              onRetry={() => {
                reset()
              }}
              onClose={onClose}
            />
          </div>
        ) : (
          <>
            <div className="sheet-body">
              <section className="sheet-section">
                <div className="sheet-section-title">
                  <h3>Keys</h3>
                  <span>Consensus + BLS</span>
                </div>
                <label className="field compact">
                  <span>Consensus address</span>
                  <input
                    value={form.consensusAddress}
                    onChange={(e) => update('consensusAddress', e.target.value)}
                    placeholder="0x…"
                    className="mono"
                    spellCheck={false}
                  />
                  {consensusFieldError ? (
                    <small className="field-error">{consensusFieldError}</small>
                  ) : null}
                </label>
                <div className="form-row-2">
                  <label className="field compact">
                    <span>Vote address</span>
                    <textarea
                      value={form.voteAddress}
                      onChange={(e) => update('voteAddress', e.target.value)}
                      placeholder="0x… BLS pubkey"
                      rows={3}
                      className="mono"
                      spellCheck={false}
                    />
                    {voteFieldError ? <small className="field-error">{voteFieldError}</small> : null}
                  </label>
                  <label className="field compact">
                    <span>BLS proof</span>
                    <textarea
                      value={form.blsProof}
                      onChange={(e) => update('blsProof', e.target.value)}
                      placeholder="0x… signature proof"
                      rows={3}
                      className="mono"
                      spellCheck={false}
                    />
                    {blsFieldError ? <small className="field-error">{blsFieldError}</small> : null}
                  </label>
                </div>
              </section>

              <section className="sheet-section">
                <div className="sheet-section-title">
                  <h3>Commission</h3>
                  <span>10000 = 100%</span>
                </div>
                <div className="form-row">
                  <label className="field compact">
                    <span>Rate</span>
                    <input value={form.rate} onChange={(e) => update('rate', e.target.value)} />
                  </label>
                  <label className="field compact">
                    <span>Max rate</span>
                    <input value={form.maxRate} onChange={(e) => update('maxRate', e.target.value)} />
                  </label>
                  <label className="field compact">
                    <span>Max change</span>
                    <input
                      value={form.maxChangeRate}
                      onChange={(e) => update('maxChangeRate', e.target.value)}
                    />
                  </label>
                </div>
              </section>

              <section className="sheet-section">
                <div className="sheet-section-title">
                  <h3>Profile</h3>
                  <span>Public metadata</span>
                </div>
                <div className="form-row-2">
                  <label className="field compact">
                    <span>Moniker</span>
                    <input
                      value={form.moniker}
                      onChange={(e) => update('moniker', e.target.value)}
                      placeholder="TBSVDT1"
                      maxLength={9}
                      spellCheck={false}
                      autoCapitalize="off"
                    />
                    {form.moniker && validateMoniker(form.moniker) ? (
                      <small className="field-error">{validateMoniker(form.moniker)}</small>
                    ) : null}
                  </label>
                  <label className="field compact">
                    <span>Website</span>
                    <input
                      value={form.website}
                      onChange={(e) => update('website', e.target.value)}
                      placeholder="https://example.com"
                      spellCheck={false}
                    />
                    {form.website && validateWebsite(form.website) ? (
                      <small className="field-error">{validateWebsite(form.website)}</small>
                    ) : null}
                  </label>
                </div>
                <div className="form-row-2">
                  <label className="field compact">
                    <span>Identity</span>
                    <input
                      value={form.identity}
                      onChange={(e) => update('identity', e.target.value)}
                    />
                  </label>
                  <label className="field compact">
                    <span>Details</span>
                    <input
                      value={form.details}
                      onChange={(e) => update('details', e.target.value)}
                      placeholder="Short description"
                    />
                  </label>
                </div>
              </section>

              <section className="sheet-section deposit">
                <div className="sheet-section-title">
                  <h3>Deposit</h3>
                  <span>
                    Balance {formatBnb(balance?.value)} {symbol}
                  </span>
                </div>
                <label className="field compact deposit-field">
                  <span>Self-delegation + lock ({symbol})</span>
                  <div className="amount-wrap">
                    <input
                      value={form.amount}
                      onChange={(e) => update('amount', e.target.value)}
                      inputMode="decimal"
                    />
                    <span className="amount-suffix">{symbol}</span>
                  </div>
                </label>
              </section>

              {attempted && validationError ? (
                <p className="error-inline">{validationError}</p>
              ) : null}
            </div>

            <footer className="sheet-foot">
              <button className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                className="btn btn-primary btn-lg"
                disabled={isPending}
                onClick={submit}
              >
                Create · {form.amount || '—'} {symbol}
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}
