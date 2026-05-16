import type { CandleData, IndicatorValue } from './types'

/**
 * Calculate Simple Moving Average
 */
export function calculateSMA(data: number[], period: number): IndicatorValue[] {
  const result: IndicatorValue[] = []
  
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0)
    result.push({
      time: i,
      value: sum / period,
    })
  }
  
  return result
}

/**
 * Calculate Exponential Moving Average
 */
export function calculateEMA(data: number[], period: number): IndicatorValue[] {
  const result: IndicatorValue[] = []
  const multiplier = 2 / (period + 1)
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period
  
  for (let i = period; i < data.length; i++) {
    ema = (data[i] - ema) * multiplier + ema
    result.push({
      time: i,
      value: ema,
    })
  }
  
  return result
}

/**
 * Calculate RSI (Relative Strength Index)
 */
export function calculateRSI(data: number[], period: number = 14): IndicatorValue[] {
  const result: IndicatorValue[] = []
  const changes = []
  
  for (let i = 1; i < data.length; i++) {
    changes.push(data[i] - data[i - 1])
  }
  
  let avgGain = 0
  let avgLoss = 0
  
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i]
    else avgLoss += Math.abs(changes[i])
  }
  
  avgGain /= period
  avgLoss /= period
  
  for (let i = period; i < changes.length; i++) {
    const gain = changes[i] > 0 ? changes[i] : 0
    const loss = changes[i] < 0 ? Math.abs(changes[i]) : 0
    
    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
    
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
    const rsi = 100 - (100 / (1 + rs))
    
    result.push({
      time: i + 1,
      value: rsi,
    })
  }
  
  return result
}

/**
 * Calculate MACD (Moving Average Convergence Divergence)
 */
export function calculateMACD(data: number[], fastPeriod: number = 12, slowPeriod: number = 26, signalPeriod: number = 9) {
  const fastEMA = calculateEMA(data, fastPeriod)
  const slowEMA = calculateEMA(data, slowPeriod)
  
  const macdLine: IndicatorValue[] = []
  
  for (let i = 0; i < Math.min(fastEMA.length, slowEMA.length); i++) {
    macdLine.push({
      time: fastEMA[i].time,
      value: fastEMA[i].value - slowEMA[i].value,
    })
  }
  
  const signalLine = calculateEMA(macdLine.map(v => v.value), signalPeriod)
  const histogram: IndicatorValue[] = []
  
  for (let i = 0; i < signalLine.length; i++) {
    histogram.push({
      time: macdLine[i + signalPeriod - 1].time,
      value: macdLine[i + signalPeriod - 1].value - signalLine[i].value,
    })
  }
  
  return { macd: macdLine, signal: signalLine, histogram }
}

/**
 * Calculate Bollinger Bands
 */
export function calculateBollingerBands(data: number[], period: number = 20, stdDev: number = 2) {
  const sma = calculateSMA(data, period)
  const upper: IndicatorValue[] = []
  const middle: IndicatorValue[] = []
  const lower: IndicatorValue[] = []
  
  for (let i = period - 1; i < data.length; i++) {
    const values = data.slice(i - period + 1, i + 1)
    const mean = values.reduce((a, b) => a + b) / period
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period
    const std = Math.sqrt(variance)
    
    middle.push({ time: i, value: mean })
    upper.push({ time: i, value: mean + std * stdDev })
    lower.push({ time: i, value: mean - std * stdDev })
  }
  
  return { upper, middle, lower }
}

/**
 * Calculate ATR (Average True Range)
 */
export function calculateATR(candles: CandleData[], period: number = 14) {
  const result: IndicatorValue[] = []
  const trueRanges: number[] = []
  
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    )
    trueRanges.push(tr)
  }
  
  let atr = trueRanges.slice(0, period).reduce((a, b) => a + b) / period
  
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period
    result.push({
      time: i + 1,
      value: atr,
    })
  }
  
  return result
}

/**
 * Calculate Stochastic Oscillator
 */
export function calculateStochastic(candles: CandleData[], period: number = 14, kPeriod: number = 3) {
  const result: IndicatorValue[] = []
  
  for (let i = period - 1; i < candles.length; i++) {
    const periodCandles = candles.slice(i - period + 1, i + 1)
    const high = Math.max(...periodCandles.map(c => c.high))
    const low = Math.min(...periodCandles.map(c => c.low))
    
    const k = high === low ? 50 : ((candles[i].close - low) / (high - low)) * 100
    result.push({
      time: i,
      value: k,
    })
  }
  
  return result
}

/**
 * Calculate Momentum
 */
export function calculateMomentum(data: number[], period: number = 10): IndicatorValue[] {
  const result: IndicatorValue[] = []
  
  for (let i = period; i < data.length; i++) {
    result.push({
      time: i,
      value: data[i] - data[i - period],
    })
  }
  
  return result
}

/**
 * Calculate ROC (Rate of Change)
 */
export function calculateROC(data: number[], period: number = 12): IndicatorValue[] {
  const result: IndicatorValue[] = []
  
  for (let i = period; i < data.length; i++) {
    const roc = ((data[i] - data[i - period]) / data[i - period]) * 100
    result.push({
      time: i,
      value: roc,
    })
  }
  
  return result
}

/**
 * Calculate CCI (Commodity Channel Index)
 */
export function calculateCCI(candles: CandleData[], period: number = 20): IndicatorValue[] {
  const result: IndicatorValue[] = []
  const typicalPrices = candles.map(c => (c.high + c.low + c.close) / 3)
  
  for (let i = period - 1; i < typicalPrices.length; i++) {
    const slice = typicalPrices.slice(i - period + 1, i + 1)
    const sma = slice.reduce((a, b) => a + b) / period
    const meanDeviation = slice.reduce((a, b) => a + Math.abs(b - sma), 0) / period
    
    const cci = meanDeviation === 0 ? 0 : (typicalPrices[i] - sma) / (0.015 * meanDeviation)
    result.push({
      time: i,
      value: cci,
    })
  }
  
  return result
}

/**
 * Calculate VWAP (Volume Weighted Average Price)
 */
export function calculateVWAP(candles: CandleData[]): IndicatorValue[] {
  const result: IndicatorValue[] = []
  let cumulativePV = 0
  let cumulativeVolume = 0
  
  for (let i = 0; i < candles.length; i++) {
    const typicalPrice = (candles[i].high + candles[i].low + candles[i].close) / 3
    cumulativePV += typicalPrice * candles[i].volume
    cumulativeVolume += candles[i].volume
    
    const vwap = cumulativeVolume === 0 ? 0 : cumulativePV / cumulativeVolume
    result.push({
      time: i,
      value: vwap,
    })
  }
  
  return result
}

/**
 * Analyze volatility
 */
export function analyzeVolatility(data: number[], period: number = 20): number {
  if (data.length < period) return 0
  
  const slice = data.slice(-period)
  const mean = slice.reduce((a, b) => a + b) / period
  const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period
  
  return Math.sqrt(variance)
}

/**
 * Calculate support and resistance levels
 */
export function findSupportResistance(candles: CandleData[], period: number = 20) {
  const closes = candles.slice(-period).map(c => c.close)
  
  return {
    resistance: Math.max(...closes),
    support: Math.min(...closes),
    level50: (Math.max(...closes) + Math.min(...closes)) / 2,
  }
}

/**
 * Detect trend
 */
export function detectTrend(data: number[]): 'up' | 'down' | 'range' {
  if (data.length < 20) return 'range'
  
  const recent = data.slice(-20)
  const avg = recent.reduce((a, b) => a + b) / recent.length
  const older = data.slice(-40, -20)
  const oldAvg = older.reduce((a, b) => a + b) / older.length
  
  const diff = ((avg - oldAvg) / oldAvg) * 100
  
  if (diff > 2) return 'up'
  if (diff < -2) return 'down'
  return 'range'
}

/**
 * All indicators calculation
 */
export function calculateAllIndicators(candles: CandleData[]) {
  const closes = candles.map(c => c.close)
  
  return {
    sma20: calculateSMA(closes, 20),
    sma50: calculateSMA(closes, 50),
    ema12: calculateEMA(closes, 12),
    ema26: calculateEMA(closes, 26),
    rsi: calculateRSI(closes),
    macd: calculateMACD(closes),
    bb: calculateBollingerBands(closes),
    atr: calculateATR(candles),
    stochastic: calculateStochastic(candles),
    momentum: calculateMomentum(closes),
    roc: calculateROC(closes),
    cci: calculateCCI(candles),
    vwap: calculateVWAP(candles),
    volatility: analyzeVolatility(closes),
    supportResistance: findSupportResistance(candles),
    trend: detectTrend(closes),
  }
}
