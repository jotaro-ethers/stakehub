/// <reference types="vite/client" />

declare module '*.png' {
  const src: string
  export default src
}

interface ImportMetaEnv {
  readonly VITE_WALLETCONNECT_PROJECT_ID?: string
  readonly VITE_RPC_URL?: string
  readonly VITE_CHAIN_ID?: string
  readonly VITE_CHAIN_NAME?: string
  readonly VITE_NATIVE_SYMBOL?: string
  readonly VITE_EXPLORER_URL?: string
  /** Human amount for createValidator value, e.g. "2001" */
  readonly VITE_CREATE_VALIDATOR_AMOUNT?: string
  /** Default amount in Delegate modal */
  readonly VITE_DEFAULT_DELEGATE_AMOUNT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
