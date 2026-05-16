import { supabase } from './supabase'
import type { Market, CandleData } from './types'

// Demo market data with realistic values
const DEMO_MARKETS = {
  // Volatility Indices
  'VOL_1s': { name: 'Volatility 1s', type: 'volatility' },
  'VOL_10s': { name: 'Volatility 10s', type: 'volatility' },
  'VOL_100s': { name: 'Volatility 100s', type: 'volatility' },
  'VOL_1000s': { name: 'Volatility 1000s', type: 'volatility' },
  
  // Forex
  'EURUSD': { name: 'EUR/USD', type: 'forex' },
  'GBPUSD': { name: 'GBP/USD', type: 'forex' },
  'USDJPY': { name: 'USD/JPY', type: 'forex' },
  
  // Crypto
  'BTCUSD': { name: 'Bitcoin/USD', type: 'crypto' },
  'ETHUSD': { name: 'Ethereum/USD', type: 'crypto' },
  
  // Stocks
  'AAPL': { name: 'Apple Inc.', type: 'stocks' },
  'GOOGL': { name: 'Alphabet Inc.', type: 'stocks' },
  'MSFT': { name: 'Microsoft Corp.', type: 'stocks' },
}

/**
 * Generate demo market data
 */
export function generateDemoMarketData(symbol: string): Market {
  const market = DEMO_MARKETS[symbol as keyof typeof DEMO_MARKETS] || { name: symbol, type: 'forex' }
  
  // Generate random but realistic price movement
  const basePrice = Math.random() * 100 + 50 // Random between 50-150
  const change = (Math.random() - 0.5) * 4 // -2 to +2 change
  const bid = basePrice - (Math.random() * 0.5)
  const ask = bid + 0.5

  return {
    symbol,
    name: market.name,
    type: market.type as any,
    price: basePrice,
    bid,
    ask,
    volume: Math.floor(Math.random() * 1000000),
    change,
    changePercent: (change / basePrice) * 100,
    timestamp: Date.now(),
  }
}

/**
 * Generate demo candle data
 */
export function generateDemoCandleData(symbol: string, count: number = 100): CandleData[] {
  const candles: CandleData[] = []
  let price = 100

  for (let i = count; i > 0; i--) {
    const time = Math.floor((Date.now() - i * 60000) / 1000) // 1-minute candles
    const open = price
    const high = open + Math.random() * 2
    const low = open - Math.random() * 2
    const close = low + Math.random() * (high - low)
    const volume = Math.floor(Math.random() * 100000)

    candles.push({ time, open, high, low, close, volume })
    price = close
  }

  return candles
}

/**
 * Get market data from cache or generate demo data
 */
export async function getMarketData(symbol: string): Promise<Market> {
  try {
    // Try to get from cache first
    const { data: cached } = await supabase
      .from('market_cache')
      .select('*')
      .eq('symbol', symbol)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single()

    if (cached && (Date.now() - new Date(cached.updated_at).getTime()) < 60000) {
      // Cache is fresh (< 1 minute)
      return {
        symbol: cached.symbol,
        name: symbol,
        type: cached.market_type as any,
        price: cached.price,
        bid: cached.bid,
        ask: cached.ask,
        volume: cached.volume,
        change: cached.price - 100, // Simplified
        changePercent: ((cached.price - 100) / 100) * 100,
        timestamp: new Date(cached.updated_at).getTime(),
      }
    }
  } catch (error) {
    console.log('[v0] Market cache miss:', symbol)
  }

  // Generate or fetch fresh demo data
  const marketData = generateDemoMarketData(symbol)

  // Update cache
  try {
    await supabase.from('market_cache').upsert({
      symbol,
      market_type: marketData.type,
      price: marketData.price,
      bid: marketData.bid,
      ask: marketData.ask,
      volume: marketData.volume,
      timestamp: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[v0] Error updating market cache:', error)
  }

  return marketData
}

/**
 * Get all available markets
 */
export async function getAllMarkets(): Promise<Market[]> {
  const markets = await Promise.all(
    Object.keys(DEMO_MARKETS).map(symbol => getMarketData(symbol))
  )
  return markets
}

/**
 * Get candle data
 */
export async function getCandleData(symbol: string, granularity: number = 60, count: number = 100): Promise<CandleData[]> {
  return generateDemoCandleData(symbol, count)
}

/**
 * Cache market data
 */
export async function cacheMarketData(symbol: string, market: Market) {
  try {
    await supabase.from('market_cache').upsert({
      symbol,
      market_type: market.type,
      price: market.price,
      bid: market.bid,
      ask: market.ask,
      volume: market.volume,
      timestamp: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[v0] Error caching market data:', error)
  }
}
