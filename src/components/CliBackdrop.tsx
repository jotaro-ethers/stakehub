const LINE_A = [
  'tbs-testnet · stakehub ready',
  'validators sync ok',
  'delegate · undelegate · claim',
  'chain 55056',
  'TBS Testnet',
].join('   ···   ')

const LINE_B = [
  'StakeHub live',
  'unbond period cached',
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
