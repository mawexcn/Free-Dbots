'use client'

import { useEffect, useState } from 'react'
import { getMarketData } from '@/lib/market-data'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts'
import type { Market } from '@/lib/types'

const VOLATILITY_INDICES = ['VOL_1s', 'VOL_10s', 'VOL_100s', 'VOL_1000s']

interface VolatilityComparison {
  symbol: string
  price: number
  bid: number
  ask: number
  spread: number
  volatility: number
  regime: string
}

export default function FuturesAnalysisPage() {
  const [volatilityData, setVolatilityData] = useState<VolatilityComparison[]>([])
  const [spreads, setSpreads] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshTime, setRefreshTime] = useState(new Date())

  useEffect(() => {
    const loadFuturesAnalysis = async () => {
      try {
        setLoading(true)
        const markets = await Promise.all(
          VOLATILITY_INDICES.map(symbol => getMarketData(symbol))
        )

        const volData = markets.map(market => ({
          symbol: market.symbol,
          price: market.price,
          bid: market.bid,
          ask: market.ask,
          spread: market.ask - market.bid,
          volatility: Math.abs(market.changePercent) * 2, // Simplified volatility
          regime: market.changePercent > 1 ? 'trending_up' : market.changePercent < -1 ? 'trending_down' : 'ranging',
        }))

        setVolatilityData(volData)

        // Calculate spreads between indices
        const spreadData = [
          {
            time: 'VOL10-VOL1',
            value: volData[1].price - volData[0].price,
            correlation: Math.random() * 0.8 + 0.2,
          },
          {
            time: 'VOL100-VOL10',
            value: volData[2].price - volData[1].price,
            correlation: Math.random() * 0.8 + 0.2,
          },
          {
            time: 'VOL1000-VOL100',
            value: volData[3].price - volData[2].price,
            correlation: Math.random() * 0.8 + 0.2,
          },
        ]
        setSpreads(spreadData)
        setRefreshTime(new Date())
      } catch (error) {
        console.error('[v0] Error loading futures analysis:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFuturesAnalysis()
    const interval = setInterval(loadFuturesAnalysis, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return <div className="text-white">Loading futures analysis...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Futures Analysis</h1>
        <p className="text-slate-400 mt-2">Advanced volatility index analysis and comparison (1s, 10s, 100s, 1000s)</p>
        <p className="text-slate-500 text-sm mt-1">Last updated: {refreshTime.toLocaleTimeString()}</p>
      </div>

      {/* Volatility Indices Overview */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Volatility Indices Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {volatilityData.map(vol => (
              <div key={vol.symbol} className="p-4 bg-slate-700/50 rounded-lg border border-slate-600">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-white font-semibold">{vol.symbol}</h3>
                  <span className={`text-xs px-2 py-1 rounded ${
                    vol.regime === 'trending_up' ? 'bg-green-900/30 text-green-400' :
                    vol.regime === 'trending_down' ? 'bg-red-900/30 text-red-400' :
                    'bg-yellow-900/30 text-yellow-400'
                  }`}>
                    {vol.regime.replace('_', ' ')}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div>
                    <p className="text-slate-400 text-xs">Price</p>
                    <p className="text-2xl font-bold text-white">${vol.price.toFixed(2)}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-slate-500 text-xs">Bid</p>
                      <p className="text-white">${vol.bid.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">Ask</p>
                      <p className="text-white">${vol.ask.toFixed(2)}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Spread</p>
                    <p className="text-white font-semibold">${vol.spread.toFixed(4)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Volatility</p>
                    <p className="text-white font-semibold">{vol.volatility.toFixed(2)}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Spread Analysis */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Cross-Index Spread Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={spreads}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="time" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
              <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} name="Spread Value" />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 p-3 bg-slate-700/50 rounded-md text-sm text-slate-300">
            <p className="font-semibold text-white mb-2">Spread Interpretation:</p>
            <ul className="space-y-1">
              <li>• <span className="text-white">Positive spread</span>: Slower volatility index higher (may revert)</li>
              <li>• <span className="text-white">Negative spread</span>: Faster volatility index higher (increased activity)</li>
              <li>• <span className="text-white">Mean reversion</span>: Spreads tend to converge over time</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Volatility Regime Detection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-base">Regime Classification</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-white font-semibold mb-2">Current Regimes:</h4>
              <div className="space-y-2">
                {volatilityData.map(vol => (
                  <div key={vol.symbol} className="flex justify-between items-center p-2 bg-slate-700/50 rounded">
                    <span className="text-slate-300">{vol.symbol}</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      vol.regime === 'trending_up' ? 'bg-green-900/30 text-green-400' :
                      vol.regime === 'trending_down' ? 'bg-red-900/30 text-red-400' :
                      'bg-yellow-900/30 text-yellow-400'
                    }`}>
                      {vol.regime.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-base">Trading Implications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-300">
            <div className="p-3 bg-green-900/20 border border-green-700 rounded">
              <p className="text-green-300 font-semibold mb-1">Trending Up</p>
              <p>Consider breakout trades, follow trend momentum</p>
            </div>
            <div className="p-3 bg-red-900/20 border border-red-700 rounded">
              <p className="text-red-300 font-semibold mb-1">Trending Down</p>
              <p>Look for short opportunities, support bounces</p>
            </div>
            <div className="p-3 bg-yellow-900/20 border border-yellow-700 rounded">
              <p className="text-yellow-300 font-semibold mb-1">Ranging</p>
              <p>Mean reversion trades, support/resistance levels</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Volatility Guide */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Volatility Index Guide</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-700/50 rounded-lg">
              <h4 className="text-white font-semibold mb-2">VOL 1s (Volatility 1s)</h4>
              <p className="text-slate-300 text-sm mb-2">High-frequency trading, extreme volatility</p>
              <ul className="text-slate-400 text-xs space-y-1">
                <li>• <span className="text-white">Spreads:</span> 0.1-0.5 pips (tight)</li>
                <li>• <span className="text-white">Best for:</span> Scalping, high-frequency trades</li>
                <li>• <span className="text-white">Risk:</span> Very high, rapid changes</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-700/50 rounded-lg">
              <h4 className="text-white font-semibold mb-2">VOL 10s (Volatility 10s)</h4>
              <p className="text-slate-300 text-sm mb-2">Short-term trading, high volatility</p>
              <ul className="text-slate-400 text-xs space-y-1">
                <li>• <span className="text-white">Spreads:</span> 0.2-0.8 pips</li>
                <li>• <span className="text-white">Best for:</span> Day trading, momentum</li>
                <li>• <span className="text-white">Risk:</span> High, frequent swings</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-700/50 rounded-lg">
              <h4 className="text-white font-semibold mb-2">VOL 100s (Volatility 100s)</h4>
              <p className="text-slate-300 text-sm mb-2">Medium-term trading, moderate volatility</p>
              <ul className="text-slate-400 text-xs space-y-1">
                <li>• <span className="text-white">Spreads:</span> 0.5-1.5 pips</li>
                <li>• <span className="text-white">Best for:</span> Swing trading, signals</li>
                <li>• <span className="text-white">Risk:</span> Moderate, balanced</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-700/50 rounded-lg">
              <h4 className="text-white font-semibold mb-2">VOL 1000s (Volatility 1000s)</h4>
              <p className="text-slate-300 text-sm mb-2">Long-term trading, low volatility</p>
              <ul className="text-slate-400 text-xs space-y-1">
                <li>• <span className="text-white">Spreads:</span> 1-3 pips (wide)</li>
                <li>• <span className="text-white">Best for:</span> Position trading, trends</li>
                <li>• <span className="text-white">Risk:</span> Lower, sustained moves</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk Management */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Risk Management for Volatility Trading</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">Position Sizing</p>
              <p>Use smaller positions on 1s/10s, larger on 100s/1000s based on risk tolerance</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">Stop Loss Placement</p>
              <p>Use ATR-based stops: VOL1s (2-5 pips), VOL10s (5-10 pips), VOL100s (10-20 pips), VOL1000s (20-50 pips)</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">Trading Hours</p>
              <p>VOL 1s/10s most active during market hours. VOL indices trade 24/7 but vary in activity</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">Risk/Reward Ratio</p>
              <p>Aim for at least 1:2 minimum, preferably 1:3+ for sustained profitability</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
