const LINE_A = [
  'tbs-chain> stakehub status --alive',
  'rpc://172.28.3.167 eth_blockNumber => 0x…',
  'validate createValidator --deposit ready',
  'delegate --to operator --amount 1 TBS',
  'sync validators[] ok · commission check pass',
  'wallet_switchEthereumChain chainId=55055',
].join('   ···   ')

const LINE_B = [
  'GET /api/rpc 200',
  'StakeHub@0x…2002',
  'unbondPeriod cached',
  'credit balance synced',
  'tx pending → mined',
  'TBS CHAIN · BLOCKCHAIN NETWORK',
].join('   ///   ')

const LINE_C = Array.from({ length: 48 }, (_, i) =>
  (0x20 + ((i * 7) % 90)).toString(16).padStart(2, '0'),
).join(' ')

export function CliBackdrop() {
  return (
    <div className="cli-backdrop" aria-hidden>
      <div className="cli-marquee cli-marquee-a">
        <span>{LINE_A}</span>
        <span>{LINE_A}</span>
      </div>
      <div className="cli-marquee cli-marquee-b">
        <span>{LINE_B}</span>
        <span>{LINE_B}</span>
      </div>
      <div className="cli-marquee cli-marquee-c">
        <span>{LINE_C}</span>
        <span>{LINE_C}</span>
      </div>
      <div className="cli-grid" />
      <div className="cli-vignette" />
    </div>
  )
}
