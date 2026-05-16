'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { Play, Pause, Trash2, Plus, Settings } from 'lucide-react'

interface BotConfig {
  id: string
  name: string
  symbol: string
  strategy: 'signal_following' | 'grid_trading' | 'mean_reversion' | 'trend_following'
  status: 'idle' | 'running' | 'error'
  initialCapital: number
  maxDrawdown: number
  riskPerTrade: number
  trades: number
  winRate: number
  profitLoss: number
  createdAt: Date
  lastTrade?: Date
}

interface BotPerformance {
  timestamp: Date
  equity: number
  trades: number
  winRate: number
}

const STRATEGIES = [
  { value: 'signal_following', label: 'Signal Following (AI-based)' },
  { value: 'grid_trading', label: 'Grid Trading' },
  { value: 'mean_reversion', label: 'Mean Reversion' },
  { value: 'trend_following', label: 'Trend Following' },
]

const MARKETS = ['EURUSD', 'GBPUSD', 'BTCUSD', 'AAPL', 'VOL_100s', 'VOL_1s']

export default function BotsPage() {
  const [bots, setBots] = useState<BotConfig[]>([])
  const [selectedBot, setSelectedBot] = useState<BotConfig | null>(null)
  const [botPerformance, setBotPerformance] = useState<BotPerformance[]>([])
  const [showNewBotForm, setShowNewBotForm] = useState(false)
  const [newBotName, setNewBotName] = useState('')
  const [newBotSymbol, setNewBotSymbol] = useState('EURUSD')
  const [newBotStrategy, setNewBotStrategy] = useState('signal_following')

  // Load bots from localStorage
  useEffect(() => {
    const savedBots = localStorage.getItem('trading_bots')
    if (savedBots) {
      const parsed = JSON.parse(savedBots)
      setBots(parsed)
      if (parsed.length > 0) {
        setSelectedBot(parsed[0])
      }
    } else {
      // Default bot
      const defaultBot: BotConfig = {
        id: '1',
        name: 'Bot Alpha',
        symbol: 'EURUSD',
        strategy: 'signal_following',
        status: 'idle',
        initialCapital: 1000,
        maxDrawdown: 10,
        riskPerTrade: 2,
        trades: 0,
        winRate: 0,
        profitLoss: 0,
        createdAt: new Date(),
      }
      setBots([defaultBot])
      setSelectedBot(defaultBot)
    }
  }, [])

  // Generate mock performance data
  useEffect(() => {
    if (selectedBot) {
      const data = []
      let equity = selectedBot.initialCapital
      for (let i = 0; i < 30; i++) {
        equity += (Math.random() - 0.45) * 50
        data.push({
          timestamp: new Date(Date.now() - (30 - i) * 24 * 60 * 60 * 1000),
          equity: Math.max(equity, selectedBot.initialCapital * 0.5),
          trades: Math.floor(Math.random() * 10),
          winRate: Math.random() * 60 + 40,
        })
      }
      setBotPerformance(data)
    }
  }, [selectedBot])

  const createBot = () => {
    if (!newBotName) return

    const bot: BotConfig = {
      id: Math.random().toString(36).substr(2, 9),
      name: newBotName,
      symbol: newBotSymbol,
      strategy: newBotStrategy as BotConfig['strategy'],
      status: 'idle',
      initialCapital: 1000,
      maxDrawdown: 10,
      riskPerTrade: 2,
      trades: 0,
      winRate: 0,
      profitLoss: 0,
      createdAt: new Date(),
    }

    const updated = [...bots, bot]
    setBots(updated)
    localStorage.setItem('trading_bots', JSON.stringify(updated))
    setShowNewBotForm(false)
    setNewBotName('')
    setSelectedBot(bot)
  }

  const toggleBot = (bot: BotConfig) => {
    const updated = bots.map(b =>
      b.id === bot.id
        ? { ...b, status: b.status === 'running' ? 'idle' : 'running' as const, lastTrade: new Date() }
        : b
    )
    setBots(updated)
    localStorage.setItem('trading_bots', JSON.stringify(updated))
  }

  const deleteBot = (botId: string) => {
    const updated = bots.filter(b => b.id !== botId)
    setBots(updated)
    localStorage.setItem('trading_bots', JSON.stringify(updated))
    if (selectedBot?.id === botId) {
      setSelectedBot(updated[0] || null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Trading Bots</h1>
        <p className="text-slate-400 mt-2">Automated trading bot configuration and management</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Bot List */}
        <div className="lg:col-span-1">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-base">Your Bots ({bots.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {bots.map(bot => (
                <button
                  key={bot.id}
                  onClick={() => setSelectedBot(bot)}
                  className={`w-full p-3 rounded-lg border transition-all text-left ${
                    selectedBot?.id === bot.id
                      ? 'bg-slate-700 border-blue-500'
                      : 'bg-slate-700/50 border-slate-600 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-white font-semibold text-sm">{bot.name}</span>
                    <Badge className={
                      bot.status === 'running'
                        ? 'bg-green-900 text-green-300'
                        : bot.status === 'error'
                        ? 'bg-red-900 text-red-300'
                        : 'bg-slate-600 text-slate-300'
                    }>
                      {bot.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400">{bot.symbol} - {bot.strategy.replace(/_/g, ' ')}</p>
                </button>
              ))}

              <Button
                onClick={() => setShowNewBotForm(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-4"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Bot
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Bot Details */}
        {selectedBot && (
          <div className="lg:col-span-3 space-y-4">
            {/* Bot Header */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-white">{selectedBot.name}</CardTitle>
                    <p className="text-slate-400 text-sm mt-1">{selectedBot.symbol} • {selectedBot.strategy.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => toggleBot(selectedBot)}
                      className={selectedBot.status === 'running' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}
                    >
                      {selectedBot.status === 'running' ? (
                        <>
                          <Pause className="w-4 h-4 mr-1" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-1" />
                          Start
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <Settings className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteBot(selectedBot.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-slate-400 text-xs mb-1">Capital</p>
                  <p className="text-white font-semibold text-lg">${selectedBot.initialCapital}</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-slate-400 text-xs mb-1">Trades</p>
                  <p className="text-white font-semibold text-lg">{selectedBot.trades}</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-slate-400 text-xs mb-1">Win Rate</p>
                  <p className={`font-semibold text-lg ${selectedBot.winRate > 50 ? 'text-green-400' : 'text-red-400'}`}>
                    {selectedBot.winRate.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-slate-400 text-xs mb-1">P/L</p>
                  <p className={`font-semibold text-lg ${selectedBot.profitLoss > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    ${selectedBot.profitLoss.toFixed(2)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Performance Chart */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-base">Equity Curve (30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={botPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                    <XAxis
                      dataKey="timestamp"
                      stroke="#94a3b8"
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: 'none' }}
                      formatter={(value) => `$${value}`}
                    />
                    <Line type="monotone" dataKey="equity" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Risk Management */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-base">Risk Parameters</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-slate-400 text-sm mb-2 block">Max Drawdown</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-600 rounded-full h-2">
                        <div className="bg-red-500 h-full rounded-full" style={{ width: `${selectedBot.maxDrawdown}%` }}></div>
                      </div>
                      <span className="text-white font-semibold text-sm">{selectedBot.maxDrawdown}%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm mb-2 block">Risk Per Trade</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-600 rounded-full h-2">
                        <div className="bg-yellow-500 h-full rounded-full" style={{ width: `${selectedBot.riskPerTrade}%` }}></div>
                      </div>
                      <span className="text-white font-semibold text-sm">{selectedBot.riskPerTrade}%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm mb-2 block">Win Rate Target</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-600 rounded-full h-2">
                        <div className="bg-green-500 h-full rounded-full" style={{ width: `${50}%` }}></div>
                      </div>
                      <span className="text-white font-semibold text-sm">50%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Strategy Guide */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-base">{selectedBot.strategy.replace(/_/g, ' ')} Strategy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-slate-300">
                {selectedBot.strategy === 'signal_following' && (
                  <>
                    <p>• <span className="text-white">Follows AI-generated trading signals</span></p>
                    <p>• <span className="text-white">Enters on signal confirmation and high confidence</span></p>
                    <p>• <span className="text-white">Uses dynamic stop-loss and take-profit based on ATR</span></p>
                    <p>• <span className="text-white">Best for: Trend following with minimal manual intervention</span></p>
                  </>
                )}
                {selectedBot.strategy === 'grid_trading' && (
                  <>
                    <p>• <span className="text-white">Places orders at regular intervals (grid)</span></p>
                    <p>• <span className="text-white">Profits from price oscillations within the range</span></p>
                    <p>• <span className="text-white">Automated profit-taking on each grid level</span></p>
                    <p>• <span className="text-white">Best for: Range-bound markets with high volatility</span></p>
                  </>
                )}
                {selectedBot.strategy === 'mean_reversion' && (
                  <>
                    <p>• <span className="text-white">Identifies overbought/oversold conditions</span></p>
                    <p>• <span className="text-white">Trades reversals back to average price</span></p>
                    <p>• <span className="text-white">Uses RSI and Bollinger Bands for signals</span></p>
                    <p>• <span className="text-white">Best for: Ranging markets, counter-trend trades</span></p>
                  </>
                )}
                {selectedBot.strategy === 'trend_following' && (
                  <>
                    <p>• <span className="text-white">Enters on breakout above resistance or below support</span></p>
                    <p>• <span className="text-white">Exits on trend reversal or stop-loss hit</span></p>
                    <p>• <span className="text-white">Uses moving average crossovers for confirmation</span></p>
                    <p>• <span className="text-white">Best for: Strong trending markets with clear direction</span></p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* New Bot Form Modal */}
      {showNewBotForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="bg-slate-800 border-slate-700 w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-white">Create New Bot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-slate-300 text-sm mb-2">Bot Name</label>
                <Input
                  value={newBotName}
                  onChange={(e) => setNewBotName(e.target.value)}
                  placeholder="e.g., Bot Alpha"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 text-sm mb-2">Market</label>
                <Select value={newBotSymbol} onValueChange={setNewBotSymbol}>
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {MARKETS.map(market => (
                      <SelectItem key={market} value={market} className="text-white">
                        {market}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-slate-300 text-sm mb-2">Strategy</label>
                <Select value={newBotStrategy} onValueChange={setNewBotStrategy}>
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {STRATEGIES.map(s => (
                      <SelectItem key={s.value} value={s.value} className="text-white">
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={createBot}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Create Bot
                </Button>
                <Button
                  onClick={() => setShowNewBotForm(false)}
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bot Features */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Automated Bot Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">✅ 24/7 Automated Trading</p>
              <p className="text-slate-400">Bots run continuously, even when you&apos;re offline</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">📊 Multiple Strategies</p>
              <p className="text-slate-400">Signal following, grid trading, mean reversion, and trend following</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">🛡️ Risk Management</p>
              <p className="text-slate-400">Automatic stop-loss, take-profit, and position sizing</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">📈 Performance Tracking</p>
              <p className="text-slate-400">Real-time equity curves, win rate, and trade statistics</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">⚙️ Easy Configuration</p>
              <p className="text-slate-400">Simple interface to set up and customize bot parameters</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded">
              <p className="text-white font-semibold mb-1">🚀 Multiple Bots</p>
              <p className="text-slate-400">Run multiple bots simultaneously on different markets</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
