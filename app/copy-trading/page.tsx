'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts'

interface Trader {
  id: string
  username: string
  totalFollowers: number
  monthlyPnl: number
  winRate: number
  totalTrades: number
  specialization: string
  rating: number
  copiedBy: boolean
}

interface CopyTrade {
  id: string
  traderName: string
  symbol: string
  direction: 'BUY' | 'SELL'
  entryPrice: number
  currentPrice: number
  quantity: number
  pnl: number
  pnlPercent: number
  timestamp: string
}

export default function CopyTradingPage() {
  const [copiedTraders, setCopiedTraders] = useState<string[]>([])
  const [copyTrades, setCopyTrades] = useState<CopyTrade[]>([])
  const [scalingFactor, setScalingFactor] = useState(1)
  const [totalCopyTradePnl, setTotalCopyTradePnl] = useState(0)

  const topTraders: Trader[] = [
    {
      id: '1',
      username: 'TrendMaster',
      totalFollowers: 1250,
      monthlyPnl: 15420,
      winRate: 72,
      totalTrades: 245,
      specialization: 'Volatility Indices',
      rating: 4.8,
      copiedBy: copiedTraders.includes('1'),
    },
    {
      id: '2',
      username: 'SwingKing',
      totalFollowers: 850,
      monthlyPnl: 12300,
      winRate: 68,
      totalTrades: 180,
      specialization: 'Forex Pairs',
      rating: 4.6,
      copiedBy: copiedTraders.includes('2'),
    },
    {
      id: '3',
      username: 'CryptoVault',
      totalFollowers: 1500,
      monthlyPnl: 18750,
      winRate: 75,
      totalTrades: 320,
      specialization: 'Crypto Futures',
      rating: 4.9,
      copiedBy: copiedTraders.includes('3'),
    },
    {
      id: '4',
      username: 'ForexNinja',
      totalFollowers: 620,
      monthlyPnl: 9850,
      winRate: 65,
      totalTrades: 150,
      specialization: 'Forex & Commodities',
      rating: 4.5,
      copiedBy: copiedTraders.includes('4'),
    },
    {
      id: '5',
      username: 'BreakoutBot',
      totalFollowers: 920,
      monthlyPnl: 14200,
      winRate: 70,
      totalTrades: 210,
      specialization: 'Breakout Strategies',
      rating: 4.7,
      copiedBy: copiedTraders.includes('5'),
    },
  ]

  const toggleCopyTrader = (traderId: string) => {
    setCopiedTraders((prev) =>
      prev.includes(traderId) ? prev.filter((id) => id !== traderId) : [...prev, traderId]
    )
  }

  // Simulate copy trades from followed traders
  const generateMockCopyTrades = () => {
    const markets = ['VOL10s', 'VOL100s', 'EUR/USD', 'BTC/USD', 'AAPL']
    const mockTrades: CopyTrade[] = copiedTraders.slice(0, 2).map((traderId, idx) => {
      const trader = topTraders.find((t) => t.id === traderId)
      const symbol = markets[Math.floor(Math.random() * markets.length)]
      const direction = Math.random() > 0.5 ? 'BUY' : 'SELL'
      const entryPrice = 100 + Math.random() * 50
      const currentPrice = entryPrice + (Math.random() - 0.5) * 10
      const quantity = Math.floor((10 * scalingFactor * (50 + Math.random() * 150)) / entryPrice)
      const pnl = direction === 'BUY' ? (currentPrice - entryPrice) * quantity : (entryPrice - currentPrice) * quantity

      return {
        id: Math.random().toString(36).substr(2, 9),
        traderName: trader?.username || 'Unknown',
        symbol,
        direction,
        entryPrice: parseFloat(entryPrice.toFixed(2)),
        currentPrice: parseFloat(currentPrice.toFixed(2)),
        quantity,
        pnl: parseFloat(pnl.toFixed(2)),
        pnlPercent: parseFloat(((pnl / (entryPrice * quantity)) * 100).toFixed(2)),
        timestamp: new Date().toISOString(),
      }
    })

    setCopyTrades((prev) => [...mockTrades, ...prev.slice(0, 9)])

    const totalPnl = mockTrades.reduce((sum, trade) => sum + trade.pnl, 0)
    setTotalCopyTradePnl((prev) => prev + totalPnl)
  }

  // Auto-generate copy trades every 10 seconds
  useState(() => {
    const interval = setInterval(() => {
      if (copiedTraders.length > 0) {
        generateMockCopyTrades()
      }
    }, 10000)
    return () => clearInterval(interval)
  })

  const performanceData = [
    { name: 'Week 1', pnl: 1200 },
    { name: 'Week 2', pnl: 1850 },
    { name: 'Week 3', pnl: 950 },
    { name: 'Week 4', pnl: 2100 },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Followed Traders</div>
          <div className="text-2xl font-bold text-white">{copiedTraders.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            Total followers: {topTraders
              .filter((t) => copiedTraders.includes(t.id))
              .reduce((sum, t) => sum + t.totalFollowers, 0)}
          </div>
        </Card>
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Active Copy Trades</div>
          <div className="text-2xl font-bold text-white">{copyTrades.length}</div>
        </Card>
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Total Copy Trade P&L</div>
          <div className={`text-2xl font-bold ${totalCopyTradePnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {totalCopyTradePnl > 0 ? '+' : ''}{totalCopyTradePnl.toFixed(2)}
          </div>
        </Card>
      </div>

      <Tabs defaultValue="traders" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-slate-800 border-slate-700">
          <TabsTrigger value="traders">Top Traders</TabsTrigger>
          <TabsTrigger value="mytrades">My Copy Trades ({copyTrades.length})</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="traders" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Top Traders to Copy</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Copy Trade Scaling Factor: {scalingFactor.toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.1"
                value={scalingFactor}
                onChange={(e) => setScalingFactor(Number(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-xs text-slate-400 mt-1">
                Adjust position size: 0.5x reduces risk, 2x+ increases risk
              </div>
            </div>

            <div className="grid gap-4">
              {topTraders.map((trader) => (
                <div
                  key={trader.id}
                  className="p-4 bg-slate-700 rounded-lg border border-slate-600 hover:border-slate-500 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="text-white font-semibold text-lg">{trader.username}</h4>
                      <p className="text-sm text-slate-400">{trader.specialization}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold text-yellow-500">★ {trader.rating}</div>
                      <div className="text-xs text-slate-400">{trader.totalFollowers} followers</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mb-4 text-center text-sm">
                    <div>
                      <div className="text-slate-400">Monthly P&L</div>
                      <div className="text-green-500 font-semibold">+${trader.monthlyPnl.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Win Rate</div>
                      <div className="text-blue-400 font-semibold">{trader.winRate}%</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Total Trades</div>
                      <div className="text-white font-semibold">{trader.totalTrades}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Avg P&L/Trade</div>
                      <div className="text-green-500 font-semibold">
                        +${Math.round(trader.monthlyPnl / trader.totalTrades)}
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => toggleCopyTrader(trader.id)}
                    className={`w-full ${
                      trader.copiedBy
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {trader.copiedBy ? 'Stop Copying' : 'Copy This Trader'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="mytrades" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Active Copied Trades</h3>

            {copyTrades.length === 0 ? (
              <p className="text-slate-400">Start copying traders to see their trades automatically execute here.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {copyTrades.map((trade) => (
                  <div
                    key={trade.id}
                    className="flex items-center justify-between p-3 bg-slate-700 rounded-lg border border-slate-600"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{trade.traderName}</span>
                        <span className={`px-2 py-1 text-xs rounded font-semibold ${
                          trade.direction === 'BUY' ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                        }`}>
                          {trade.direction}
                        </span>
                        <span className="text-slate-400">{trade.symbol}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Entry: {trade.entryPrice} | Current: {trade.currentPrice} | Qty: {trade.quantity}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-semibold ${trade.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {trade.pnl > 0 ? '+' : ''}{trade.pnl.toFixed(2)}
                      </div>
                      <div className={`text-sm ${trade.pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {trade.pnlPercent > 0 ? '+' : ''}{trade.pnlPercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Copy Trading Performance</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
                <Bar dataKey="pnl" fill="#10b981" name="P&L" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 bg-slate-700 border-slate-600">
              <div className="text-sm text-slate-400">Avg Weekly P&L</div>
              <div className="text-2xl font-bold text-green-500">+$1,525</div>
            </Card>
            <Card className="p-4 bg-slate-700 border-slate-600">
              <div className="text-sm text-slate-400">Best Trader</div>
              <div className="text-lg font-bold text-white">CryptoVault</div>
              <div className="text-xs text-green-400">+$4,250 this month</div>
            </Card>
            <Card className="p-4 bg-slate-700 border-slate-600">
              <div className="text-sm text-slate-400">Copy Win Rate</div>
              <div className="text-2xl font-bold text-blue-400">68%</div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
