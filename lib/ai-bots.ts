import { techAnalysis } from './technical-analysis'
import type { AIBot, BotTrade } from './types'

export interface BotDecision {
  action: 'BUY' | 'SELL' | 'HOLD'
  confidence: number
  reasoning: string
  suggestedPrice?: number
  stopLoss?: number
  takeProfit?: number
}

export interface BotExecutionContext {
  bot: AIBot
  currentPrice: number
  recentCandles: any[]
  marketCondition: 'trending_up' | 'trending_down' | 'ranging' | 'volatile'
}

export async function makeBotDecision(context: BotExecutionContext): Promise<BotDecision> {
  const { bot, currentPrice, recentCandles, marketCondition } = context

  if (recentCandles.length < 20) {
    return {
      action: 'HOLD',
      confidence: 0,
      reasoning: 'Insufficient data for analysis',
    }
  }

  const indicators = techAnalysis.calculateAllIndicators(recentCandles)
  let buySignals = 0
  let sellSignals = 0
  let confidence = 0

  // RSI Analysis
  if (indicators.rsi && indicators.rsi[indicators.rsi.length - 1]) {
    const rsi = indicators.rsi[indicators.rsi.length - 1]
    if (rsi < 30) {
      buySignals++
      confidence += 20
    } else if (rsi > 70) {
      sellSignals++
      confidence += 20
    }
  }

  // MACD Analysis
  if (indicators.macd && indicators.macd.length > 0) {
    const currentMACD = indicators.macd[indicators.macd.length - 1]
    const prevMACD = indicators.macd[indicators.macd.length - 2] || currentMACD

    if (currentMACD.macd > currentMACD.signal && prevMACD.macd <= prevMACD.signal) {
      buySignals++
      confidence += 15
    } else if (currentMACD.macd < currentMACD.signal && prevMACD.macd >= prevMACD.signal) {
      sellSignals++
      confidence += 15
    }
  }

  // Bollinger Bands Analysis
  if (indicators.bollinger && indicators.bollinger.length > 0) {
    const bb = indicators.bollinger[indicators.bollinger.length - 1]
    if (currentPrice < bb.lower) {
      buySignals++
      confidence += 15
    } else if (currentPrice > bb.upper) {
      sellSignals++
      confidence += 15
    }
  }

  // Moving Average Analysis
  if (indicators.sma && indicators.ema) {
    const currentSMA = indicators.sma[indicators.sma.length - 1]
    const currentEMA = indicators.ema[indicators.ema.length - 1]

    if (currentPrice > currentSMA && currentPrice > currentEMA) {
      buySignals++
      confidence += 10
    } else if (currentPrice < currentSMA && currentPrice < currentEMA) {
      sellSignals++
      confidence += 10
    }
  }

  // ATR for stop loss / take profit
  const atr = indicators.atr ? indicators.atr[indicators.atr.length - 1] : currentPrice * 0.02
  const stopLoss = currentPrice - atr
  const takeProfit = currentPrice + atr * 2

  let action: BotDecision['action'] = 'HOLD'
  let reasoning = 'No clear signal'

  if (buySignals > sellSignals && confidence > 40) {
    action = 'BUY'
    reasoning = `${buySignals} buy signals detected. Market condition: ${marketCondition}. RSI, MACD, and MA align.`
  } else if (sellSignals > buySignals && confidence > 40) {
    action = 'SELL'
    reasoning = `${sellSignals} sell signals detected. Market condition: ${marketCondition}. Overbought conditions.`
  } else {
    reasoning = `Mixed signals (Buy: ${buySignals}, Sell: ${sellSignals}). Confidence insufficient for execution.`
  }

  return {
    action,
    confidence: Math.min(confidence, 100),
    reasoning,
    suggestedPrice: currentPrice,
    stopLoss: Math.max(stopLoss, currentPrice * 0.95),
    takeProfit: takeProfit,
  }
}

export function calculatePositionSize(
  accountBalance: number,
  riskPercent: number,
  stopLossDistance: number,
  currentPrice: number
): number {
  const riskAmount = accountBalance * (riskPercent / 100)
  const positionSize = riskAmount / stopLossDistance

  // Limit position size to not exceed 10% of account per trade
  const maxPosition = accountBalance * 0.1 / currentPrice

  return Math.min(positionSize, maxPosition)
}

export function updateBotPerformance(
  currentPerformance: number,
  newTradePnl: number,
  totalTrades: number
): number {
  // Calculate running P&L
  return currentPerformance + newTradePnl
}

export async function executeBot(
  bot: AIBot,
  currentPrice: number,
  recentCandles: any[],
  accountBalance: number
): Promise<BotTrade | null> {
  // Determine market condition
  const priceChange = ((currentPrice - recentCandles[0].close) / recentCandles[0].close) * 100
  let marketCondition: BotExecutionContext['marketCondition'] = 'ranging'

  if (Math.abs(priceChange) > 2) {
    marketCondition = priceChange > 0 ? 'trending_up' : 'trending_down'
  }
  if (Math.abs(priceChange) > 5) {
    marketCondition = 'volatile'
  }

  // Make decision
  const decision = await makeBotDecision({
    bot,
    currentPrice,
    recentCandles,
    marketCondition,
  })

  // Skip if no signal
  if (decision.action === 'HOLD' || decision.confidence < (bot.parameters.minConfidence || 50)) {
    return null
  }

  // Check if bot should execute based on strategy
  if (!shouldExecute(bot, decision, marketCondition)) {
    return null
  }

  // Calculate position size
  const positionSize = calculatePositionSize(
    accountBalance,
    bot.parameters.riskPercent || 2,
    decision.stopLoss || currentPrice * 0.02,
    currentPrice
  )

  // Create trade
  const trade: BotTrade = {
    id: `${bot.id}_${Date.now()}`,
    bot_id: bot.id,
    user_id: bot.user_id,
    symbol: bot.symbol,
    market_type: bot.market_type,
    entry_price: currentPrice,
    quantity: Math.floor(positionSize),
    stop_loss: decision.stopLoss || currentPrice * 0.98,
    take_profit: decision.takeProfit || currentPrice * 1.04,
    direction: decision.action,
    confidence: decision.confidence,
    reasoning: decision.reasoning,
    timestamp: new Date().toISOString(),
    status: 'open',
  }

  return trade
}

function shouldExecute(
  bot: AIBot,
  decision: BotDecision,
  marketCondition: string
): boolean {
  // Don't trade during low confidence periods
  if (decision.confidence < 50) {
    return false
  }

  // Check if strategy matches market condition
  if (bot.strategy === 'trend-following' && !marketCondition.includes('trending')) {
    return false
  }

  if (bot.strategy === 'mean-reversion' && marketCondition === 'trending_up' || marketCondition === 'trending_down') {
    return false
  }

  return true
}
