'use client'

import { useEffect, useState } from 'react'
import { getAllMarkets } from '@/lib/market-data'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import type { Market } from '@/lib/types'

export default function MarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'volatility' | 'forex' | 'crypto' | 'stocks'>('all')

  useEffect(() => {
    const loadMarkets = async () => {
      try {
        const marketList = await getAllMarkets()
        setMarkets(marketList)
      } catch (error) {
        console.error('[v0] Error loading markets:', error)
      } finally {
        setLoading(false)
      }
    }

    loadMarkets()
    const interval = setInterval(loadMarkets, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const filtered = markets.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
                         m.symbol.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || m.type === filter
    return matchesSearch && matchesFilter
  })

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'volatility':
        return 'bg-purple-900/20 text-purple-300'
      case 'forex':
        return 'bg-blue-900/20 text-blue-300'
      case 'crypto':
        return 'bg-orange-900/20 text-orange-300'
      case 'stocks':
        return 'bg-green-900/20 text-green-300'
      default:
        return 'bg-slate-900/20 text-slate-300'
    }
  }

  if (loading) {
    return <div className="text-white">Loading markets...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Markets</h1>
        <p className="text-slate-400 mt-2">Browse and select markets to trade</p>
      </div>

      {/* Search and Filters */}
      <Card className="bg-slate-800 border-slate-700">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <Input
                type="text"
                placeholder="Search markets..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'volatility', 'forex', 'crypto', 'stocks'] as const).map(f => (
                <Button
                  key={f}
                  variant={filter === f ? 'default' : 'outline'}
                  className={f === filter ? 'bg-blue-600 text-white' : 'border-slate-600 text-slate-300'}
                  onClick={() => setFilter(f)}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Markets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(market => (
          <Link key={market.symbol} href={`/markets/${market.symbol}`}>
            <Card className="bg-slate-800 border-slate-700 hover:border-blue-500 transition-colors cursor-pointer h-full">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-white text-lg">{market.symbol}</CardTitle>
                    <p className="text-slate-400 text-sm mt-1">{market.name}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(market.type)}`}>
                    {market.type}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-2xl font-bold text-white">
                    ${market.price.toFixed(2)}
                  </p>
                  <p className={`text-sm font-medium ${market.changePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {market.changePercent >= 0 ? '+' : ''}{market.changePercent.toFixed(2)}%
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-slate-500">Bid</p>
                    <p className="text-white font-semibold">${market.bid.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Ask</p>
                    <p className="text-white font-semibold">${market.ask.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Spread</p>
                    <p className="text-white font-semibold">{(market.ask - market.bid).toFixed(3)}</p>
                  </div>
                </div>
                <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-2">
                  View Chart
                </Button>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="py-12 text-center">
            <p className="text-slate-400">No markets found matching your search.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
