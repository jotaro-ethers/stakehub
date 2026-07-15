import { useAccount, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { stakeHubAbi } from '../abi/stakeHub'
import { STAKE_HUB_ADDRESS } from '../config/contracts'
import { nativeSymbol } from '../config/token'
import { formatBnb, formatCommission, shortAddress } from '../lib/format'
import type { DelegationRow } from '../hooks/useMyDelegations'
import type { ValidatorRow } from '../hooks/useValidators'
import { resolveTxPhase, TxStatus } from './TxStatus'

type Props = {
  validators: ValidatorRow[]
  delegations: DelegationRow[]
  isLoading: boolean
  onUndelegate: (row: DelegationRow) => void
  onRefresh: () => void
}

const symbol = nativeSymbol

export function MyStakingPanel({
  validators,
  delegations,
  isLoading,
  onUndelegate,
  onRefresh,
}: Props) {
  const { isConnected } = useAccount()
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash })

  const phase = resolveTxPhase({
    isPending,
    hash,
    isConfirming: receipt.isLoading,
    isSuccess: receipt.isSuccess,
    writeError: error,
    receiptError: receipt.isError,
    receiptStatus: receipt.data?.status,
  })

  if (!isConnected) {
    return (
      <div className="empty-state">
        <h2>Connect a wallet</h2>
        <p>View and manage your StakeHub delegations after connecting.</p>
      </div>
    )
  }

  if (isLoading) {
    return <div className="empty-state">Loading your stakes…</div>
  }

  if (delegations.length === 0) {
    return (
      <div className="empty-state">
        <h2>No active stakes</h2>
        <p>
          Delegate {symbol} to one of {validators.length} validators on this network to get started.
        </p>
      </div>
    )
  }

  const totalStaked = delegations.reduce((acc, d) => acc + d.pooledBnb, 0n)
  const totalLocked = delegations.reduce((acc, d) => acc + d.lockedBnb, 0n)
  const showTx = phase !== 'idle'

  function finishClaim() {
    onRefresh()
    reset()
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>My Staking</h2>
          <p className="muted">
            Staked {formatBnb(totalStaked)} {symbol} · Locked in unbonding {formatBnb(totalLocked)}{' '}
            {symbol}
          </p>
        </div>
        <button className="btn btn-ghost" onClick={onRefresh}>
          Refresh
        </button>
      </div>

      {showTx ? (
        <div className="panel-tx">
          <TxStatus
            phase={phase}
            actionLabel="Claim stakes"
            successHint={`Claim completed. ${symbol} should appear in your wallet.`}
            hash={hash}
            errorMessage={error?.message}
            onDone={finishClaim}
            onRetry={() => reset()}
            onClose={() => reset()}
          />
        </div>
      ) : null}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Validator</th>
              <th>Staked</th>
              <th>Unbonding</th>
              <th>Claimable reqs</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {delegations.map((row) => (
              <tr key={row.validator.operator}>
                <td>
                  <div className="val-name">{row.validator.moniker}</div>
                  <div className="muted mono">{shortAddress(row.validator.operator)}</div>
                  <div className="muted">Commission {formatCommission(row.validator.commissionRate)}</div>
                </td>
                <td>
                  {formatBnb(row.pooledBnb)} {symbol}
                </td>
                <td>
                  {formatBnb(row.lockedBnb)} {symbol}
                </td>
                <td>{row.claimable.toString()}</td>
                <td className="row-actions">
                  {row.shares > 0n ? (
                    <button className="btn btn-ghost" onClick={() => onUndelegate(row)}>
                      Undelegate
                    </button>
                  ) : null}
                  {row.claimable > 0n ? (
                    <button
                      className="btn btn-primary"
                      disabled={showTx}
                      onClick={() =>
                        writeContract({
                          address: STAKE_HUB_ADDRESS,
                          abi: stakeHubAbi,
                          functionName: 'claim',
                          args: [row.validator.operator, 0n],
                        })
                      }
                    >
                      Claim
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
