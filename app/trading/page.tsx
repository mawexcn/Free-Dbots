'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getMarketData, getAllMarkets } from '@/lib/market-data'
import { placeBuyOrder, placeSellOrder } from '@/lib/trading-logic'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Market, Position } from '@/lib/types'

export default function TradingPage() {
  const [markets, setMarkets] = useState<Market[]>([])
  const [selectedMarket, setSelectedMarket] = useState('')
  const [quantity, setQuantity] = useState('')
  const [loading, setLoading] = useState(false)
  const [positions, setPositions] = useState<Position[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        
        setUserId(user.id)

        // Load markets
        const marketList = await getAllMarkets()
        setMarkets(marketList)
        if (marketList.length > 0) {
          setSelectedMarket(marketList[0].symbol)
        }

        // Load positions
        const { data: posData } = await supabase
          .from('positions')
          .select('*')
          .eq('user_id', user.id)
        
        if (posData) {
          setPositions(posData)
        }
      } catch (err) {
        console.error('[v0] Error loading data:', err)
      }
    }

    loadInitialData()
  }, [])

  const handleBuyOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMarket || !quantity || !userId) return

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const market = markets.find(m => m.symbol === selectedMarket)
      if (!market) throw new Error('Market not found')

      await placeBuyOrder(userId, selectedMarket, market.type, parseFloat(quantity), market.ask)
      
      setSuccess(true)
      setQuantity('')
      setTimeout(() => setSuccess(false), 3000)

      // Reload positions
      const { data: posData } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
      
      if (posData) {
        setPositions(posData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSellOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMarket || !quantity || !userId) return

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const market = markets.find(m => m.symbol === selectedMarket)
      if (!market) throw new Error('Market not found')

      await placeSellOrder(userId, selectedMarket, market.type, parseFloat(quantity), market.bid)
      
      setSuccess(true)
      setQuantity('')
      setTimeout(() => setSuccess(false), 3000)

      // Reload positions
      const { data: posData } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
      
      if (posData) {
        setPositions(posData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed')
    } finally {
      setLoading(false)
    }
  }

  const currentMarket = markets.find(m => m.symbol === selectedMarket)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Live Trading</h1>
        <p className="text-slate-400 mt-2">Execute buy/sell orders on live markets</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Form */}
        <Card className="lg:col-span-1 bg-slate-800 border-slate-700 h-fit">
          <CardHeader>
            <CardTitle className="text-white">Place Order</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Market</label>
              <Select value={selectedMarket} onValueChange={setSelectedMarket}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {markets.map(market => (
                    <SelectItem key={market.symbol} value={market.symbol} className="text-white hover:bg-slate-600">
                      {market.symbol} - {market.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {currentMarket && (
              <div className="p-3 bg-slate-700/50 rounded-md space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Current Price:</span>
                  <span className="text-white font-semibold">${currentMarket.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Bid:</span>
                  <span className="text-white">${currentMarket.bid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Ask:</span>
                  <span className="text-white">${currentMarket.ask.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Spread:</span>
                  <span className="text-white">{(currentMarket.ask - currentMarket.bid).toFixed(4)}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Quantity</label>
              <Input
                type="number"
                placeholder="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="0.01"
                step="0.01"
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-900/20 border border-red-700 rounded-md text-red-300 text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 bg-green-900/20 border border-green-700 rounded-md text-green-300 text-sm">
                Order placed successfully!
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={handleBuyOrder}
                disabled={loading || !selectedMarket || !quantity}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {loading ? 'Processing...' : 'Buy'}
              </Button>
              <Button
                onClick={handleSellOrder}
                disabled={loading || !selectedMarket || !quantity}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {loading ? 'Processing...' : 'Sell'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Positions List */}
        <Card className="lg:col-span-2 bg-slate-800 border-slate-700">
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
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Entry</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Current</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">Qty</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">P&L</th>
                      <th className="text-right py-3 px-4 text-slate-400 font-medium">P&L %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((pos) => {
                      const pnlPercent = ((pos.unrealized_pnl / (pos.entry_price * pos.quantity)) * 100) || 0
                      return (
                        <tr key={pos.id} className="border-b border-slate-700 hover:bg-slate-700/50">
                          <td className="py-3 px-4 text-white font-medium">{pos.symbol}</td>
                          <td className="py-3 px-4 text-right text-slate-400">${pos.entry_price.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right text-slate-400">${pos.current_price.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right text-slate-400">{pos.quantity}</td>
                          <td className={`py-3 px-4 text-right font-bold ${pos.unrealized_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            ${pos.unrealized_pnl.toFixed(2)}
                          </td>
                          <td className={`py-3 px-4 text-right font-bold ${pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400">
                No open positions. Place an order to get started.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
