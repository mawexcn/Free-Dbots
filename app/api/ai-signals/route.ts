import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { techAnalysis } from '@/lib/technical-analysis'

export async function POST(request: NextRequest) {
  try {
    const { symbol, marketType, timeframe = '1h' } = await request.json()

    if (!symbol || !marketType) {
      return NextResponse.json(
        { error: 'Missing required parameters: symbol, marketType' },
        { status: 400 }
      )
    }

    // Fetch recent market data
    const { data: marketData, error: marketError } = await supabase
      .from('market_cache')
      .select('*')
      .eq('symbol', symbol)
      .order('timestamp', { ascending: false })
      .limit(100)

    if (marketError || !marketData) {
      return NextResponse.json(
        { error: 'Failed to fetch market data' },
        { status: 500 }
      )
    }

    // Prepare candles for analysis
    const candles = marketData
      .reverse()
      .map((data: any) => ({
        open: data.price * 0.98,
        high: data.price * 1.02,
        low: data.price * 0.96,
        close: data.price,
        volume: data.volume || 1000,
        time: new Date(data.timestamp).getTime(),
      }))

    if (candles.length < 20) {
      return NextResponse.json(
        { error: 'Insufficient data for analysis' },
        { status: 400 }
      )
    }

    // Calculate indicators
    const indicators = techAnalysis.calculateAllIndicators(candles)

    // Generate signal
    let signal: 'BUY' | 'SELL' | 'HOLD' = 'HOLD'
    let confidence = 0
    let reasoning = ''
    let reasons: string[] = []

    // RSI Analysis
    if (indicators.rsi) {
      const rsi = indicators.rsi[indicators.rsi.length - 1]
      if (rsi < 30) {
        signal = 'BUY'
        confidence += 25
        reasons.push(`RSI ${rsi.toFixed(2)} indicates oversold conditions`)
      } else if (rsi > 70) {
        signal = 'SELL'
        confidence += 25
        reasons.push(`RSI ${rsi.toFixed(2)} indicates overbought conditions`)
      }
    }

    // MACD Analysis
    if (indicators.macd && indicators.macd.length > 1) {
      const current = indicators.macd[indicators.macd.length - 1]
      const previous = indicators.macd[indicators.macd.length - 2]

      if (current.macd > current.signal && previous.macd <= previous.signal) {
        signal = 'BUY'
        confidence += 20
        reasons.push('MACD crossed above signal line (bullish)')
      } else if (current.macd < current.signal && previous.macd >= previous.signal) {
        signal = 'SELL'
        confidence += 20
        reasons.push('MACD crossed below signal line (bearish)')
      }
    }

    // Bollinger Bands Analysis
    if (indicators.bollinger && indicators.bollinger.length > 0) {
      const bb = indicators.bollinger[indicators.bollinger.length - 1]
      const currentPrice = candles[candles.length - 1].close

      if (currentPrice < bb.lower * 1.01) {
        signal = 'BUY'
        confidence += 15
        reasons.push(`Price near lower Bollinger Band (${bb.lower.toFixed(2)})`)
      } else if (currentPrice > bb.upper * 0.99) {
        signal = 'SELL'
        confidence += 15
        reasons.push(`Price near upper Bollinger Band (${bb.upper.toFixed(2)})`)
      }
    }

    // Moving Average Analysis
    if (indicators.sma && indicators.ema) {
      const sma = indicators.sma[indicators.sma.length - 1]
      const ema = indicators.ema[indicators.ema.length - 1]
      const currentPrice = candles[candles.length - 1].close

      if (currentPrice > sma && currentPrice > ema && sma > ema) {
        signal = 'BUY'
        confidence += 10
        reasons.push('Price above both SMA and EMA (uptrend)')
      } else if (currentPrice < sma && currentPrice < ema && sma < ema) {
        signal = 'SELL'
        confidence += 10
        reasons.push('Price below both SMA and EMA (downtrend)')
      }
    }

    // Stochastic Analysis
    if (indicators.stochastic) {
      const stoch = indicators.stochastic[indicators.stochastic.length - 1]
      if (stoch.k < 20) {
        signal = 'BUY'
        confidence += 10
        reasons.push(`Stochastic K ${stoch.k.toFixed(2)} indicates oversold`)
      } else if (stoch.k > 80) {
        signal = 'SELL'
        confidence += 10
        reasons.push(`Stochastic K ${stoch.k.toFixed(2)} indicates overbought`)
      }
    }

    reasoning = reasons.join('. ')
    confidence = Math.min(confidence, 100)

    // Check for conflicting signals
    const macdBuyish = indicators.macd && indicators.macd.length > 1 &&
      indicators.macd[indicators.macd.length - 1].macd > indicators.macd[indicators.macd.length - 1].signal
    const rsiBuyish = indicators.rsi && indicators.rsi[indicators.rsi.length - 1] < 50
    const smaBuyish = indicators.sma && indicators.ema &&
      candles[candles.length - 1].close > indicators.sma[indicators.sma.length - 1]

    if (!macdBuyish && !rsiBuyish && !smaBuyish && signal === 'BUY') {
      signal = 'HOLD'
      confidence = Math.max(0, confidence - 30)
      reasoning += '. Mixed signals detected - reducing confidence'
    }

    // Store signal in database
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      await supabase.from('ai_signals').insert({
        user_id: user.id,
        symbol,
        market_type: marketType,
        signal,
        confidence,
        reason: reasoning,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 1800000).toISOString(), // 30 min expiry
      })
    }

    return NextResponse.json({
      signal,
      confidence,
      reasoning,
      indicators: {
        rsi: indicators.rsi ? indicators.rsi[indicators.rsi.length - 1] : null,
        macd: indicators.macd ? indicators.macd[indicators.macd.length - 1] : null,
        bollinger: indicators.bollinger ? indicators.bollinger[indicators.bollinger.length - 1] : null,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error generating AI signal:', error)
    return NextResponse.json(
      { error: 'Failed to generate signal' },
      { status: 500 }
    )
  }
}
