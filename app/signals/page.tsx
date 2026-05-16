'use client'

import { useEffect, useState } from 'react'
import { getCandleData, getMarketData } from '@/lib/market-data'
import { generateAISignal, generateDigitPrediction, analyzeSignalAgreement } from '@/lib/ai-signals'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { TradingSignal } from '@/lib/ai-signals'
import type { CandleData } from '@/lib/types'

interface SignalData {
  symbol: string
  signal: TradingSignal | null
  digitPrediction: any | null
  agreement: any | null
  loading: boolean
  error: string | null
}

const WATCHED_MARKETS = ['EURUSD', 'GBPUSD', 'BTCUSD', 'AAPL', 'VOL_100s', 'VOL_1s']

export default function AISignalsPage() {
  const [signals, setSignals] = useState<Record<string, SignalData>>({})
  const [selectedSignal, setSelectedSignal] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState(new Date())

  useEffect(() => {
    const loadSignals = async () => {
      const newSignals: Record<string, SignalData> = {}

      for (const symbol of WATCHED_MARKETS) {
        newSignals[symbol] = {
          symbol,
          signal: null,
          digitPrediction: null,
          agreement: null,
          loading: true,
          error: null,
        }

        try {
          // Get candle data
          const candles = await getCandleData(symbol, 60, 100)
          const market = await getMarketData(symbol)

          // Generate AI signal
          const signal = await generateAISignal(symbol, candles, market.price)
          
          // Generate digit prediction for volatility indices
          let digitPrediction = null
          if (symbol.includes('VOL')) {
            digitPrediction = await generateDigitPrediction(symbol, candles)
          }

          // Analyze signal agreement
          const agreement = analyzeSignalAgreement(candles, market.price)

          newSignals[symbol] = {
            symbol,
            signal,
            digitPrediction,
            agreement,
            loading: false,
            error: null,
          }
        } catch (error) {
          console.error(`[v0] Error loading signal for ${symbol}:`, error)
          newSignals[symbol].error = (error as Error).message
          newSignals[symbol].loading = false
        }
      }

      setSignals(newSignals)
      setLastUpdate(new Date())
      if (!selectedSignal && WATCHED_MARKETS.length > 0) {
        setSelectedSignal(WATCHED_MARKETS[0])
      }
    }

    loadSignals()
    const interval = setInterval(loadSignals, 60000) // Update every minute
    return () => clearInterval(interval)
  }, [selectedSignal])

  const currentSignal = selectedSignal ? signals[selectedSignal] : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">AI Trading Signals</h1>
        <p className="text-slate-400 mt-2">AI-powered trading signals with digit predictions for volatility markets</p>
        <p className="text-slate-500 text-sm mt-1">Last updated: {lastUpdate.toLocaleTimeString()}</p>
      </div>

      {/* Signal Grid Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {WATCHED_MARKETS.map(symbol => {
          const data = signals[symbol]
          if (!data) return null

          return (
            <button
              key={symbol}
              onClick={() => setSelectedSignal(symbol)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedSignal === symbol
                  ? 'bg-slate-700 border-blue-500'
                  : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-white font-semibold">{symbol}</h3>
                {data.loading ? (
                  <span className="text-xs text-slate-400">Loading...</span>
                ) : data.error ? (
                  <span className="text-xs text-red-400">Error</span>
                ) : (
                  <Badge className={
                    data.signal?.signal === 'BUY'
                      ? 'bg-green-900 text-green-300'
                      : data.signal?.signal === 'SELL'
                      ? 'bg-red-900 text-red-300'
                      : 'bg-yellow-900 text-yellow-300'
                  }>
                    {data.signal?.signal}
                  </Badge>
                )}
              </div>

              {!data.loading && data.signal && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Confidence</span>
                    <span className="text-white font-semibold">{data.signal.confidence}%</span>
                  </div>
                  {data.agreement && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Agreement</span>
                      <span className="text-white font-semibold">{data.agreement.agreementPercent.toFixed(0)}%</span>
                    </div>
                  )}
                  {data.digitPrediction && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Digit Pred</span>
                      <span className="text-white font-semibold">{data.digitPrediction.predicted_digit}</span>
                    </div>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Detailed Signal Analysis */}
      {currentSignal && !currentSignal.loading && currentSignal.signal && (
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Signal Details: {currentSignal.symbol}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Signal Card */}
            <div className={`p-4 rounded-lg border-2 ${
              currentSignal.signal.signal === 'BUY'
                ? 'bg-green-900/20 border-green-700'
                : currentSignal.signal.signal === 'SELL'
                ? 'bg-red-900/20 border-red-700'
                : 'bg-yellow-900/20 border-yellow-700'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`text-2xl font-bold ${
                  currentSignal.signal.signal === 'BUY'
                    ? 'text-green-400'
                    : currentSignal.signal.signal === 'SELL'
                    ? 'text-red-400'
                    : 'text-yellow-400'
                }`}>
                  {currentSignal.signal.signal}
                </h3>
                <span className={`text-3xl font-bold ${
                  currentSignal.signal.signal === 'BUY'
                    ? 'text-green-400'
                    : currentSignal.signal.signal === 'SELL'
                    ? 'text-red-400'
                    : 'text-yellow-400'
                }`}>
                  {currentSignal.signal.confidence}%
                </span>
              </div>
              <p className="text-slate-300">{currentSignal.signal.reason}</p>
            </div>

            {/* Trading Levels */}
            {currentSignal.signal.entry_price && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-3 bg-slate-700/50 rounded">
                  <p className="text-slate-400 text-sm mb-1">Entry Price</p>
                  <p className="text-white font-semibold text-lg">${currentSignal.signal.entry_price.toFixed(2)}</p>
                </div>
                <div className="p-3 bg-red-900/20 rounded">
                  <p className="text-slate-400 text-sm mb-1">Stop Loss</p>
                  <p className="text-red-400 font-semibold text-lg">${currentSignal.signal.stop_loss?.toFixed(2)}</p>
                </div>
                <div className="p-3 bg-green-900/20 rounded">
                  <p className="text-slate-400 text-sm mb-1">Take Profit</p>
                  <p className="text-green-400 font-semibold text-lg">${currentSignal.signal.take_profit?.toFixed(2)}</p>
                </div>
                <div className="p-3 bg-slate-700/50 rounded">
                  <p className="text-slate-400 text-sm mb-1">Risk/Reward</p>
                  <p className="text-white font-semibold text-lg">1:{currentSignal.signal.risk_reward_ratio?.toFixed(1)}</p>
                </div>
              </div>
            )}

            {/* Signal Agreement */}
            {currentSignal.agreement && (
              <div>
                <h4 className="text-white font-semibold mb-3">Indicator Agreement</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(currentSignal.agreement.agreement || {}).map(([key, value]) => (
                    <div key={key} className="p-3 bg-slate-700/50 rounded flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                      <span className="text-slate-300 text-sm capitalize">{key.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 p-3 bg-slate-700/50 rounded">
                  <p className="text-slate-400 text-sm">Indicator Agreement Score</p>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex-1 bg-slate-600 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full ${currentSignal.agreement.agreementPercent >= 80 ? 'bg-green-500' : 'bg-yellow-500'}`}
                        style={{ width: `${currentSignal.agreement.agreementPercent}%` }}
                      ></div>
                    </div>
                    <span className="text-white font-semibold w-12 text-right">{currentSignal.agreement.agreementPercent.toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Digit Prediction */}
            {currentSignal.digitPrediction && (
              <div className="p-4 bg-purple-900/20 border border-purple-700 rounded-lg">
                <h4 className="text-purple-300 font-semibold mb-2">Digit Prediction (Volatility Market)</h4>
                <div className="flex items-end gap-4">
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Predicted Digit</p>
                    <p className="text-5xl font-bold text-purple-400">{currentSignal.digitPrediction.predicted_digit}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Confidence</p>
                    <p className="text-2xl font-bold text-purple-300">{currentSignal.digitPrediction.confidence.toFixed(0)}%</p>
                  </div>
                </div>
                <p className="text-purple-300 text-sm mt-3">{currentSignal.digitPrediction.reasoning}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Signal Explanation */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">How AI Signals Work</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-300">
          <div className="p-3 bg-slate-700/50 rounded">
            <p className="text-white font-semibold mb-1">🤖 AI Analysis</p>
            <p>Groq AI analyzes 25+ technical indicators including RSI, MACD, trend analysis, and support/resistance levels</p>
          </div>
          <div className="p-3 bg-slate-700/50 rounded">
            <p className="text-white font-semibold mb-1">📊 Confidence Score</p>
            <p>Based on agreement between multiple indicators. 80%+ agreement = strong signal, &lt;50% = weak signal</p>
          </div>
          <div className="p-3 bg-slate-700/50 rounded">
            <p className="text-white font-semibold mb-1">🎯 Risk Management</p>
            <p>Automatic stop-loss and take-profit calculation based on ATR. Risk/reward ratio minimizes losses</p>
          </div>
          <div className="p-3 bg-slate-700/50 rounded">
            <p className="text-white font-semibold mb-1">🔮 Digit Prediction</p>
            <p>For volatility indices (VOL_1s, VOL_10s, etc), AI predicts the next digit with pattern analysis</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
