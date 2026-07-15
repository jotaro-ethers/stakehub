type Props = {
  name: string
  id?: string
}

export function WalletIcon({ name, id = '' }: Props) {
  const key = `${id} ${name}`.toLowerCase()

  if (key.includes('metamask')) return <MetaMaskIcon />
  if (key.includes('walletconnect')) return <WalletConnectIcon />
  if (key.includes('phantom')) return <PhantomIcon />
  if (key.includes('tron')) return <TronLinkIcon />
  return <GenericWalletIcon />
}

function MetaMaskIcon() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden>
      <path fill="#E2761B" d="M35.2 4.1 21.6 14.2l2.5-5.9 11.1-4.2z" />
      <path fill="#E4761B" d="m4.8 4.1 13.5 10.2-2.4-6L4.8 4.1zm24.5 24.2-3.3 5 7 1.9 2-6.8-5.7-.1zm-23.9.1 2 6.8 7-1.9-3.3-5-5.7.1z" />
      <path fill="#D7C1B3" d="m15.7 25.6 2.7 3.5-6.1.2 1.7-4.1 1.7.4zm8.6 0 1.8-.4 1.7 4.1-6.1-.2 2.6-3.5z" />
      <path fill="#233447" d="m13.3 17.9 1.9 5.6-.9-.4-1-5.2zm13.4 0-1 5.2-.8.4 1.9-5.6z" />
      <path fill="#CD6116" d="m13.1 29.6 3.7-1.1-2.5-2 .2.9-1.4 2.2zm10.1-1.1 3.7 1.1-1.4-2.2.1-.9-2.4 2z" />
      <path fill="#E4751F" d="m18.4 22.2-2.4 1.6 2.2 1 .6-1.5.2-.5.5.6.5 1.6 2.2-.9-2.5-1.8.4-.6z" />
      <path fill="#F6851B" d="m13.1 29.6 2.4-5.1-1.6.1 1.4 4.9-.2.1h-2zm11.4-5.1 2.4 5.1h-2.1l-.1-.2 1.3-4.9-1.5-.1zM21.3 24.4l-.5-1.6-.3-.5.2.5.6 1.6zm-2.9 0 .6-1.5.2-.7-.2.6-.6 1.6z" />
      <path fill="#C0AD9E" d="m18.3 25.1-.5 1.5.6 1.6s1.6-.5 1.6-.6l.6-1.5-.4-.4-.4.4-.4.2h-.8l-.4-.2-.4-.5z" />
      <path fill="#161616" d="m18.6 22.2-1.1 1.5 2.2.5.1-1-.4-.5h-.8zm2.8 0v.5l-.4.5.1 1 2.2-.5-1.1-1.5h-.8z" />
      <path fill="#763D16" d="m33.2 14.8 1.2 7.6-1.6-.7.5-2.4-.8-6.3 1.7.8.1.1-.1.9zm-26.4 0-.1-.1 1.8-.8-.8 6.3.5 2.4-1.6.7 1.2-7.6.1-.9z" />
      <path fill="#F6851B" d="M35.2 4.1 21.1 14.6l1.5 4.5 1.4-.6 2.6-4.6 2.1 6.7 1.4.6 5.1-14.1zm-30.4 0L5.1 21.2l1.4-.6 2.1-6.7 2.6 4.6 1.4.6 1.5-4.5L4.8 4.1z" />
    </svg>
  )
}

function WalletConnectIcon() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#3B99FC" />
      <path
        fill="#fff"
        d="M12.8 16.1c4-3.9 10.4-3.9 14.4 0l.5.5a.5.5 0 0 1 0 .7l-1.6 1.6a.3.3 0 0 1-.4 0l-.7-.6c-2.8-2.7-7.2-2.7-10 0l-.7.7a.3.3 0 0 1-.4 0l-1.6-1.6a.5.5 0 0 1 0-.7l.5-.6zm17.8 3.3 1.5 1.4a.5.5 0 0 1 0 .7l-6.6 6.5a1 1 0 0 1-1.4 0l-4.7-4.6a.2.2 0 0 0-.2 0l-4.7 4.6a1 1 0 0 1-1.4 0l-6.6-6.5a.5.5 0 0 1 0-.7l1.5-1.4a1 1 0 0 1 1.4 0l4.7 4.6c.1 0 .2 0 .2 0l4.7-4.6a1 1 0 0 1 1.4 0l4.7 4.6c.1 0 .2 0 .2 0l4.7-4.6a1 1 0 0 1 1.4 0z"
      />
    </svg>
  )
}

function PhantomIcon() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#AB9FF2" />
      <path
        fill="#fff"
        d="M28.5 14.2c-1.4-1.3-3.5-2-6.1-2h-5.6c-5.2 0-8.7 2.8-8.7 7.2 0 3.7 2.2 6.1 6.1 6.7v3.4c0 .6.4 1 1 1h2.2c.5 0 1-.4 1-1v-3.2h1.4l4.4 4c.3.3.6.4 1 .4h2.7c.8 0 1.2-.9.7-1.5l-4.7-5.1c2.7-.7 4.5-2.7 4.5-5.6 0-1.5-.4-2.8-1.3-3.7z"
      />
      <circle cx="17.1" cy="19.1" r="1.5" fill="#4E44CE" />
      <circle cx="22.5" cy="19.1" r="1.5" fill="#4E44CE" />
    </svg>
  )
}

function TronLinkIcon() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#FF060A" />
      <path fill="#fff" d="M10 12.5h20l-3.2 3.6H20.8L28.5 27 21.8 30 10 12.5zm7.2 5.1 5.8 8.5-2.5 1.3-7-9.8h3.7z" />
    </svg>
  )
}

function GenericWalletIcon() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#243041" />
      <path
        fill="#F472B6"
        d="M12 14.5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zm15 5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"
      />
    </svg>
  )
}
