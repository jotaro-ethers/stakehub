import { useQuery } from '@tanstack/react-query'
import { type Address } from 'viem'
import { usePublicClient } from 'wagmi'
import { stakeCreditAbi } from '../abi/stakeCredit'
import { stakeHubAbi } from '../abi/stakeHub'
import { STAKE_HUB_ADDRESS, VALIDATOR_PAGE_SIZE } from '../config/contracts'

export type ValidatorRow = {
  operator: Address
  credit: Address
  moniker: string
  website: string
  details: string
  commissionRate: number
  jailed: boolean
  totalPooledBNB: bigint
}

type Description = {
  moniker: string
  identity: string
  website: string
  details: string
}

type Commission = {
  rate: bigint
  maxRate: bigint
  maxChangeRate: bigint
}

export function useValidators() {
  const client = usePublicClient()

  const query = useQuery({
    queryKey: ['validators', client?.chain?.id],
    enabled: Boolean(client),
    queryFn: async (): Promise<{ validators: ValidatorRow[]; totalLength: bigint }> => {
      if (!client) throw new Error('No RPC client')

      // Direct eth_call only — this chain has no Multicall3.
      const list = (await client.readContract({
        address: STAKE_HUB_ADDRESS,
        abi: stakeHubAbi,
        functionName: 'getValidators',
        args: [0n, VALIDATOR_PAGE_SIZE],
      })) as readonly [Address[], Address[], bigint]

      const [operatorAddrs, creditAddrs, totalLength] = list

      const rows = await Promise.all(
        operatorAddrs.map(async (operator, i) => {
          const credit = creditAddrs[i]
          const [description, commission, basic, totalPooledBNB] = await Promise.all([
            client.readContract({
              address: STAKE_HUB_ADDRESS,
              abi: stakeHubAbi,
              functionName: 'getValidatorDescription',
              args: [operator],
            }) as Promise<Description>,
            client.readContract({
              address: STAKE_HUB_ADDRESS,
              abi: stakeHubAbi,
              functionName: 'getValidatorCommission',
              args: [operator],
            }) as Promise<Commission>,
            client.readContract({
              address: STAKE_HUB_ADDRESS,
              abi: stakeHubAbi,
              functionName: 'getValidatorBasicInfo',
              args: [operator],
            }) as Promise<readonly [bigint, boolean, bigint]>,
            client.readContract({
              address: credit,
              abi: stakeCreditAbi,
              functionName: 'totalPooledBNB',
            }) as Promise<bigint>,
          ])

          return {
            operator,
            credit,
            moniker: description.moniker || shortFallback(operator),
            website: description.website || '',
            details: description.details || '',
            commissionRate: Number(commission.rate),
            jailed: basic[1],
            totalPooledBNB,
          } satisfies ValidatorRow
        }),
      )

      rows.sort((a, b) => {
        if (a.jailed !== b.jailed) return a.jailed ? 1 : -1
        if (a.totalPooledBNB === b.totalPooledBNB) return 0
        return a.totalPooledBNB > b.totalPooledBNB ? -1 : 1
      })

      return { validators: rows, totalLength }
    },
  })

  return {
    validators: query.data?.validators ?? [],
    totalLength: query.data?.totalLength,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

function shortFallback(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}
