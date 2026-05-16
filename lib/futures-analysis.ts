interface VolatilityIndexData {
  symbol: string
  price: number
  timestamp: number
}

interface SpreadData {
  fastIndex: string
  slowIndex: string
  fastPrice: number
  slowPrice: number
  spread: number
  correlation: number
  meanSpread: number
  stdDev: number
}

interface RegimeData {
  regime: 'trending_up' | 'trending_down' | 'ranging' | 'mean_reverting'
  strength: number
  volatility: number
  durationMinutes: number
}

export const futuresAnalysis = {
  // Compare multiple volatility indices
  compareVolatilityIndices(
    indices: { [key: string]: VolatilityIndexData[] }
  ): Map<string, SpreadData> {
    const spreads = new Map<string, SpreadData>()

    const indexKeys = Object.keys(indices)

    for (let i = 0; i < indexKeys.length - 1; i++) {
      for (let j = i + 1; j < indexKeys.length; j++) {
        const fastKey = indexKeys[i]
        const slowKey = indexKeys[j]

        const fastData = indices[fastKey]
        const slowData = indices[slowKey]

        if (fastData.length > 0 && slowData.length > 0) {
          const fastPrice = fastData[fastData.length - 1].price
          const slowPrice = slowData[slowData.length - 1].price
          const spread = slowPrice - fastPrice

          // Calculate historical correlation
          let sumProduct = 0
          let sumFastSq = 0
          let sumSlowSq = 0
          let avgFast = 0
          let avgSlow = 0

          const window = Math.min(fastData.length, slowData.length, 50)

          // Calculate averages
          for (let k = 0; k < window; k++) {
            avgFast += fastData[fastData.length - window + k].price
            avgSlow += slowData[slowData.length - window + k].price
          }
          avgFast /= window
          avgSlow /= window

          // Calculate correlation components
          for (let k = 0; k < window; k++) {
            const fDiff = fastData[fastData.length - window + k].price - avgFast
            const sDiff = slowData[slowData.length - window + k].price - avgSlow

            sumProduct += fDiff * sDiff
            sumFastSq += fDiff * fDiff
            sumSlowSq += sDiff * sDiff
          }

          const correlation =
            Math.sqrt(sumFastSq * sumSlowSq) > 0
              ? sumProduct / Math.sqrt(sumFastSq * sumSlowSq)
              : 0

          // Calculate mean and std dev of spread
          let meanSpread = 0
          let spreadSum = 0
          const spreadData: number[] = []

          for (let k = 0; k < window; k++) {
            const s = slowData[slowData.length - window + k].price - fastData[fastData.length - window + k].price
            spreadData.push(s)
            spreadSum += s
          }

          meanSpread = spreadSum / window

          let variance = 0
          for (const s of spreadData) {
            variance += (s - meanSpread) ** 2
          }
          const stdDev = Math.sqrt(variance / window)

          spreads.set(`${fastKey}_vs_${slowKey}`, {
            fastIndex: fastKey,
            slowIndex: slowKey,
            fastPrice,
            slowPrice,
            spread,
            correlation,
            meanSpread,
            stdDev,
          })
        }
      }
    }

    return spreads
  },

  // Detect volatility regime
  detectRegime(prices: number[]): RegimeData {
    if (prices.length < 20) {
      return {
        regime: 'ranging',
        strength: 0,
        volatility: 0,
        durationMinutes: 0,
      }
    }

    // Calculate returns
    const returns: number[] = []
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i - 1]) / prices[i - 1])
    }

    // Calculate volatility
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length
    let variance = 0
    for (const r of returns) {
      variance += (r - avgReturn) ** 2
    }
    const volatility = Math.sqrt(variance / returns.length)

    // Calculate trend strength
    const recentReturns = returns.slice(-10)
    const trendDirection = recentReturns.reduce((a, b) => a + (b > 0 ? 1 : -1), 0) / 10

    let regime: RegimeData['regime'] = 'ranging'
    let strength = 0

    if (volatility > 0.05) {
      regime = trendDirection > 0.3 ? 'trending_up' : trendDirection < -0.3 ? 'trending_down' : 'mean_reverting'
      strength = Math.abs(trendDirection)
    } else if (volatility > 0.02) {
      regime = 'ranging'
      strength = 0.5
    } else {
      regime = 'ranging'
      strength = 0.2
    }

    return {
      regime,
      strength,
      volatility,
      durationMinutes: prices.length, // Simplified
    }
  },

  // Detect arbitrage opportunities
  detectArbitrage(spreads: Map<string, SpreadData>, threshold = 2): SpreadData[] {
    const opportunities: SpreadData[] = []

    for (const [key, spread] of spreads.entries()) {
      // Check if spread is more than threshold std devs away from mean
      const zScore = Math.abs((spread.spread - spread.meanSpread) / spread.stdDev)

      if (zScore > threshold) {
        opportunities.push(spread)
      }
    }

    return opportunities.sort((a, b) => {
      const zA = Math.abs((a.spread - a.meanSpread) / a.stdDev)
      const zB = Math.abs((b.spread - b.meanSpread) / b.stdDev)
      return zB - zA // Sort by z-score descending
    })
  },

  // Calculate Greeks for digital contracts (simplified)
  calculateDigitGreeks(
    currentPrice: number,
    strikePrice: number,
    timeToExpiry: number,
    volatility: number
  ) {
    const intrinsicValue = currentPrice > strikePrice ? 1 : 0
    const moneyness = currentPrice / strikePrice

    // Simplified delta calculation
    const delta =
      timeToExpiry > 0
        ? (1 / (1 + Math.exp(-Math.log(moneyness) / (volatility * Math.sqrt(timeToExpiry))))) * 2 - 1
        : intrinsicValue

    // Simplified gamma calculation
    const gamma = (1 / (strikePrice * volatility * Math.sqrt(timeToExpiry))) * Math.exp(-Math.log(moneyness) ** 2 / (2 * volatility ** 2 * timeToExpiry))

    // Simplified vega calculation
    const vega = strikePrice * Math.sqrt(timeToExpiry) * Math.exp(-Math.log(moneyness) ** 2 / (2 * volatility ** 2 * timeToExpiry)) * 0.01

    // Simplified theta calculation
    const theta = -currentPrice * volatility / (2 * Math.sqrt(timeToExpiry)) * Math.exp(-Math.log(moneyness) ** 2 / (2 * volatility ** 2 * timeToExpiry)) / 365

    return {
      delta: Math.min(Math.max(delta, -1), 1),
      gamma,
      vega,
      theta,
      intrinsicValue,
    }
  },

  // Calculate Value at Risk (VaR)
  calculateVaR(returns: number[], confidenceLevel = 0.95): number {
    const sorted = [...returns].sort((a, b) => a - b)
    const index = Math.floor(sorted.length * (1 - confidenceLevel))
    return sorted[index]
  },

  // Calculate maximum drawdown
  calculateMaxDrawdown(prices: number[]): number {
    let maxPrice = prices[0]
    let maxDrawdown = 0

    for (const price of prices) {
      if (price > maxPrice) {
        maxPrice = price
      }
      const drawdown = (price - maxPrice) / maxPrice
      if (drawdown < maxDrawdown) {
        maxDrawdown = drawdown
      }
    }

    return maxDrawdown
  },

  // Calculate Sharpe ratio
  calculateSharpeRatio(returns: number[], riskFreeRate = 0.02): number {
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length
    let variance = 0
    for (const r of returns) {
      variance += (r - avgReturn) ** 2
    }
    const stdDev = Math.sqrt(variance / returns.length)

    return (avgReturn - riskFreeRate) / stdDev
  },

  // Margin requirement calculator
  calculateMarginRequired(
    notionalValue: number,
    leverageRatio: number = 50
  ): number {
    return notionalValue / leverageRatio
  },

  // Volatility regimes heatmap data
  generateVolatilityHeatmap(
    indices: { [key: string]: VolatilityIndexData[] }
  ): Array<{ index: string; volatility: number; trend: string }> {
    const heatmapData: Array<{ index: string; volatility: number; trend: string }> = []

    for (const [indexName, data] of Object.entries(indices)) {
      if (data.length < 2) continue

      const prices = data.map((d) => d.price)
      const regime = this.detectRegime(prices)

      // Calculate recent volatility
      const recentPrices = prices.slice(-20)
      let volatility = 0
      const avgPrice = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length

      for (const p of recentPrices) {
        volatility += (p - avgPrice) ** 2
      }
      volatility = Math.sqrt(volatility / recentPrices.length) / avgPrice

      heatmapData.push({
        index: indexName,
        volatility,
        trend: regime.regime,
      })
    }

    return heatmapData.sort((a, b) => b.volatility - a.volatility)
  },
}

export default futuresAnalysis
