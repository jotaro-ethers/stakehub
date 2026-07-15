import { useCallback, useState } from 'react'
import { useReadContract } from 'wagmi'
import { stakeHubAbi } from './abi/stakeHub'
import { DelegateModal } from './components/DelegateModal'
import { CreateValidatorModal } from './components/CreateValidatorModal'
import { CliBackdrop } from './components/CliBackdrop'
import { Header } from './components/Header'
import { NeonCursor } from './components/NeonCursor'
import { MyStakingPanel } from './components/MyStakingPanel'
import { UndelegateModal } from './components/UndelegateModal'
import { ValidatorTable } from './components/ValidatorTable'
import { STAKE_HUB_ADDRESS } from './config/contracts'
import { useMyDelegations } from './hooks/useMyDelegations'
import { useValidators, type ValidatorRow } from './hooks/useValidators'
import type { DelegationRow } from './hooks/useMyDelegations'
import { activeChain } from './config/wagmi'
import { formatUnbondSeconds, formatBnb } from './lib/format'
import './App.css'

const symbol = activeChain.nativeCurrency.symbol

type Tab = 'validators' | 'my-staking'

export default function App() {
  const [tab, setTab] = useState<Tab>('validators')
  const [delegateTarget, setDelegateTarget] = useState<ValidatorRow | null>(null)
  const [undelegateTarget, setUndelegateTarget] = useState<DelegationRow | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const {
    validators,
    totalLength,
    isLoading: validatorsLoading,
    isError: validatorsError,
    error: validatorsErrorObj,
    refetch: refetchValidators,
  } = useValidators()
  const {
    delegations,
    isLoading: delegationsLoading,
    refetch: refetchDelegations,
  } = useMyDelegations(validators)

  const unbondQuery = useReadContract({
    address: STAKE_HUB_ADDRESS,
    abi: stakeHubAbi,
    functionName: 'unbondPeriod',
  })

  const minDelegationQuery = useReadContract({
    address: STAKE_HUB_ADDRESS,
    abi: stakeHubAbi,
    functionName: 'minDelegationBNBChange',
  })

  const refreshAll = useCallback(async () => {
    await refetchValidators()
    await refetchDelegations()
  }, [refetchValidators, refetchDelegations])

  return (
    <div className="app-shell">
      <CliBackdrop />
      <NeonCursor />
      <Header tab={tab} onTabChange={setTab} />

      <main className="main">
        <section className="hero-strip">
          <div>
            <p className="cli-kicker">vdt stake --chain {activeChain.name}</p>
            <h1>Stake {symbol} on {activeChain.name}</h1>
            <p>
              Delegate to validators through the StakeHub system contract
              <span className="mono"> {STAKE_HUB_ADDRESS}</span>.
            </p>
          </div>
          <div className="stat-row">
            <div className="stat">
              <span className="stat-label">Unbonding</span>
              <span className="stat-value">{formatUnbondSeconds(unbondQuery.data as bigint | undefined)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Min change</span>
              <span className="stat-value">{formatBnb(minDelegationQuery.data as bigint | undefined)} {symbol}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Validators</span>
              <span className="stat-value">
                {totalLength?.toString() ?? validators.length}
              </span>
            </div>
          </div>
        </section>

        {tab === 'validators' ? (
          <ValidatorTable
            validators={validators}
            isLoading={validatorsLoading}
            isError={validatorsError}
            errorMessage={validatorsErrorObj?.message}
            onDelegate={setDelegateTarget}
            onCreateValidator={() => setCreateOpen(true)}
            onRefresh={refreshAll}
          />
        ) : (
          <MyStakingPanel
            validators={validators}
            delegations={delegations}
            isLoading={validatorsLoading || delegationsLoading}
            onUndelegate={setUndelegateTarget}
            onRefresh={refreshAll}
          />
        )}
      </main>

      <DelegateModal
        open={Boolean(delegateTarget)}
        validator={delegateTarget}
        onClose={() => setDelegateTarget(null)}
        onSuccess={refreshAll}
      />
      <UndelegateModal
        open={Boolean(undelegateTarget)}
        delegation={undelegateTarget}
        onClose={() => setUndelegateTarget(null)}
        onSuccess={refreshAll}
      />
      <CreateValidatorModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={refreshAll}
      />
    </div>
  )
}
