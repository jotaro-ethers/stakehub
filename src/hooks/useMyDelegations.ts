import { useQuery } from '@tanstack/react-query'
import { type Address, zeroAddress } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { stakeCreditAbi } from '../abi/stakeCredit'
import type { ValidatorRow } from './useValidators'

export type DelegationRow = {
  validator: ValidatorRow
  shares: bigint
  pooledTbs: bigint
  pendingUnbond: bigint
  claimable: bigint
  lockedTbs: bigint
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

          const [shares, pooledTbs, pendingUnbond, claimable, lockedTbs] = await Promise.all([
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'balanceOf',
              args: [address],
            }) as Promise<bigint>,
            client.readContract({
              address: validator.credit,
              abi: stakeCreditAbi,
              functionName: 'getPooledTBS',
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
              functionName: 'lockedTBSs',
              args: [address, 0n],
            }) as Promise<bigint>,
          ])

          if (shares === 0n && pendingUnbond === 0n && claimable === 0n && lockedTbs === 0n) {
            return null
          }

          return {
            validator,
            shares,
            pooledTbs,
            pendingUnbond,
            claimable,
            lockedTbs,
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
