import { formatEther, formatUnits } from 'viem'
import { COMMISSION_RATE_BASE } from '../config/contracts'

export function shortAddress(address?: string, chars = 4): string {
  if (!address) return ''
  return `${address.slice(0, chars + 2)}…${address.slice(-chars)}`
}

export function formatBnb(value?: bigint, digits = 4): string {
  if (value === undefined) return '—'
  const n = Number(formatEther(value))
  if (!Number.isFinite(n)) return formatEther(value)
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })
}

export function formatCommission(rate?: bigint | number): string {
  if (rate === undefined) return '—'
  const pct = (Number(rate) / COMMISSION_RATE_BASE) * 100
  return `${pct.toFixed(2)}%`
}

export function formatUnbondSeconds(seconds?: bigint): string {
  if (seconds === undefined) return '—'
  const days = Number(seconds) / 86_400
  if (days >= 1) return `${days.toFixed(0)} days`
  const hours = Number(seconds) / 3_600
  return `${hours.toFixed(1)} hours`
}

export function parseBnbInput(input: string): bigint | null {
  const trimmed = input.trim()
  if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed)) return null
  try {
    const [whole, frac = ''] = trimmed.split('.')
    const padded = (frac + '000000000000000000').slice(0, 18)
    return BigInt(whole + padded)
  } catch {
    return null
  }
}

export function formatUnlockTime(unixSeconds?: bigint): string {
  if (unixSeconds === undefined) return '—'
  const ms = Number(unixSeconds) * 1000
  if (!Number.isFinite(ms)) return '—'
  return new Date(ms).toLocaleString()
}

export function formatShares(shares?: bigint): string {
  if (shares === undefined) return '—'
  return formatUnits(shares, 18)
}
