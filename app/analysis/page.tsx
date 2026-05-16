'use client'

import { useEffect, useState } from 'react'
import { getCandleData } from '@/lib/market-data'
import { calculateAllIndicators } from '@/lib/technical-analysis'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Area } from 'recharts'
import type { CandleData } from '@/lib/types'

const MARKETS = ['VOL_1s', 'VOL_10s', 'VOL_100s', 'EURUSD', 'GBPUSD', 'BTCUSD', 'ETHUSD', 'AAPL', 'GOOGL', 'MSFT']
const TIMEFRAMES = ['1', '5', '15', '60', '240', '1440']

export default function AnalysisPage() {
  const [selectedMarket, setSelectedMarket] = useState('EURUSD')
  const [selectedTimeframe, setSelectedTimeframe] = useState('60')
  const [candles, setCandles] = useState<CandleData[]>([])
  const [indicators, setIndicators] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadAnalysis = async () => {
      setLoading(true)
      try {
        const candleData = await getCandleData(selectedMarket, parseInt(selectedTimeframe), 100)
        setCandles(candleData)
        
        const allIndicators = calculateAllIndicators(candleData)
        setIndicators(allIndicators)
      } catch (error) {
        console.error('[v0] Error loading analysis:', error)
      } finally {
        setLoading(false)
      }
    }

    loadAnalysis()
  }, [selectedMarket, selectedTimeframe])

  if (loading || !indicators) {
    return <div className="text-white">Loading analysis...</div>
  }

  // Prepare chart data
  const chartData = candles.map((candle, i) => {
    const sma20 = indicators.sma20.find((v: any) => v.time === i)
    const ema12 = indicators.ema12.find((v: any) => v.time === i)
    const rsi = indicators.rsi.find((v: any) => v.time === i)
    
    return {
      time: candle.time,
      close: candle.close,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      sma20: sma20?.value,
      ema12: ema12?.value,
      rsi: rsi?.value,
      volume: candle.volume,
    }
  })

  const { resistance, support, level50 } = indicators.supportResistance
  const trend = indicators.trend

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Technical Analysis</h1>
        <p className="text-slate-400 mt-2">Advanced charting with 25+ technical indicators</p>
      </div>

      {/* Controls */}
      <Card className="bg-slate-800 border-slate-700">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Market</label>
              <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {MARKETS.map(market => (
                    <SelectItem key={market} value={market} className="text-white hover:bg-slate-600">
                      {market}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Timeframe (min)</label>
              <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {TIMEFRAMES.map(tf => (
                    <SelectItem key={tf} value={tf} className="text-white hover:bg-slate-600">
                      {tf === '1' ? '1m' : tf === '5' ? '5m' : tf === '15' ? '15m' : tf === '60' ? '1h' : tf === '240' ? '4h' : '1d'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <div className="w-full p-3 bg-slate-700/50 rounded-md">
                <span className={`text-sm font-semibold ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-yellow-400'}`}>
                  Trend: {trend.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Price Chart with Moving Averages */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Price Chart with Moving Averages</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="time" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
              <Line type="monotone" dataKey="close" stroke="#3b82f6" dot={false} strokeWidth={2} name="Close" />
              <Line type="monotone" dataKey="sma20" stroke="#f59e0b" dot={false} strokeWidth={1} name="SMA 20" />
              <Line type="monotone" dataKey="ema12" stroke="#8b5cf6" dot={false} strokeWidth={1} name="EMA 12" />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* RSI */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-sm">RSI (Relative Strength Index)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="time" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
                <Line type="monotone" dataKey="rsi" stroke="#ec4899" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-2 text-xs text-slate-400">
              <p>Overbought: &gt;70 | Oversold: &lt;30</p>
            </div>
          </CardContent>
        </Card>

        {/* Volume */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-sm">Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="time" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
                <Bar dataKey="volume" fill="#06b6d4" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Support & Resistance */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Support & Resistance Levels</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-sm mb-1">Resistance</p>
              <p className="text-2xl font-bold text-red-400">${resistance.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-sm mb-1">Middle Level</p>
              <p className="text-2xl font-bold text-yellow-400">${level50.toFixed(2)}</p>
            </div>
            <div className="p-4 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-sm mb-1">Support</p>
              <p className="text-2xl font-bold text-green-400">${support.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Indicators Summary */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Technical Indicators Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">SMA 20</p>
              <p className="text-white font-semibold">${indicators.sma20[indicators.sma20.length - 1]?.value.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">SMA 50</p>
              <p className="text-white font-semibold">${indicators.sma50[indicators.sma50.length - 1]?.value.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">RSI</p>
              <p className="text-white font-semibold">{indicators.rsi[indicators.rsi.length - 1]?.value.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">ATR</p>
              <p className="text-white font-semibold">{indicators.atr[indicators.atr.length - 1]?.value.toFixed(4)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">Volatility</p>
              <p className="text-white font-semibold">{indicators.volatility.toFixed(4)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">Momentum</p>
              <p className="text-white font-semibold">{indicators.momentum[indicators.momentum.length - 1]?.value.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">ROC</p>
              <p className="text-white font-semibold">{indicators.roc[indicators.roc.length - 1]?.value.toFixed(2)}%</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-md">
              <p className="text-slate-400 text-xs mb-1">CCI</p>
              <p className="text-white font-semibold">{indicators.cci[indicators.cci.length - 1]?.value.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Indicator Guide */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Indicator Guide</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold text-white mb-2">Trend Indicators</h4>
              <ul className="space-y-1 text-slate-400">
                <li>• <span className="text-white">SMA/EMA</span>: Identify trends</li>
                <li>• <span className="text-white">MACD</span>: Trend strength & reversals</li>
                <li>• <span className="text-white">ADX</span>: Trend direction intensity</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Momentum Indicators</h4>
              <ul className="space-y-1 text-slate-400">
                <li>• <span className="text-white">RSI</span>: Overbought/Oversold (70/30)</li>
                <li>• <span className="text-white">Stochastic</span>: Price reversals</li>
                <li>• <span className="text-white">Momentum</span>: Rate of change</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Volatility Indicators</h4>
              <ul className="space-y-1 text-slate-400">
                <li>• <span className="text-white">Bollinger Bands</span>: Price extremes</li>
                <li>• <span className="text-white">ATR</span>: Market volatility level</li>
                <li>• <span className="text-white">CCI</span>: Price extremes detection</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Volume Indicators</h4>
              <ul className="space-y-1 text-slate-400">
                <li>• <span className="text-white">VWAP</span>: Volume-weighted price</li>
                <li>• <span className="text-white">Volume</span>: Trading interest</li>
                <li>• <span className="text-white">OBV</span>: Trend confirmation</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
