import Papa from 'papaparse'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface RawRow {
  'Transaction Date': string
  'Settlement Date': string
  Action: string
  Symbol: string
  Description: string
  Quantity: string
  Price: string
  'Gross Amount': string
  Commission: string
  'Net Amount': string
  Currency: string
  'Account #': string
  'Activity Type': string
  'Account Type': string
}

export interface ParsedLeg {
  action: 'buy' | 'sell' | 'exp'
  quantity: number          // always positive
  price: number
  grossAmount: number
  commission: number
  netAmount: number
  executedAt: string        // YYYY-MM-DD
  questradeSymbol: string   // raw Symbol column
  rawDescription: string    // full Description column
}

export interface ParsedTrade {
  underlying: string
  optionType: 'call' | 'put'
  strike: number
  expiry: string            // YYYY-MM-DD
  status: 'open' | 'closed' | 'expired'
  openedAt: string          // YYYY-MM-DD
  closedAt: string | null
  totalQty: number
  avgEntry: number
  avgExit: number
  totalPnl: number
  totalPnlPct: number
  legs: ParsedLeg[]
}

export interface ParseResult {
  trades: ParsedTrade[]
  errors: string[]
  rowCount: number
}

// ── Description Regex ──────────────────────────────────────────────────────────
// Matches: "CALL SNDK 02/27/26 800 SANDISK CORPORATION WE ACTED AS AGENT"
//          "PUT NKE 03/06/26 62 NIKE INC CLASS B WE ACTED AS AGENT"
const DESC_REGEX = /^(CALL|PUT)\s+([A-Z.]+)\s+(\d{2}\/\d{2}\/\d{2})\s+([\d.]+)\s+(.+?)\s+WE ACTED AS AGENT/i

function parseDescription(desc: string): {
  optionType: 'call' | 'put'
  underlying: string
  expiry: string
  strike: number
} | null {
  const match = DESC_REGEX.exec(desc)
  if (!match) return null

  const [, type, ticker, expiryRaw, strikeRaw] = match

  // Parse expiry MM/DD/YY → YYYY-MM-DD
  const [mm, dd, yy] = expiryRaw.split('/')
  const expiry = `20${yy}-${mm}-${dd}`

  return {
    optionType: type.toLowerCase() as 'call' | 'put',
    underlying: ticker.toUpperCase(),
    expiry,
    strike: parseFloat(strikeRaw),
  }
}

function parseDateStr(raw: string): string {
  // "2026-02-26 12:00:00 AM" → "2026-02-26"
  return raw.split(' ')[0]
}

// ── FIFO trade grouping ────────────────────────────────────────────────────────

function buildTradesFromLegs(legs: ParsedLeg[]): ParsedTrade[] {
  // Sort legs chronologically (oldest first)
  const sorted = [...legs].sort(
    (a, b) => new Date(a.executedAt).getTime() - new Date(b.executedAt).getTime()
  )

  const trades: ParsedTrade[] = []
  let currentLegs: ParsedLeg[] = []
  let runningQty = 0

  for (const leg of sorted) {
    currentLegs.push(leg)

    if (leg.action === 'buy') {
      runningQty += leg.quantity
    } else if (leg.action === 'sell') {
      runningQty -= leg.quantity
    } else if (leg.action === 'exp') {
      // Expiration closes all remaining qty at $0
      runningQty = 0
    }

    // When qty reaches 0, a trade cycle is complete
    if (runningQty === 0 && currentLegs.length > 0) {
      trades.push(buildTrade(currentLegs, 'closed'))
      currentLegs = []
    }
  }

  // Remaining legs = open trade
  if (currentLegs.length > 0) {
    trades.push(buildTrade(currentLegs, 'open'))
  }

  return trades
}

function buildTrade(legs: ParsedLeg[], status: 'open' | 'closed' | 'expired'): ParsedTrade {
  // Parse option details from first leg description
  const parsed = parseDescription(legs[0].rawDescription)

  const underlying = parsed?.underlying ?? legs[0].questradeSymbol
  const optionType = parsed?.optionType ?? 'call'
  const strike = parsed?.strike ?? 0
  const expiry = parsed?.expiry ?? legs[0].executedAt

  const buyLegs = legs.filter((l) => l.action === 'buy')
  const sellLegs = legs.filter((l) => l.action === 'sell' || l.action === 'exp')

  const totalQty = buyLegs.reduce((sum, l) => sum + l.quantity, 0)

  // avg entry = total cost / total qty (use gross amounts)
  const totalBuyGross = buyLegs.reduce((sum, l) => sum + Math.abs(l.grossAmount), 0)
  const totalBuyQty = buyLegs.reduce((sum, l) => sum + l.quantity, 0)
  const avgEntry = totalBuyQty > 0 ? totalBuyGross / totalBuyQty / 100 : 0

  // avg exit
  const totalSellGross = sellLegs.reduce((sum, l) => sum + Math.abs(l.grossAmount), 0)
  const totalSellQty = sellLegs.reduce((sum, l) => sum + l.quantity, 0)
  const avgExit = totalSellQty > 0 ? totalSellGross / totalSellQty / 100 : 0

  // P&L = sum of all net amounts (buys are negative, sells positive)
  const totalPnl = legs.reduce((sum, l) => sum + l.netAmount, 0)

  // P&L % = totalPnl / total cost basis
  const costBasis = totalBuyGross
  const totalPnlPct = costBasis > 0 ? (totalPnl / costBasis) * 100 : 0

  const openedAt = legs[0].executedAt
  const closedAt =
    status !== 'open' ? legs[legs.length - 1].executedAt : null

  // Check if expired (status should be 'expired' if last leg is EXP)
  const lastLeg = legs[legs.length - 1]
  const finalStatus: 'open' | 'closed' | 'expired' =
    lastLeg.action === 'exp' ? 'expired' : status

  return {
    underlying,
    optionType,
    strike,
    expiry,
    status: finalStatus,
    openedAt,
    closedAt,
    totalQty,
    avgEntry,
    avgExit,
    totalPnl,
    totalPnlPct,
    legs,
  }
}

// ── Main Parser ────────────────────────────────────────────────────────────────

export function parseQuestradeCSV(csvText: string): ParseResult {
  const errors: string[] = []

  const result = Papa.parse<RawRow>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
    transform: (v) => v.trim(),
  })

  if (result.errors.length > 0) {
    errors.push(...result.errors.map((e) => `Row ${e.row}: ${e.message}`))
  }

  // Filter to only option trade rows
  const tradeRows = result.data.filter(
    (row) => row['Activity Type']?.toLowerCase() === 'trades'
  )

  // Group legs by Questrade Symbol
  const symbolMap = new Map<string, ParsedLeg[]>()

  for (const row of tradeRows) {
    const action = row.Action?.toLowerCase() as 'buy' | 'sell' | 'exp'
    if (!['buy', 'sell', 'exp'].includes(action)) continue

    const qty = Math.abs(parseFloat(row.Quantity) || 0)
    if (qty === 0) continue

    const leg: ParsedLeg = {
      action,
      quantity: qty,
      price: parseFloat(row.Price) || 0,
      grossAmount: parseFloat(row['Gross Amount']) || 0,
      commission: parseFloat(row.Commission) || 0,
      netAmount: parseFloat(row['Net Amount']) || 0,
      executedAt: parseDateStr(row['Transaction Date']),
      questradeSymbol: row.Symbol,
      rawDescription: row.Description,
    }

    const symbol = row.Symbol
    if (!symbolMap.has(symbol)) {
      symbolMap.set(symbol, [])
    }
    symbolMap.get(symbol)!.push(leg)
  }

  // Build trades using FIFO matching per symbol
  const allTrades: ParsedTrade[] = []
  for (const [, legs] of symbolMap) {
    const trades = buildTradesFromLegs(legs)
    allTrades.push(...trades)
  }

  // Sort by opened_at descending
  allTrades.sort(
    (a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime()
  )

  return {
    trades: allTrades,
    errors,
    rowCount: tradeRows.length,
  }
}
