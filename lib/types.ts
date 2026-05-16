// Market and Trading Types
export type MarketType = 'stocks' | 'crypto' | 'forex' | 'volatility' | 'commodities'

export interface Market {
  symbol: string
  name: string
  type: MarketType
  price: number
  bid: number
  ask: number
  volume: number
  change: number
  changePercent: number
  timestamp: number
}

export interface Position {
  id: string
  symbol: string
  market_type: MarketType
  entry_price: number
  quantity: number
  current_price: number
  unrealized_pnl: number
  opened_at: string
}

export interface Trade {
  id: string
  symbol: string
  market_type: MarketType
  type: 'buy' | 'sell'
  price: number
  quantity: number
  pnl: number | null
  timestamp: string
}

// AI Bot Types
export interface AiBot {
  id: string
  user_id: string
  name: string
  symbol: string
  market_type: MarketType
  status: 'active' | 'paused' | 'stopped'
  strategy: 'trend-follower' | 'mean-reversion' | 'breakout' | 'digit-predictor' | 'signal-following'
  parameters: Record<string, any>
  performance_pnl: number
  created_at: string
  updated_at: string
}

export interface BotTrade {
  id: string
  bot_id: string
  symbol: string
  entry_price: number
  quantity: number
  exit_price: number | null
  pnl: number | null
  timestamp: string
}

// AI Signal Types
export interface AISignal {
  id: string
  symbol: string
  market_type: MarketType
  signal: 'BUY' | 'SELL' | 'HOLD'
  confidence: number
  reason: string
  created_at: string
  expires_at: string
}

// Digit Prediction Types
export interface DigitPrediction {
  id: string
  symbol: string
  predicted_digit: number
  confidence: number
  expiry_time: string
  result: number | null
  pnl: number | null
  created_at: string
}

// Technical Indicator Types
export interface CandleData {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface IndicatorValue {
  time: number
  value: number
}

export interface TechnicalIndicators {
  sma20: IndicatorValue[]
  sma50: IndicatorValue[]
  ema12: IndicatorValue[]
  ema26: IndicatorValue[]
  rsi: IndicatorValue[]
  macd: IndicatorValue[]
  signal: IndicatorValue[]
  bb_upper: IndicatorValue[]
  bb_middle: IndicatorValue[]
  bb_lower: IndicatorValue[]
}

// Futures Types
export interface VolatilityIndex {
  symbol: string
  price: number
  bid: number
  ask: number
  volume: number
  impliedVolatility: number
  openInterest: number
  basis: number
  regime: 'trending' | 'ranging' | 'mean_reverting'
}

export interface SpreadData {
  vol_fast: string
  vol_slow: string
  spread_value: number
  correlation: number
  mean: number
  std_dev: number
  timestamp: number
}

// Portfolio Types
export interface Portfolio {
  id: string
  user_id: string
  balance: number
  total_value: number
  deriv_account_id: string | null
  created_at: string
  updated_at: string
}

// KYC Types
export interface KYCProfile {
  id: string
  user_id: string
  status: 'pending' | 'verified' | 'rejected'
  full_name: string
  id_number: string
  id_type: string
  country: string
  verified_at: string | null
  created_at: string
}

// Payment Types
export interface PaymentTransaction {
  id: string
  user_id: string
  type: 'deposit' | 'withdrawal'
  amount: number
  currency: string
  method: 'mpesa' | 'card'
  status: 'pending' | 'completed' | 'failed'
  mpesa_receipt: string | null
  created_at: string
}
