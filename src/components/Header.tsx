import { useState } from 'react'
import { ConnectButton } from './ConnectButton'
import { RpcSettingsModal } from './RpcSettingsModal'
import { activeChain, activeRpcUrl } from '../config/wagmi'
import { hasCustomNetworkConfig } from '../config/network'
import tbsLogo from '../assets/images/tbs-chain-logo.png'

type Tab = 'validators' | 'my-staking'

type HeaderProps = {
  tab: Tab
  onTabChange: (tab: Tab) => void
}

export function Header({ tab, onTabChange }: HeaderProps) {
  const [rpcOpen, setRpcOpen] = useState(false)
  const custom = hasCustomNetworkConfig()

  return (
    <>
      <header className="header">
        <div className="brand">
          <span className="brand-logo-wrap">
            <img className="brand-logo" src={tbsLogo} alt="TBS Chain" width={64} height={64} />
          </span>
          <div>
            <div className="brand-name">TBS Chain</div>
            <div className="brand-sub">StakeHub</div>
          </div>
        </div>

        <nav className="tabs" aria-label="Primary">
          <button
            className={tab === 'validators' ? 'tab active' : 'tab'}
            onClick={() => onTabChange('validators')}
          >
            Validators
          </button>
          <button
            className={tab === 'my-staking' ? 'tab active' : 'tab'}
            onClick={() => onTabChange('my-staking')}
          >
            My Staking
          </button>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className={`chip ${custom ? 'active chip-rpc' : 'chip-rpc'}`}
            title={activeRpcUrl}
            onClick={() => setRpcOpen(true)}
          >
            {activeChain.name}
            <span className="chip-gear" aria-hidden>
              ::
            </span>
          </button>
          <ConnectButton />
        </div>
      </header>

      <RpcSettingsModal open={rpcOpen} onClose={() => setRpcOpen(false)} />
    </>
  )
}
