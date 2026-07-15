import { useQuery } from '@tanstack/react-query'
import { type Address, zeroAddress } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { stakeCreditAbi } from '../abi/stakeCredit'
import type { ValidatorRow } from './useValidators'

export type DelegationRow = {
  validator: ValidatorRow
  shares: bigint
  pooledBnb: bigint
  pendingUnbond: bigint
  claimable: bigint
  lockedBnb: bigint
}

export function useMyDelegations(validators: ValidatorRow[]) {
  const { address } = useAccount()
  const client = usePublicClient()

  const query = useQuery({
    queryKey: [
      'my-delegations',
      client?.chain?.id,
      address,
      validators.map((v) => v.operator).join(','),
    ],
    enabled: Boolean(client && address && validators.length > 0),
    queryFn: async (): Promise<DelegationRow[]> => {
      if (!client || !address) return []

      const rows = await Promise.all(
        validators.map(async (validator) => {
          if (validator.credit === zeroAddress) {
            return null
          }

          const [shares, pooledBnb, pendingUnbond, claimable, lockedBnb] = await Promise.all([
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'balanceOf',
              args: [address],
            }) as Promise<bigint>,
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'getPooledBNB',
              args: [address],
            }) as Promise<bigint>,
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'pendingUnbondRequest',
              args: [address],
            }) as Promise<bigint>,
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'claimableUnbondRequest',
              args: [address],
            }) as Promise<bigint>,
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'lockedBNBs',
              args: [address, 0n],
            }) as Promise<bigint>,
          ])

          if (shares === 0n && pendingUnbond === 0n && claimable === 0n && lockedBnb === 0n) {
            return null
          }

          return {
            validator,
            shares,
            pooledBnb,
            pendingUnbond,
            claimable,
            lockedBnb,
          } satisfies DelegationRow
        }),
      )

      return rows.filter((row): row is DelegationRow => row !== null)
    },
  })

  return {
    delegations: query.data ?? [],
    isLoading: Boolean(address) && query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
