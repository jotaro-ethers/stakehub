import { activeChain } from '../config/wagmi'
import { formatBnb, formatCommission, shortAddress } from '../lib/format'
import type { ValidatorRow } from '../hooks/useValidators'

const symbol = activeChain.nativeCurrency.symbol

type Props = {
  validators: ValidatorRow[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onDelegate: (validator: ValidatorRow) => void
  onCreateValidator: () => void
  onRefresh: () => void
}

export function ValidatorTable({
  validators,
  isLoading,
  isError,
  errorMessage,
  onDelegate,
  onCreateValidator,
  onRefresh,
}: Props) {
  if (isLoading) {
    return <div className="empty-state">Loading validators from StakeHub…</div>
  }

  if (isError) {
    return (
      <div className="empty-state">
        <h2>Could not load validators</h2>
        <p className="error-inline">{errorMessage || 'RPC request failed'}</p>
        <button className="btn btn-primary" onClick={onRefresh}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Validators</h2>
          <p className="muted">{validators.length} validators on {activeChain.name}</p>
        </div>
        <div className="panel-actions">
          <button className="btn btn-ghost" onClick={onRefresh}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={onCreateValidator}>
            Create Validator
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Validator</th>
              <th>Total staked</th>
              <th>Commission</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {validators.map((v) => (
              <tr key={v.operator}>
                <td>
                  <div className="val-name">{v.moniker}</div>
                  <div className="muted mono">{shortAddress(v.operator)}</div>
                  {v.website ? (
                    <a className="link" href={normalizeUrl(v.website)} target="_blank" rel="noreferrer">
                      Website
                    </a>
                  ) : null}
                </td>
                <td>{formatBnb(v.totalPooledBNB)} {symbol}</td>
                <td>{formatCommission(v.commissionRate)}</td>
                <td>
                  <span className={v.jailed ? 'status bad' : 'status ok'}>
                    {v.jailed ? 'Jailed' : 'Active'}
                  </span>
                </td>
                <td>
                  <button
                    className="btn btn-primary"
                    disabled={v.jailed}
                    onClick={() => onDelegate(v)}
                  >
                    Delegate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function normalizeUrl(url: string) {
  if (/^https?:\/\//i.test(url)) return url
  return `https://${url}`
}
