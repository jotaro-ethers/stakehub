import { loadNetworkConfig } from './network'

const network = loadNetworkConfig()

/** Native token symbol from network config / env. */
export const nativeSymbol = network.nativeSymbol

/**
 * Default create-validator deposit (human units), from env.
 * Falls back to 2001 (typical LOCK 1 + minSelf 2000).
 */
export const createValidatorAmountDefault = (
  import.meta.env.VITE_CREATE_VALIDATOR_AMOUNT?.trim() || '2001'
)

/** Default delegate amount input. */
export const defaultDelegateAmount = (
  import.meta.env.VITE_DEFAULT_DELEGATE_AMOUNT?.trim() || '1'
)
