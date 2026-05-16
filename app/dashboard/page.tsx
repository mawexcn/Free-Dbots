'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Portfolio, Position, Trade } from '@/lib/types'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

export default function DashboardPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [positions, setPositions] = useState<Position[]>([])
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        // Load portfolio
        const { data: portfolioData } = await supabase
          .from('portfolios')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (portfolioData) {
          setPortfolio(portfolioData)
        }

        // Load positions
        const { data: positionsData } = await supabase
          .from('positions')
          .select('*')
          .eq('user_id', user.id)

        if (positionsData) {
          setPositions(positionsData)
        }

        // Load recent trades
        const { data: tradesData } = await supabase
          .from('trades')
          .select('*')
          .eq('user_id', user.id)
          .order('timestamp', { ascending: false })
          .limit(10)

        if (tradesData) {
          setTrades(tradesData)
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  if (loading) {
    return <div className="text-white">Loading dashboard...</div>
  }

  // Calculate statistics
  const totalPnL = positions.reduce((sum, pos) => sum + pos.unrealized_pnl, 0)
  const openPositions = positions.length
  const totalTrades = trades.length
  const winningTrades = trades.filter(t => t.pnl && t.pnl > 0).length
  const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : 0

  // Sample data for charts
  const chartData = [
    { name: 'Today', value: portfolio?.total_value || 10000 },
    { name: 'Yesterday', value: (portfolio?.total_value || 10000) * 0.98 },
    { name: '3 days ago', value: (portfolio?.total_value || 10000) * 0.96 },
    { name: '1 week ago', value: (portfolio?.total_value || 10000) * 0.95 },
  ]

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${portfolio?.balance.toLocaleString() || 'N/A'}
            </div>
            <p className="text-xs text-slate-500 mt-1">Account balance</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${portfolio?.total_value.toLocaleString() || 'N/A'}
            </div>
            <p className="text-xs text-slate-500 mt-1">Including positions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Unrealized P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              ${totalPnL.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 mt-1">Open positions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Win Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {winRate}%
            </div>
            <p className="text-xs text-slate-500 mt-1">{winningTrades} of {totalTrades} trades</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Portfolio Value Chart */}
        <Card className="lg:col-span-2 bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Portfolio Value</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#3b82f6" 
                  dot={{ fill: '#3b82f6' }}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Statistics */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Open Positions</span>
                <span className="text-white font-bold">{openPositions}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min((openPositions / 10) * 100, 100)}%` }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Total Trades</span>
                <span className="text-white font-bold">{totalTrades}</span>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Winning Trades</span>
                <span className="text-green-400 font-bold">{winningTrades}</span>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">Losing Trades</span>
                <span className="text-red-400 font-bold">{totalTrades - winningTrades}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Positions Table */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Open Positions</CardTitle>
        </CardHeader>
        <CardContent>
          {positions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Symbol</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Type</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Entry</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Current</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Qty</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => (
                    <tr key={pos.id} className="border-b border-slate-700 hover:bg-slate-700/50">
                      <td className="py-3 px-4 text-white font-medium">{pos.symbol}</td>
                      <td className="py-3 px-4 text-slate-400">{pos.market_type}</td>
                      <td className="py-3 px-4 text-right text-slate-400">${pos.entry_price.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-slate-400">${pos.current_price.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-slate-400">{pos.quantity}</td>
                      <td className={`py-3 px-4 text-right font-bold ${pos.unrealized_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        ${pos.unrealized_pnl.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              No open positions. Start trading to see them here.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Trades */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Trades</CardTitle>
        </CardHeader>
        <CardContent>
          {trades.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Time</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Symbol</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Type</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Price</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Qty</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((trade) => (
                    <tr key={trade.id} className="border-b border-slate-700 hover:bg-slate-700/50">
                      <td className="py-3 px-4 text-slate-400 text-sm">
                        {new Date(trade.timestamp).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-white font-medium">{trade.symbol}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${trade.type === 'buy' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                          {trade.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-400">${trade.price.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-slate-400">{trade.quantity}</td>
                      <td className={`py-3 px-4 text-right font-bold ${trade.pnl && trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {trade.pnl ? `$${trade.pnl.toFixed(2)}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              No trades yet. Place your first trade to get started.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
